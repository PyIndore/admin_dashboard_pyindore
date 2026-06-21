import { apiGet, type Paginated } from "@/lib/admin/api";
import { ContactRow, type Submission } from "@/components/admin/contact-row";
import { EmptyState } from "@/components/ui";

export const dynamic = "force-dynamic";

export default async function ContactPage() {
  const data = await apiGet<Paginated<Submission>>("/admin/contact-submissions?pageSize=100").catch(
    () => ({ items: [], total: 0, page: 1, pageSize: 100 }) as Paginated<Submission>,
  );
  const unhandled = data.items.filter((s) => !s.handled).length;

  return (
    <div>
      <h1 className="text-2xl font-bold tracking-tight">Contact Messages</h1>
      <p className="text-dark-muted text-sm mb-6">
        {data.total} total{unhandled > 0 ? ` · ${unhandled} new` : ""}
      </p>
      {data.items.length === 0 ? (
        <EmptyState title="No messages yet" hint="Submissions from the website's contact form will appear here." />
      ) : (
        <div className="space-y-3">
          {data.items.map((s) => (
            <ContactRow key={s.id} s={s} />
          ))}
        </div>
      )}
    </div>
  );
}
