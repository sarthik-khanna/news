"use client";

import { useCallback, useRef, useState } from "react";

/** Callback-ref IntersectionObserver hook: `[ref, inView]`. Defaults to in view until observed. */
export function useInView<T extends Element>(options?: IntersectionObserverInit): [(node: T | null) => void, boolean] {
  const [inView, setInView] = useState(true);
  const observer = useRef<IntersectionObserver | null>(null);
  const rootMargin = options?.rootMargin;
  const threshold = options?.threshold;

  const ref = useCallback(
    (node: T | null) => {
      observer.current?.disconnect();
      observer.current = null;
      if (!node || typeof IntersectionObserver === "undefined") return;
      observer.current = new IntersectionObserver(([entry]) => setInView(entry.isIntersecting), { rootMargin, threshold });
      observer.current.observe(node);
    },
    [rootMargin, threshold],
  );

  return [ref, inView];
}
