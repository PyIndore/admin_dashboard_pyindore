"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { NAV } from "@/lib/admin/nav";

export function Sidebar({ role }: { role: string }) {
  const path = usePathname();
  const groups = NAV.map((g) => ({
    ...g,
    items: g.items.filter((it) => !it.ownerOnly || role === "owner"),
  })).filter((g) => g.items.length > 0);
  return (
    <aside className="w-60 shrink-0 border-r border-dark-border bg-black/20 hidden md:flex flex-col">
      <div className="px-5 h-14 flex items-center gap-2.5 border-b border-dark-border">
        <Image src="/logo.png" alt="PyIndore" width={24} height={30} className="object-contain logo-glow" priority />
        <span className="font-bold tracking-tight text-[15px]">
          <span className="text-gradient-blue">Py</span>
          <span className="text-dark-text">Indore</span>
        </span>
      </div>
      <nav className="flex-1 overflow-y-auto p-3">
        {groups.map((g) => (
          <div key={g.group} className="mb-4">
            <div className="px-2 text-[10px] uppercase tracking-widest text-dark-tertiary font-bold mb-1.5">{g.group}</div>
            {g.items.map((it) => {
              const active = it.href === "/" ? path === "/" : path.startsWith(it.href);
              return (
                <Link
                  key={it.href}
                  href={it.href}
                  className={`flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-sm mb-0.5 border transition-colors ${
                    active
                      ? "bg-python-blue/15 text-dark-text border-python-blue/30"
                      : "text-dark-muted hover:text-dark-text hover:bg-white/5 border-transparent"
                  }`}
                >
                  <it.icon className="w-4 h-4 shrink-0" />
                  {it.label}
                </Link>
              );
            })}
          </div>
        ))}
      </nav>
    </aside>
  );
}
