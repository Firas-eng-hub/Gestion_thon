import { useEffect, useRef } from "react";

const TEXT = "Une journée de production, du premier pointage au dernier visa, sans une seule feuille de papier.";

/** Grande phrase dont les mots passent du gris à l'encre un par un en entrant dans l'écran. */
export function TaglineReveal() {
  const ref = useRef<HTMLParagraphElement>(null);
  useEffect(() => {
    const words = ref.current?.querySelectorAll<HTMLSpanElement>(".word");
    if (!words) return;
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (!e.isIntersecting) continue;
          e.target.classList.add("is-on");
          io.unobserve(e.target);
        }
      },
      { rootMargin: "0px 0px -35% 0px" },
    );
    words.forEach((w) => io.observe(w));
    return () => io.disconnect();
  }, []);

  return (
    <section className="px-4 py-24 sm:py-32">
      <p ref={ref} className="mx-auto max-w-[680px] text-balance font-serif text-3xl font-medium leading-tight sm:text-5xl sm:leading-[1.1]">
        {TEXT.split(" ").map((w, i) => (
          <span key={i} className="word">
            {w}{" "}
          </span>
        ))}
      </p>
    </section>
  );
}
