import type { Resource } from "@/lib/resources";

const TYPE_LABEL: Record<Resource["type"], string> = {
  course: "Course", book: "Book", docs: "Docs", video: "Video", article: "Article", paper: "Paper", practice: "Practice", podcast: "Podcast",
};

/** Three resources for one learning item: a type chip, then the title as an outbound link. */
export default function ResourceList({ items, compact }: { items: Resource[]; compact?: boolean }) {
  return (
    <ul className={`reslist${compact ? " compact" : ""}`}>
      {items.map((r) => (
        <li key={r.url}>
          <span className={`rtype ${r.type}`}>{TYPE_LABEL[r.type]}</span>
          <a href={r.url} target="_blank" rel="noreferrer">{r.title}<span aria-hidden> ↗</span></a>
        </li>
      ))}
    </ul>
  );
}
