import Link from "next/link";
import { apiGet, type Paginated } from "@/lib/admin/api";

interface Submission {
  id: string;
  name: string;
  email: string;
  type: string;
  message: string;
  handled: boolean;
  createdAt: string;
}

async function total(res: string): Promise<number> {
  try {
    return (await apiGet<Paginated<unknown>>(`/admin/${res}?pageSize=1`)).total;
  } catch {
    return 0;
  }
}

const CARDS: { label: string; href: string; res: string }[] = [
  { label: "Events", href: "/events", res: "events" },
  { label: "Posts", href: "/posts", res: "posts" },
  { label: "Members", href: "/members", res: "members" },
  { label: "Testimonials", href: "/testimonials", res: "testimonials" },
  { label: "Community Features", href: "/community-features", res: "community-features" },
  { label: "FAQ", href: "/faq", res: "faq" },
  { label: "Social Links", href: "/social-links", res: "social-links" },
  { label: "Sponsors", href: "/sponsors", res: "sponsors" },
  { label: "Page Sections", href: "/sections", res: "sections" },
];

export default async function Overview() {
  const counts = await Promise.all(CARDS.map((c) => total(c.res)));
  const submissions = await apiGet<Paginated<Submission>>("/admin/contact-submissions?pageSize=5").catch(
    () => ({ items: [], total: 0, page: 1, pageSize: 5 }) as Paginated<Submission>,
  );
  const unhandled = submissions.items.filter((s) => !s.handled).length;

  return (
    <div>
      <h1 className="text-2xl font-bold tracking-tight mb-1">Dashboard</h1>
      <p className="text-dark-muted text-sm mb-7">Manage everything that appears on the PyIndore community website.</p>

      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 mb-8">
        {CARDS.map((c, i) => (
          <Link key={c.res} href={c.href} className="liquid-glass rounded-2xl p-5 glass-hover block">
            <div className="text-3xl font-bold tracking-tight text-gradient-blue">{counts[i]}</div>
            <div className="text-dark-muted text-sm mt-1">{c.label}</div>
          </Link>
        ))}
      </div>

      <div className="liquid-glass rounded-2xl p-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-semibold">Recent contact messages</h2>
          <Link href="/contact" className="text-sm text-python-blue-bright hover:underline">
            View all{unhandled > 0 ? ` · ${unhandled} new` : ""}
          </Link>
        </div>
        {submissions.items.length === 0 ? (
          <p className="text-dark-muted text-sm">No messages yet.</p>
        ) : (
          <ul className="divide-y divide-dark-border">
            {submissions.items.map((s) => (
              <li key={s.id} className="py-3 flex items-start gap-3">
                <span className={`mt-1.5 w-2 h-2 rounded-full shrink-0 ${s.handled ? "bg-dark-tertiary" : "bg-python-yellow"}`} />
                <div className="min-w-0">
                  <div className="text-sm text-dark-text">
                    <span className="font-medium">{s.name}</span>{" "}
                    <span className="text-dark-tertiary">· {s.type} · {s.email}</span>
                  </div>
                  <div className="text-sm text-dark-muted truncate">{s.message}</div>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
