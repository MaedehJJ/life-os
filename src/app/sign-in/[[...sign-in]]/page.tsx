import { SignIn } from "@clerk/nextjs";

export default function Page() {
  return (
    <main className="gate-page">
      <div>
        <h1 style={{ marginBottom: 24 }}>Life OS</h1>
        <SignIn appearance={{ variables: { colorPrimary: "#2d3a22", fontFamily: "var(--font-manrope)" } }} />
      </div>
    </main>
  );
}
