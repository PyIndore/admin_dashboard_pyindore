import { RefreshSiteButton } from "@/components/admin/refresh-site-button";
import { Sidebar } from "@/components/admin/sidebar";
import { ToastProvider } from "@/components/toast";
import { logout } from "@/lib/admin/auth";
import { requireSession } from "@/lib/admin/current-user";

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const user = await requireSession();
  return (
    <ToastProvider>
      <div className="flex min-h-screen">
        <Sidebar role={user.role} />
        <div className="flex-1 min-w-0 flex flex-col">
          <header className="liquid-glass-strong sticky top-0 z-20 h-14 flex items-center justify-end gap-4 px-6 border-b border-dark-border">
            <RefreshSiteButton />
            <span className="text-sm text-dark-muted">
              {user.email}
              {user.role === "owner" && <span className="ml-1.5 text-[10px] uppercase tracking-wide text-python-yellow">owner</span>}
            </span>
            <form action={logout}>
              <button className="text-sm text-dark-muted hover:text-red-300 transition-colors cursor-pointer">Logout</button>
            </form>
          </header>
          <main className="flex-1 p-6 lg:p-8 max-w-6xl w-full">{children}</main>
        </div>
      </div>
    </ToastProvider>
  );
}
