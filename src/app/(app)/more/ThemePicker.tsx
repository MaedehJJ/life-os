"use client";
import { useEffect, useState } from "react";

type T = "system" | "light" | "dark";

export default function ThemePicker() {
  const [t, setT] = useState<T>("system");
  useEffect(() => {
    const v = localStorage.getItem("lifeos-theme");
    if (v === "light" || v === "dark") setT(v);
  }, []);
  const pick = (v: T) => {
    setT(v);
    if (v === "system") { localStorage.removeItem("lifeos-theme"); delete document.documentElement.dataset.theme; }
    else { localStorage.setItem("lifeos-theme", v); document.documentElement.dataset.theme = v; }
  };
  return (
    <div className="opts" role="group" aria-label="Theme">
      {(["system", "light", "dark"] as T[]).map((v) => (
        <button key={v} className={`pill${t === v ? " on" : ""}`} aria-pressed={t === v} onClick={() => pick(v)}>
          {v === "system" ? "Match phone" : v === "light" ? "Light" : "Dark"}
        </button>
      ))}
    </div>
  );
}
