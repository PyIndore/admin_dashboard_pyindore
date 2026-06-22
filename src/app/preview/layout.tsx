import Link from "next/link";
import { FiArrowLeft } from "react-icons/fi";
import { requireSession } from "@/lib/admin/current-user";

export default async function PreviewLayout({ children }: { children: React.ReactNode }) {
  await requireSession();
  return (
    <div className="preview-bg min-h-screen">
      {children}
      <Link
        href="/"
        className="fixed bottom-5 left-5 z-50 inline-flex items-center gap-1.5 liquid-glass-strong rounded-full px-4 py-2 text-xs text-dark-muted hover:text-dark-text transition-colors"
      >
        <FiArrowLeft className="w-3.5 h-3.5" /> Back to editor
      </Link>
    </div>
  );
}
