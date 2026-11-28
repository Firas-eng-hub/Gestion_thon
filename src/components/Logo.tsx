/** Marque : couvercle de boîte vu de dessus, à plat. */
export function LogoMark({ size = 28 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden>
      <rect width="64" height="64" rx="14" fill="var(--color-accent)" />
      <circle cx="32" cy="32" r="19" fill="none" stroke="#fff" strokeWidth="3.5" />
      <circle cx="32" cy="32" r="12" fill="none" stroke="#fff" strokeWidth="2" />
      <rect x="26" y="18.5" width="12" height="4" rx="2" fill="#fff" />
    </svg>
  );
}
