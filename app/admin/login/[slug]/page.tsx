import { Suspense } from "react";
import AdminLoginForm from "@/components/AdminLoginForm";

export default async function ClinicAdminLoginPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  return (
    <main className="min-h-screen flex items-center justify-center p-6">
      <Suspense>
        <AdminLoginForm slug={slug} />
      </Suspense>
    </main>
  );
}
