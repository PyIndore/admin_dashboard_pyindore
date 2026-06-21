import { Sidebar } from "@/components/admin/sidebar";
import { ToastProvider } from "@/components/toast";
import { logout, requireSession } from "@/lib/admin/auth";

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  await requireSession();
  return (
    <ToastProvider>
      <div className="flex min-h-screen">
        <Sidebar />
        <div className="flex-1 min-w-0 flex flex-col">
          <header className="liquid-glass-strong sticky top-0 z-20 h-14 flex items-center justify-end gap-3 px-6 border-b border-dark-border">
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
