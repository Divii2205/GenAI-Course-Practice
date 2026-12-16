import React, { useEffect, useState } from "react";
import { api } from "./services/api.js";
import Records from "./pages/Records.jsx";
import SubmissionReview from "./pages/SubmissionReview.jsx";

export default function App() {
  const [rubrics, setRubrics] = useState([]);
  const [submissions, setSubmissions] = useState([]);
  const [selectedId, setSelectedId] = useState("");
  const [error, setError] = useState("");

  async function load() {
    const [r, s] = await Promise.all([api("/rubrics"), api("/submissions")]);
    setRubrics(r);
    setSubmissions(s);
    setSelectedId((current) => current || s[0]?._id || "");
  }

  useEffect(() => {
    load().catch((e) => setError(e.message));
  }, []);

  const selected = submissions.find((s) => s._id === selectedId);

  return (
    <div className="layout">
      <aside>
        <div className="brand">
          Review <span>Desk</span>
        </div>
        <small>PROJECT SUBMISSIONS</small>
        <nav>
          {submissions.map((s) => (
            <button key={s._id} className={s._id === selectedId ? "active" : ""} onClick={() => setSelectedId(s._id)}>
              {s.projectName}
              <span className={`pill ${s.status}`}>{s.status}</span>
            </button>
          ))}
          {!submissions.length && <small>No submissions yet</small>}
        </nav>
        <footer>Week 2 · AI draft, human approval</footer>
      </aside>
      <main>
        <h1>Project review dashboard</h1>
        {error && (
          <div role="alert" className="error">
            {error}{" "}
            <button className="secondary" onClick={() => { setError(""); load().catch((e) => setError(e.message)); }}>
              Retry
            </button>
          </div>
        )}
        {selected ? (
          <SubmissionReview key={selected._id} submission={selected} onChanged={load} />
        ) : (
          <p>Add a rubric and a submission below, then select the submission on the left.</p>
        )}
        <Records rubrics={rubrics} onCreated={async (id) => { await load(); if (id) setSelectedId(id); }} />
      </main>
    </div>
  );
}
