import React, { useEffect, useState } from "react";
import { api } from "../services/api.js";
import { RUBRICS, questionsFrom, validCount } from "../services/practice.js";
import ProfilePicker from "./ProfilePicker.jsx";

export default function Practice({ profiles, profileId, setProfileId }) {
  const [count, setCount] = useState(5);
  const [sets, setSets] = useState([]);
  const [question, setQuestion] = useState("");
  const [answer, setAnswer] = useState("");
  const [rubric, setRubric] = useState("conceptual");
  const [review, setReview] = useState(null);
  const [pending, setPending] = useState(""); // "generate" | "review" | ""
  const [error, setError] = useState("");

  // Saved question sets come from MongoDB, so they are still here after a refresh.
  useEffect(() => {
    setSets([]);
    setReview(null);
    setError("");
    if (!profileId) return;
    api(`/profiles/${profileId}/practice-sets`).then(setSets).catch((e) => setError(e.message));
  }, [profileId]);

  async function generate() {
    if (!validCount(count)) return setError("Choose between 1 and 10 questions.");
    setPending("generate");
    setError("");
    try {
      const set = await api("/practice/generate", "POST", { profileId, questionCount: Number(count) });
      setSets((s) => [set, ...s]);
    } catch (e) {
      setError(e.message);
    } finally {
      setPending("");
    }
  }

  async function submitReview(e) {
    e.preventDefault();
    if (!question.trim() || !answer.trim()) return setError("Please enter both the question and your answer.");
    setPending("review");
    setError("");
    setReview(null);
    try {
      setReview(await api("/practice/review", "POST", { profileId, question: question.trim(), answer: answer.trim(), rubric }));
    } catch (err) {
      setError(err.message);
    } finally {
      setPending("");
    }
  }

  const latest = sets[0];

  return (
    <>
      <h1>Practice</h1>
      <section className="panel">
        <h2>1. Get questions</h2>
        <div className="formgrid">
          <ProfilePicker profiles={profiles} profileId={profileId} setProfileId={setProfileId} disabled={!!pending} />
          <label>
            Number of questions (1–10)
            <input type="number" min="1" max="10" value={count} onChange={(e) => setCount(e.target.value)} />
          </label>
        </div>
        <button onClick={generate} disabled={!profileId || !!pending}>
          {pending === "generate" ? "Writing questions…" : "Generate questions"}
        </button>
        {latest && (
          <div className="questions">
            <p className="meta">Latest set · {new Date(latest.createdAt).toLocaleString()} · click a question to answer it</p>
            <ol>
              {questionsFrom(latest.questionsText).map((q, i) => (
                <li key={i}>
                  <button type="button" className="link" onClick={() => setQuestion(q)}>
                    {q}
                  </button>
                </li>
              ))}
            </ol>
            {questionsFrom(latest.questionsText).length === 0 && <p className="notes">{latest.questionsText}</p>}
          </div>
        )}
      </section>

      <section className="panel">
        <h2>2. Answer and get feedback</h2>
        <form onSubmit={submitReview}>
          <label>
            Question
            <input value={question} onChange={(e) => setQuestion(e.target.value)} placeholder="Explain closures" />
          </label>
          <label>
            Your answer
            <textarea value={answer} onChange={(e) => setAnswer(e.target.value)} />
          </label>
          <label>
            Rubric
            <select value={rubric} onChange={(e) => setRubric(e.target.value)}>
              {RUBRICS.map((r) => (
                <option key={r.value} value={r.value}>
                  {r.label}
                </option>
              ))}
            </select>
          </label>
          <button disabled={!profileId || !!pending}>{pending === "review" ? "Reviewing…" : "Get feedback"}</button>
        </form>
        {error && <p role="alert" className="error">{error}</p>}
        {review && (
          <div className="preview">
            <p className="meta">Saved to your feedback history · {review.rubric} rubric</p>
            <p className="notes">{review.feedback}</p>
          </div>
        )}
      </section>
    </>
  );
}
