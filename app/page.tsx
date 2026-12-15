import Link from "next/link";
import { FullLogo } from "@/components/icons";

export default function Home() {
  return (
    <main className="min-h-screen flex items-center justify-center p-6">
      <div className="max-w-md w-full text-center space-y-5 bg-white rounded-2xl shadow-lg p-8 border border-brand-100">
        <FullLogo className="h-14 w-auto mx-auto" />
        <p className="text-slate-600">
          Please scan the QR code displayed at the clinic reception to join today&apos;s
          queue and get your token number.
        </p>
        <Link
          href="/admin/login"
          className="inline-block text-sm text-brand-700 underline underline-offset-2"
        >
          Staff admin login
        </Link>
      </div>
    </main>
  );
}
