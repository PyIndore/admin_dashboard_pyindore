/**
 * Mail settings singleton (like SiteConfig). Defaults come from env so the sender
 * identity is swappable without a redeploy; admins can override in the UI. PATCH
 * does a shallow top-level merge (send the whole section you change).
 */

import { mailConfig as mailConfigTable } from "@/db/schema";
import { makeSingleton } from "@/lib/crud/singleton";

export interface MailConfig {
  sender: { fromName: string; fromEmail: string; replyTo: string };
  doubleOptIn: boolean;
  welcomeEnabled: boolean;
  eventNotifyEnabled: boolean;
  contactAutoReplyEnabled: boolean;
  contactAlertEmail: string; // where "new contact message" alerts go
  footerAddress: string; // physical address shown in email footers (CAN-SPAM)
  templates: {
    welcomeSubject: string;
    welcomeBody: string; // Markdown, supports {{name}}
    confirmSubject: string;
    confirmIntro: string; // Markdown, shown above the confirm button
    eventSubject: string; // supports {{title}}
    eventIntro: string; // Markdown, shown above the event card
    contactAutoReplySubject: string;
    contactAutoReplyBody: string; // Markdown, supports {{name}}
  };
}

function seed(): MailConfig {
  const fromEmail = process.env.MAIL_FROM_EMAIL || "no-reply@pyindore.com";
  return {
    sender: {
      fromName: process.env.MAIL_FROM_NAME || "PyIndore",
      fromEmail,
      replyTo: process.env.MAIL_REPLY_TO || "contact@pyindore.org",
    },
    doubleOptIn: true,
    welcomeEnabled: true,
    eventNotifyEnabled: true,
    contactAutoReplyEnabled: true,
    contactAlertEmail: process.env.MAIL_REPLY_TO || fromEmail,
    footerAddress: "PyIndore · Indore, Madhya Pradesh, India",
    templates: {
      welcomeSubject: "Welcome to PyIndore 🐍",
      welcomeBody:
        "Hi {{name}},\n\nThanks for joining **PyIndore** — the Python community in Indore!\n\nYou'll hear from us about upcoming meetups, workshops and talks. In the meantime, come say hello in our community channels.\n\n— The PyIndore team",
      confirmSubject: "Confirm your subscription to PyIndore",
      confirmIntro:
        "Almost there! Please confirm you'd like to receive emails from **PyIndore**. If you didn't request this, you can ignore this email.",
      eventSubject: "New PyIndore event: {{title}}",
      eventIntro: "We just announced a new event — hope to see you there!",
      contactAutoReplySubject: "We received your message — PyIndore",
      contactAutoReplyBody:
        "Hi {{name}},\n\nThanks for reaching out to **PyIndore**. We've received your message and a member of the team will get back to you soon.\n\n— The PyIndore team",
    },
  };
}

export const mailConfigSingleton = makeSingleton<MailConfig>({ table: mailConfigTable, seed: seed() });

export const getMailConfig = () => mailConfigSingleton.get();
export const updateMailConfig = (patch: Partial<MailConfig>) => mailConfigSingleton.update(patch);
