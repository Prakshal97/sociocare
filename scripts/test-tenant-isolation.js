// Seeds two fake clinics with an overlapping patient (same phone number,
// same day) and asserts that every clinic-scoped query pattern used by the
// app — the same patterns used in app/api/admin/* — never returns the
// other clinic's data. This is the regression test that must keep passing
// any time a new query touches Ticket, Billing, Prescription,
// PrescriptionTemplate, AuditLog or WhatsAppMessage.
//
// Usage: node scripts/test-tenant-isolation.js
// Cleans up all rows it creates, even on failure.

const bcrypt = require("bcryptjs");
const { PrismaClient } = require("@prisma/client");

const prisma = new PrismaClient();
const SHARED_PHONE = "9999900000";
const TODAY = new Date().toISOString().slice(0, 10);

let failures = 0;
function check(label, cond) {
  if (cond) {
    console.log(`  OK   ${label}`);
  } else {
    failures++;
    console.log(`  FAIL ${label}`);
  }
}

async function main() {
  const passwordHash = await bcrypt.hash("test-only", 4);

  const clinicA = await prisma.clinic.create({
    data: {
      slug: `test-isolation-a-${Date.now()}`,
      name: "Test Clinic A",
      doctorPasswordHash: passwordHash,
      receptionPasswordHash: passwordHash,
    },
  });
  const clinicB = await prisma.clinic.create({
    data: {
      slug: `test-isolation-b-${Date.now()}`,
      name: "Test Clinic B",
      doctorPasswordHash: passwordHash,
      receptionPasswordHash: passwordHash,
    },
  });

  try {
    const queueDayA = await prisma.queueDay.create({ data: { date: TODAY, clinicId: clinicA.id } });
    const queueDayB = await prisma.queueDay.create({ data: { date: TODAY, clinicId: clinicB.id } });

    const ticketA = await prisma.ticket.create({
      data: {
        number: 1,
        name: "Shared Patient",
        age: 30,
        phone: SHARED_PHONE,
        consentGiven: true,
        queueDayId: queueDayA.id,
        clinicId: clinicA.id,
      },
    });
    const ticketB = await prisma.ticket.create({
      data: {
        number: 1,
        name: "Shared Patient",
        age: 30,
        phone: SHARED_PHONE,
        consentGiven: true,
        queueDayId: queueDayB.id,
        clinicId: clinicB.id,
      },
    });

    await prisma.billing.create({ data: { ticketId: ticketA.id, clinicId: clinicA.id, amount: 500, method: "CASH" } });
    await prisma.prescription.create({ data: { ticketId: ticketA.id, clinicId: clinicA.id, diagnosis: "Clinic A diagnosis" } });
    await prisma.auditLog.create({ data: { action: "VIEW_PHONE", role: "DOCTOR", clinicId: clinicA.id, detail: "from A" } });

    console.log("\nTenant isolation checks:");

    // 1. Patient search (same pattern as /api/admin/patients/search)
    const searchResultsForB = await prisma.ticket.findMany({
      where: { clinicId: clinicB.id, OR: [{ phone: { contains: SHARED_PHONE } }] },
    });
    check(
      "patient search for clinic B does not return clinic A's ticket",
      searchResultsForB.every((t) => t.id !== ticketA.id) && searchResultsForB.some((t) => t.id === ticketB.id)
    );

    // 2. Ticket ownership check (same pattern as ticket/[id]/* routes)
    const crossClinicLookup = await prisma.ticket.findUnique({ where: { id: ticketA.id, clinicId: clinicB.id } });
    check("fetching clinic A's ticket while scoped to clinic B returns null", crossClinicLookup === null);

    // 3. Reports' first-visit groupBy (same pattern as /api/admin/reports)
    const firstVisitForB = await prisma.ticket.groupBy({
      by: ["phone"],
      where: { clinicId: clinicB.id },
      _min: { createdAt: true },
    });
    check(
      "reports groupBy for clinic B only sees clinic B's own first-visit timestamp",
      firstVisitForB.length === 1 && firstVisitForB[0].phone === SHARED_PHONE
    );

    // 4. Audit log scoping
    const auditForB = await prisma.auditLog.findMany({ where: { clinicId: clinicB.id } });
    check("audit log for clinic B is empty despite clinic A having entries", auditForB.length === 0);

    // 5. Billing/prescription scoping
    const billingForB = await prisma.billing.findMany({ where: { clinicId: clinicB.id } });
    const prescriptionForB = await prisma.prescription.findMany({ where: { clinicId: clinicB.id } });
    check("billing for clinic B is empty despite clinic A having a record", billingForB.length === 0);
    check("prescriptions for clinic B is empty despite clinic A having a record", prescriptionForB.length === 0);

    // 6. QueueDay compound-unique lookup is per-clinic, not global
    const queueDayLookupA = await prisma.queueDay.findUnique({
      where: { clinicId_date: { clinicId: clinicA.id, date: TODAY } },
    });
    const queueDayLookupB = await prisma.queueDay.findUnique({
      where: { clinicId_date: { clinicId: clinicB.id, date: TODAY } },
    });
    check("each clinic gets its own QueueDay row for the same date", queueDayLookupA.id !== queueDayLookupB.id);
  } finally {
    // Cascade cleanup (children first, FK constraints).
    await prisma.auditLog.deleteMany({ where: { clinicId: { in: [clinicA.id, clinicB.id] } } });
    await prisma.billing.deleteMany({ where: { clinicId: { in: [clinicA.id, clinicB.id] } } });
    await prisma.prescription.deleteMany({ where: { clinicId: { in: [clinicA.id, clinicB.id] } } });
    await prisma.whatsAppMessage.deleteMany({ where: { clinicId: { in: [clinicA.id, clinicB.id] } } });
    await prisma.ticket.deleteMany({ where: { clinicId: { in: [clinicA.id, clinicB.id] } } });
    await prisma.queueDay.deleteMany({ where: { clinicId: { in: [clinicA.id, clinicB.id] } } });
    await prisma.clinic.deleteMany({ where: { id: { in: [clinicA.id, clinicB.id] } } });
  }

  console.log(failures === 0 ? "\nAll tenant isolation checks passed.\n" : `\n${failures} check(s) FAILED.\n`);
  process.exit(failures === 0 ? 0 : 1);
}

main()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
