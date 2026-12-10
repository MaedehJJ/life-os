"use client";
import { useState } from "react";
import { useSave } from "@/lib/useSave";

export default function AddTask() {
  const save = useSave();
  const [title, setTitle] = useState("");
  const [due, setDue] = useState("");
  return (
    <form className="addtask" onSubmit={async (e) => { e.preventDefault(); if (await save.call("POST", "/api/tasks", { title, due: due || null })) { setTitle(""); setDue(""); } }}>
      <input className="inp" placeholder="Add a task" value={title} onChange={(e) => setTitle(e.target.value)} aria-label="New task" />
      <input className="inp" type="date" value={due} onChange={(e) => setDue(e.target.value)} aria-label="Due date" />
      <button className="btn primary sm" disabled={save.busy || !title.trim()}>Add</button>
      {save.error && <p className="err">{save.error}</p>}
    </form>
  );
}
