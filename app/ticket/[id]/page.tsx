import { prisma } from "@/lib/prisma";
import { notFound } from "next/navigation";
import TicketStatus from "@/components/TicketStatus";
import { computeNowServing } from "@/lib/queue";

export default async function TicketPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const ticket = await prisma.ticket.findUnique({ where: { id } });
  if (!ticket) notFound();

  const dayTickets = await prisma.ticket.findMany({
    where: { queueDayId: ticket.queueDayId },
    select: { number: true, status: true },
  });

  return (
    <TicketStatus
      ticketId={ticket.id}
      initialNumber={ticket.number}
      initialStatus={ticket.status}
      initialNowServing={computeNowServing(dayTickets)}
    />
  );
}
