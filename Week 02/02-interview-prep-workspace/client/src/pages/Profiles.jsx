import React, { useState } from "react";
import { api } from "../services/api.js";
import { LEVELS, parseTopics, profileProblem } from "../services/practice.js";

const empty = { role: "", experienceLevel: "Intermediate", topics: "" };

export default function Profiles({ profiles, profileId, setProfileId, onCreated }) {
  const [form, setForm] = useState(empty);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const set = (key, value) => setForm((f) => ({ ...f, [key]: value }));

  async function submit(e) {
    e.preventDefault();
    const problem = profileProblem(form);
    if (problem) return setError(problem);
    setBusy(true);
    setError("");
    try {
      const created = await api("/profiles", "POST", { ...form, role: form.role.trim(), topics: parseTopics(form.topics) });
      setForm(empty);
      await onCreated();
      setProfileId(created._id);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <h1>Interview profiles</h1>
      <section className="panel">
        <h2>New profile</h2>
        <form onSubmit={submit}>
          <div className="formgrid">
            <label>
              Role
              <input value={form.role} onChange={(e) => set("role", e.target.value)} placeholder="Frontend Developer" />
            </label>
            <label>
              Experience level
              <select value={form.experienceLevel} onChange={(e) => set("experienceLevel", e.target.value)}>
                {LEVELS.map((l) => (
                  <option key={l}>{l}</option>
                ))}
              </select>
            </label>
            <label>
              Topics (comma separated)
              <input value={form.topics} onChange={(e) => set("topics", e.target.value)} placeholder="JavaScript, React, browser APIs" />
            </label>
          </div>
          {error && <p role="alert" className="error">{error}</p>}
          <button disabled={busy}>{busy ? "Saving…" : "Save profile"}</button>
        </form>
      </section>
      <div className="cards">
        {profiles.map((p) => (
          <article key={p._id} className={p._id === profileId ? "selected" : ""}>
            <span className="tag">{p.experienceLevel}</span>
            <h2>{p.role}</h2>
            <p>{p.topics.join(", ")}</p>
            <button className="secondary" onClick={() => setProfileId(p._id)} disabled={p._id === profileId}>
              {p._id === profileId ? "Selected" : "Use this profile"}
            </button>
          </article>
        ))}
      </div>
      {!profiles.length && <p>No profiles yet. Create one above.</p>}
    </>
  );
}
