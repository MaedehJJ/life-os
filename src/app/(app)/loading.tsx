/** Shown instantly on tab switches (and prefetched with each tab link) while the page's data loads. */
export default function Loading() {
  return (
    <main aria-busy="true" aria-label="Loading">
      <section className="band hero skel-hero">
        <div className="wrap">
          <span className="skel skel-line" style={{ width: 110 }} />
          <span className="skel skel-title" />
          <span className="skel skel-line" style={{ width: "55%" }} />
        </div>
      </section>
      <section className="sec">
        <div className="wrap skel-grid">
          {Array.from({ length: 4 }, (_, i) => <span key={i} className="skel skel-card" />)}
        </div>
      </section>
    </main>
  );
}
