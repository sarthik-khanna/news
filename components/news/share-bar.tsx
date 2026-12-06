"use client";

import { useState, useSyncExternalStore } from "react";
import { Check, Link2, Share2 } from "lucide-react";

const noopSubscribe = () => () => {};

interface ShareBarProps {
  url: string;
  title: string;
  labels: { share: string; copyLink: string; copied: string };
}

const btn =
  "inline-flex h-10 items-center gap-2 border border-rule px-3.5 text-sm font-semibold text-ink transition-colors hover:border-ink hover:bg-ink hover:text-white";

/** WhatsApp first: it is how most news travels in Punjab. */
export function ShareBar({ url, title, labels }: ShareBarProps) {
  const [copied, setCopied] = useState(false);
  const canShare = useSyncExternalStore(
    noopSubscribe,
    () => typeof navigator.share === "function",
    () => false,
  );
  const text = encodeURIComponent(`${title} ${url}`);
  const encodedUrl = encodeURIComponent(url);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2400);
    } catch {
      window.prompt(labels.copyLink, url);
    }
  };

  const nativeShare = async () => {
    try {
      await navigator.share({ title, url });
    } catch {
      // The reader closed the share sheet; nothing to do.
    }
  };

  return (
    <div className="flex flex-wrap items-center gap-2" aria-label={labels.share} role="group">
      <a className={btn} href={`https://wa.me/?text=${text}`} target="_blank" rel="noopener noreferrer">
        <svg aria-hidden viewBox="0 0 24 24" className="h-4 w-4 fill-current">
          <path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm0 18.2a8.2 8.2 0 0 1-4.2-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2Zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8-.2-.1-.4-.1-.6.1l-.8 1c-.1.2-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.2-.4.2-.4.7-1.3.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3 3 3 0 0 0-.9 2.2 5.2 5.2 0 0 0 1.1 2.7 11.8 11.8 0 0 0 4.5 4c1.7.7 2.3.8 3.2.6.5-.1 1.5-.6 1.7-1.2.2-.6.2-1.1.2-1.2-.1-.1-.3-.2-.5-.3Z" />
        </svg>
        WhatsApp
      </a>
      <a className={btn} href={`https://x.com/intent/post?text=${encodeURIComponent(title)}&url=${encodedUrl}`} target="_blank" rel="noopener noreferrer">
        <svg aria-hidden viewBox="0 0 24 24" className="h-3.5 w-3.5 fill-current">
          <path d="M17.8 3h3.1l-6.8 7.7L22 21h-6.2l-4.9-6.4L5.3 21H2.2l7.2-8.3L2 3h6.4l4.4 5.8L17.8 3Zm-1.1 16.2h1.7L7.4 4.7H5.6l11.1 14.5Z" />
        </svg>
        X
      </a>
      <a className={btn} href={`https://www.facebook.com/sharer/sharer.php?u=${encodedUrl}`} target="_blank" rel="noopener noreferrer">
        <svg aria-hidden viewBox="0 0 24 24" className="h-4 w-4 fill-current">
          <path d="M13.5 21v-7.5h2.5l.4-3h-2.9V8.6c0-.9.3-1.5 1.5-1.5h1.6V4.4A21 21 0 0 0 14.3 4c-2.3 0-3.8 1.4-3.8 3.9v2.6H8v3h2.5V21h3Z" />
        </svg>
        Facebook
      </a>
      <button type="button" onClick={copy} className={btn} aria-live="polite">
        {copied ? <Check className="h-4 w-4" aria-hidden /> : <Link2 className="h-4 w-4" aria-hidden />}
        {copied ? labels.copied : labels.copyLink}
      </button>
      {canShare ? (
        <button type="button" onClick={nativeShare} className={`${btn} sm:hidden`} aria-label={labels.share}>
          <Share2 className="h-4 w-4" aria-hidden />
        </button>
      ) : null}
    </div>
  );
}
