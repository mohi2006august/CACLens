"use client";

import { usePathname, useSearchParams } from "next/navigation";
import { useState } from "react";

import { MAX_NOTE } from "@/lib/share";

/**
 * DESIGN.md §2 "share annotated chart": write a note, then copy a link that pins this
 * exact view (explicit dates, toggles, attribution) with the note, or print it to PDF.
 * The note travels in the URL, so nothing is stored server side.
 */
export function ShareView({ start, end, initialNote }: { start: string; end: string; initialNote?: string }) {
  const pathname = usePathname();
  const params = useSearchParams();
  const [note, setNote] = useState(initialNote ?? "");
  const [status, setStatus] = useState("");
  const [link, setLink] = useState("");

  function shareUrl(): string {
    const next = new URLSearchParams(params.toString());
    // Pin the period: a relative range ("last 90 days") would drift as data refreshes.
    next.delete("days");
    next.set("start", start);
    next.set("end", end);
    const text = note.trim().slice(0, MAX_NOTE);
    if (text) next.set("note", text);
    else next.delete("note");
    return `${window.location.origin}${pathname}?${next.toString()}`;
  }

  async function copy() {
    const url = shareUrl();
    setLink(url); // always shown, so it can be copied by hand when the clipboard is blocked
    try {
      await navigator.clipboard.writeText(url);
      setStatus("Link copied");
    } catch {
      setStatus("Copy the link below (Ctrl+C)");
    }
  }

  return (
    <section className="card share-card no-print" aria-labelledby="share-title">
      <h2 id="share-title">Annotate and share</h2>
      <textarea
        aria-label="Note to include with the shared view"
        maxLength={MAX_NOTE}
        rows={2}
        value={note}
        onChange={(e) => setNote(e.target.value)}
        placeholder="e.g. CAC jump traced to low-fit leads from the new lookalike audience; pausing it Monday."
      />
      <div className="share-actions">
        <button type="button" className="btn" onClick={() => void copy()}>
          Copy share link
        </button>
        <button type="button" className="btn btn-ghost" onClick={() => window.print()}>
          Print / save as PDF
        </button>
        <span className="muted" role="status" aria-live="polite">
          {status}
        </span>
        <span className="muted share-hint">
          {note.length}/{MAX_NOTE} · the link keeps these dates and settings
        </span>
      </div>
      {link && (
        <input
          type="text"
          readOnly
          aria-label="Share link"
          className="share-link mono"
          value={link}
          onFocus={(e) => e.currentTarget.select()}
        />
      )}
    </section>
  );
}
