import AreaForm from "@/components/AreaForm";

export default function NewArea() {
  return (
    <main>
      <section className="page-hero"><div className="wrap"><p className="eyebrow">Wheel of life</p><h1>New area</h1></div></section>
      <section className="band"><div className="plain">
        <AreaForm initial={{
          name: "", shortName: "", colour: "#6f8f3a", role: "steady", roleLabel: "Steady", scoreNow: 5, scoreTarget: 7,
          looksLike: "", goal: "", doneWhen: "", targets: [], niceToHave: [], habits: [],
        }} />
      </div></section>
    </main>
  );
}
