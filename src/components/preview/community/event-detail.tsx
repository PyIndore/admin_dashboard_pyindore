/* eslint-disable @next/next/no-img-element */
import { FaCalendarAlt, FaClock, FaMapMarkerAlt, FaUser } from "react-icons/fa";
import Markdown from "react-markdown";
import remarkGfm from "remark-gfm";
import type { PreviewEvent } from "../types";

/* Themed event detail page (new design in the community theme — the community
   site has no detail page yet; this seeds community v2). */

function fmtDate(iso?: string | null) {
  if (!iso) return null;
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? null : d.toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" });
}
function fmtTime(start?: string | null, end?: string | null) {
  const t = (iso?: string | null) => {
    if (!iso) return null;
    const d = new Date(iso);
    return Number.isNaN(d.getTime()) ? null : d.toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit" });
  };
  const s = t(start);
  const e = t(end);
  if (s && e) return `${s} – ${e}`;
  return s;
}

export function EventDetailBody({ event }: { event: PreviewEvent }) {
  const date = fmtDate(event.startsAt);
  const time = fmtTime(event.startsAt, event.endsAt);
  return (
    <article className="max-w-3xl mx-auto px-6 lg:px-8 pt-28 pb-24">
      <span className="section-chip">{event.type || "Event"}</span>
      <h1 className="text-4xl md:text-5xl font-bold tracking-tight text-dark-text mt-5 mb-5 leading-tight">
        {event.title || "Untitled event"}
      </h1>
      <div className="flex flex-wrap gap-x-6 gap-y-2 text-dark-muted text-sm mb-8">
        {date && (
          <span className="inline-flex items-center gap-2">
            <FaCalendarAlt className="text-python-blue w-3.5 h-3.5" /> {date}
          </span>
        )}
        {time && (
          <span className="inline-flex items-center gap-2">
            <FaClock className="text-python-blue w-3.5 h-3.5" /> {time}
          </span>
        )}
        {event.venue && (
          <span className="inline-flex items-center gap-2">
            <FaMapMarkerAlt className="text-python-blue w-3.5 h-3.5" /> {event.venue}
          </span>
        )}
        {event.speaker && (
          <span className="inline-flex items-center gap-2">
            <FaUser className="text-python-blue w-3.5 h-3.5" /> {event.speaker}
          </span>
        )}
      </div>

      {event.coverImageUrl ? (
        <img src={event.coverImageUrl} alt="" className="w-full max-h-96 object-cover rounded-2xl border border-dark-border mb-10" />
      ) : (
        <div className="w-full h-56 rounded-2xl liquid-glass mb-10 flex items-center justify-center">
          <FaCalendarAlt className="w-12 h-12 text-python-blue/20" />
        </div>
      )}

      <div className="md liquid-glass rounded-2xl p-7 mb-10">
        {event.description?.trim() ? (
          <Markdown remarkPlugins={[remarkGfm]}>{event.description}</Markdown>
        ) : (
          <p className="text-dark-tertiary">No description yet.</p>
        )}
      </div>

      {event.registrationUrl && (
        <div className="text-center">
          <span className="inline-block bg-python-blue text-white rounded-full px-8 py-3.5 font-semibold btn-glow">Register Now</span>
        </div>
      )}
    </article>
  );
}
