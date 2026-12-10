export default function Offline() {
  return (
    <main className="gate-page">
      <div>
        <h1>You&apos;re offline</h1>
        <p>This page hasn&apos;t been saved on this phone yet. Today works offline once you&apos;ve opened it with a connection.</p>
        <a className="btn" href="/today" style={{ display: "inline-flex", alignItems: "center", textDecoration: "none" }}>Open Today</a>
      </div>
    </main>
  );
}
