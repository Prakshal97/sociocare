import { BrandMark } from "@/components/icons";

export default function AdminLoginPage() {
  return (
    <main className="min-h-screen flex items-center justify-center p-6">
      <div className="w-full max-w-sm bg-white rounded-2xl shadow-lg p-6 space-y-2 border border-brand-100 text-center">
        <div className="mx-auto w-12 h-12 rounded-xl bg-brand-600 flex items-center justify-center">
          <BrandMark className="w-7 h-7" markColor="white" />
        </div>
        <h1 className="text-lg font-semibold">SocioCare</h1>
        <p className="text-sm text-slate-500">
          Every clinic on SocioCare has its own dedicated staff login link. Use the link your
          clinic was given, or contact SocioKraft if you don&apos;t have it.
        </p>
      </div>
    </main>
  );
}
