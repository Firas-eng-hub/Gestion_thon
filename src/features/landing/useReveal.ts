import { useEffect, useRef } from "react";

/**
 * Apparition au défilement : l'élément monte de 32 px et apparaît, une seule fois.
 * IntersectionObserver (pas d'écouteur de scroll). Classes .reveal / .is-visible dans landing.css.
 */
export function useReveal<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        el.classList.add("is-visible");
        io.disconnect();
      },
      { rootMargin: "0px 0px -10% 0px" },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return ref;
}
