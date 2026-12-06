"use client";

import { useEffect, useState } from "react";
import type { Locale } from "@/lib/i18n";
import type { Article } from "@/lib/types";

export type LiteArticle = Pick<Article, "id" | "slug" | "title" | "source" | "publishedAt" | "category">;

export const LIVE_POLL_MS = 120_000;

interface Store {
  items: LiteArticle[];
  listeners: Set<(items: LiteArticle[]) => void>;
  timer: number | null;
}
const stores = new Map<Locale, Store>();

async function refresh(lang: Locale, store: Store) {
  if (document.visibilityState === "hidden") return;
  try {
    const res = await fetch(`/api/live?lang=${lang}`, { cache: "no-store" });
    if (!res.ok) return;
    const body = (await res.json()) as { success: boolean; data?: LiteArticle[] };
    if (!body.success || !body.data?.length) return;
    store.items = body.data;
    store.listeners.forEach((fn) => fn(body.data!));
  } catch {
    // Network hiccup: keep showing the last good list and try again next tick.
  }
}

/**
 * One shared poller per language for the ticker and the live panel.
 * Starts from server-rendered items and swaps in fresh ones every two minutes.
 */
export function useLiveFeed(lang: Locale, initial: LiteArticle[]): LiteArticle[] {
  // Mounted after a client-side navigation, start from what the shared poller already has.
  const [items, setItems] = useState(() => stores.get(lang)?.items ?? initial);

  useEffect(() => {
    let store = stores.get(lang);
    if (!store) {
      store = { items: initial, listeners: new Set(), timer: null };
      stores.set(lang, store);
    }
    const current = store;
    current.listeners.add(setItems);
    const onVisible = () => document.visibilityState === "visible" && refresh(lang, current);
    if (current.timer === null) {
      current.timer = window.setInterval(() => refresh(lang, current), LIVE_POLL_MS);
    }
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      document.removeEventListener("visibilitychange", onVisible);
      current.listeners.delete(setItems);
      if (!current.listeners.size && current.timer !== null) {
        window.clearInterval(current.timer);
        current.timer = null;
      }
    };
    // `initial` only seeds the store; later server renders don't reset it.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lang]);

  return items;
}
