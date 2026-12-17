/** Two-frame looping demo (start ↔ end position). Pure CSS, no JS timers. */
export default function MoveDemo({ id, name, size = "full" }: { id?: string; name: string; size?: "full" | "thumb" }) {
  if (!id) return null;
  return (
    <span className={`mv-demo ${size}`} role="img" aria-label={`${name}: start and end position`}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={`/moves/${id}/0.jpg`} alt="" loading="lazy" />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={`/moves/${id}/1.jpg`} alt="" loading="lazy" />
    </span>
  );
}
