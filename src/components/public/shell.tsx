import Image from "next/image";

/** Centered, themed shell for the public mailing pages (join / confirm / unsubscribe / preferences). */
export function PublicShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen grid place-items-center px-4 py-10">
      <div className="w-full max-w-md">
        <div className="flex items-center gap-2.5 justify-center mb-6">
          <Image src="/logo.png" alt="PyIndore" width={28} height={36} className="object-contain logo-glow" priority />
          <span className="text-xl font-bold tracking-tight">
            <span className="text-gradient-blue">Py</span>
            <span className="text-dark-text">Indore</span>
          </span>
        </div>
        <div className="liquid-glass rounded-2xl p-7">{children}</div>
      </div>
    </div>
  );
}
