import { MailSettingsForm } from "@/components/admin/mail-settings-form";
import { apiGet } from "@/lib/admin/api";
import type { MailConfig } from "@/lib/mail/config";
import { isMailEnabled } from "@/lib/mail/mailer";

export const dynamic = "force-dynamic";

export default async function MailPage() {
  const config = await apiGet<MailConfig>("/admin/mail-config");
  const enabled = isMailEnabled();

  return (
    <div>
      <h1 className="text-2xl font-bold tracking-tight mb-1">Mail settings</h1>
      <p className="text-dark-muted text-sm mb-6">Sender identity, opt-in behaviour and email templates.</p>

      {!enabled && (
        <div className="liquid-glass-gold rounded-2xl p-4 mb-5 text-sm text-dark-text max-w-2xl">
          <strong>Email sending is off.</strong> Set <code className="text-python-yellow">RESEND_API_KEY</code> in the
          environment to start sending. Subscribers are still captured; emails are queued/skipped until it&apos;s configured.
        </div>
      )}

      <MailSettingsForm config={config} />
    </div>
  );
}
