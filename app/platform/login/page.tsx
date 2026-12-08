import { Suspense } from "react";
import PlatformLoginForm from "@/components/PlatformLoginForm";

export default function PlatformLoginPage() {
  return (
    <main className="min-h-screen flex items-center justify-center p-6">
      <Suspense>
        <PlatformLoginForm />
      </Suspense>
    </main>
  );
}
