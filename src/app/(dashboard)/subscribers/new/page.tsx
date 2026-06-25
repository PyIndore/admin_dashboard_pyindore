import { SubscriberForm } from "@/components/admin/subscriber-form";

export default function NewSubscriberPage() {
  return (
    <div>
      <h1 className="text-2xl font-bold tracking-tight mb-1">Add subscriber</h1>
      <p className="text-dark-muted text-sm mb-6">Manually add someone to the audience (e.g. an offline signup).</p>
      <SubscriberForm />
    </div>
  );
}
