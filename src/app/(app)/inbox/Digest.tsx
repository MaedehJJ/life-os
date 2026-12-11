import type { MdBlock } from "@/lib/inbox";

/** Blocks come from digestBlocks(): every string is already HTML-escaped, with only <a href="https://…"> and <b> added. */
export default function Digest({ blocks }: { blocks: MdBlock[] }) {
  return (
    <div className="digest">
      {blocks.map((b, i) =>
        b.kind === "h" ? <h3 key={i} dangerouslySetInnerHTML={{ __html: b.html }} />
        : b.kind === "ul" ? <ul key={i}>{b.items.map((x, j) => <li key={j} dangerouslySetInnerHTML={{ __html: x }} />)}</ul>
        : <p key={i} dangerouslySetInnerHTML={{ __html: b.html }} />)}
    </div>
  );
}
