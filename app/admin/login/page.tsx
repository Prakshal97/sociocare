import { Suspense } from "react";
import AdminLoginForm from "@/components/AdminLoginForm";

export default function AdminLoginPage() {
  return (
    <main className="min-h-screen flex items-center justify-center p-6">
      <Suspense>
        <AdminLoginForm />
      </Suspense>
    </main>
  );
}
