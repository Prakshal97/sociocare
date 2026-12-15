import Link from "next/link";
import { BrandMark } from "@/components/icons";

export default function Home() {
  return (
    <main className="min-h-screen flex items-center justify-center p-6">
      <div className="max-w-md w-full text-center space-y-5 bg-white rounded-2xl shadow-lg p-8 border border-brand-100">
        <div className="mx-auto w-14 h-14 rounded-2xl bg-brand-600 flex items-center justify-center">
          <BrandMark className="w-9 h-9" markColor="white" />
        </div>
        <div>
          <h1 className="text-2xl font-semibold text-slate-900">SocioCare</h1>
          <p className="text-xs uppercase tracking-wide text-brand-600 font-medium mt-1">
            By SocioKraft
          </p>
        </div>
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
