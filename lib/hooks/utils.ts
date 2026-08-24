import { useEffect, useRef, useState, useCallback } from "react";

/**
 * useDebounce
 * Delays updating a value until the user has stopped typing.
 * Used in SearchBar to avoid firing a query on every keystroke.
 *
 * @param value  The rapidly changing value (search input)
 * @param delay  Milliseconds to wait (default 300ms)
 */
export function useDebounce<T>(value: T, delay = 300): T {
  const [debounced, setDebounced] = useState<T>(value);

  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(timer);
  }, [value, delay]);

  return debounced;
}

/**
 * useIntersectionObserver
 * Fires a callback once when an element enters the viewport.
 * Used to trigger AnimatedNumber count-up on the hero stats section.
 *
 * @param threshold  0–1, fraction of element visible to trigger (default 0.3)
 * @param once       If true (default), unobserves after first trigger
 */
export function useIntersectionObserver(
  threshold = 0.3,
  once      = true,
): [React.RefCallback<HTMLElement>, boolean] {
  const [visible, setVisible] = useState(false);
  const observerRef = useRef<IntersectionObserver | null>(null);

  const ref = useCallback((node: HTMLElement | null) => {
    if (observerRef.current) observerRef.current.disconnect();
    if (!node) return;

    observerRef.current = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting) {
          setVisible(true);
          if (once) observerRef.current?.disconnect();
        } else if (!once) {
          setVisible(false);
        }
      },
      { threshold }
    );

    observerRef.current.observe(node);
  }, [threshold, once]);

  return [ref, visible];
}

/**
 * useOnClickOutside
 * Detects clicks outside a referenced element.
 * Used to close search dropdowns, filter drawers, modals.
 */
export function useOnClickOutside<T extends HTMLElement>(
  handler: () => void,
): React.RefObject<T> {
  const ref = useRef<T>(null);

  useEffect(() => {
    const listener = (e: MouseEvent | TouchEvent) => {
      if (!ref.current || ref.current.contains(e.target as Node)) return;
      handler();
    };

    document.addEventListener("mousedown",  listener);
    document.addEventListener("touchstart", listener);
    return () => {
      document.removeEventListener("mousedown",  listener);
      document.removeEventListener("touchstart", listener);
    };
  }, [handler]);

  return ref;
}

/**
 * useCountdown
 * Live countdown to a target date, updating every second.
 * Powers CountdownTimer on all hackathon cards.
 *
 * Returns: { d, h, m, s, ms } — days/hours/minutes/seconds/total-ms remaining
 */
export interface CountdownResult {
  d:  number;
  h:  number;
  m:  number;
  s:  number;
  ms: number;
}

export function useCountdown(target: Date | string): CountdownResult {
  const targetMs = typeof target === "string" ? new Date(target).getTime() : target.getTime();

  const calc = (): CountdownResult => {
    const diff = targetMs - Date.now();
    if (diff <= 0) return { d:0, h:0, m:0, s:0, ms:0 };
    return {
      d:  Math.floor(diff / 86_400_000),
      h:  Math.floor((diff % 86_400_000) / 3_600_000),
      m:  Math.floor((diff % 3_600_000)  / 60_000),
      s:  Math.floor((diff % 60_000)     / 1_000),
      ms: diff,
    };
  };

  const [t, setT] = useState<CountdownResult>(calc);

  useEffect(() => {
    const iv = setInterval(() => setT(calc()), 1_000);
    return () => clearInterval(iv);
  }, [targetMs]);

  return t;
}

/**
 * useAnimatedNumber
 * Counts up from 0 to target with an ease-out-cubic curve.
 * Triggered when the element enters the viewport.
 */
export function useAnimatedNumber(target: number, duration = 2000): [number, React.RefCallback<HTMLElement>] {
  const [val, setVal]           = useState(0);
  const [ref, visible]          = useIntersectionObserver(0.3, true);
  const hasStarted              = useRef(false);

  useEffect(() => {
    if (!visible || hasStarted.current) return;
    hasStarted.current = true;

    const t0   = performance.now();
    const tick = (now: number) => {
      const p = Math.min((now - t0) / duration, 1);
      const e = 1 - Math.pow(1 - p, 3); // ease-out-cubic
      setVal(Math.round(e * target));
      if (p < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }, [visible, target, duration]);

  return [val, ref];
}

/**
 * useLocalStorage
 * Safely reads/writes localStorage with SSR guard and JSON serialization.
 * Used for user preferences (view mode, city preference).
 */
export function useLocalStorage<T>(key: string, initial: T): [T, (v: T) => void] {
  const [state, setState] = useState<T>(() => {
    if (typeof window === "undefined") return initial;
    try {
      const item = localStorage.getItem(key);
      return item ? (JSON.parse(item) as T) : initial;
    } catch {
      return initial;
    }
  });

  const setValue = useCallback((value: T) => {
    setState(value);
    if (typeof window !== "undefined") {
      try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* quota */ }
    }
  }, [key]);

  return [state, setValue];
}

/**
 * useCopyToClipboard
 * Returns [copied, copyFn]. copied auto-resets to false after 2s.
 * Used for share button on hackathon detail pages.
 */
export function useCopyToClipboard(): [boolean, (text: string) => void] {
  const [copied, setCopied] = useState(false);

  const copy = useCallback((text: string) => {
    navigator.clipboard.writeText(text).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  }, []);

  return [copied, copy];
}

/**
 * useScrollProgress
 * Returns 0–1 representing scroll progress through the page.
 * Used for the reading progress bar on detail pages.
 */
export function useScrollProgress(): number {
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    const handler = () => {
      const el     = document.documentElement;
      const scroll = el.scrollTop  || document.body.scrollTop;
      const total  = el.scrollHeight - el.clientHeight;
      setProgress(total > 0 ? scroll / total : 0);
    };

    window.addEventListener("scroll", handler, { passive: true });
    return () => window.removeEventListener("scroll", handler);
  }, []);

  return progress;
}

/**
 * useMediaQuery
 * Reactive media query hook. Used for responsive sidebar behaviour.
 *
 * @example
 *   const isMobile = useMediaQuery("(max-width: 640px)");
 */
export function useMediaQuery(query: string): boolean {
  const [matches, setMatches] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const mq      = window.matchMedia(query);
    const handler = (e: MediaQueryListEvent) => setMatches(e.matches);
    setMatches(mq.matches);
    mq.addEventListener("change", handler);
    return () => mq.removeEventListener("change", handler);
  }, [query]);

  return matches;
}
