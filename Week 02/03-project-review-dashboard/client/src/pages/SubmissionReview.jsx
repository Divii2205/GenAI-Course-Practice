import React, { useEffect, useState } from "react";
import { api } from "../services/api.js";
import { canApprove, reviewLabel } from "../services/review.js";

/** One submission: its evidence, AI drafts and the explicit approval step. */
export default function SubmissionReview({ submission, onChanged }) {
  const [reviews, setReviews] = useState([]);
  const [finals, setFinals] = useState({}); // review id -> edited final text
  const [pending, setPending] = useState("");
  const [error, setError] = useState("");

  async function loadReviews() {
    const list = await api(`/submissions/${submission._id}/reviews`);
    setReviews(list);
    setFinals((f) => Object.fromEntries(list.map((r) => [r._id, f[r._id] ?? r.finalFeedback ?? r.draftFeedback])));
  }

  useEffect(() => {
    loadReviews().catch((e) => setError(e.message));
  }, [submission._id]);

  async function generate() {
    setPending("generate");
    setError("");
    try {
      await api(`/submissions/${submission._id}/reviews`, "POST");
      await loadReviews();
    } catch (e) {
      setError(e.message);
    } finally {
      setPending("");
    }
  }

  async function approve(review) {
    const text = (finals[review._id] ?? "").trim();
    if (!text) return setError("The approved feedback cannot be empty.");
    if (!confirm("Approve this feedback? It becomes the final, released version.")) return;
    setPending(review._id);
    setError("");
    try {
      await api(`/reviews/${review._id}/approve`, "PATCH", { finalFeedback: text });
      await loadReviews();
      await onChanged();
    } catch (e) {
      setError(e.message);
    } finally {
      setPending("");
    }
  }

  return (
    <>
      <section className="panel">
        <span className={`pill ${submission.status}`}>{submission.status}</span>{" "}
        <span className="tag">{submission.rubricId?.title ?? "Rubric"}</span>
        <h2>{submission.projectName}</h2>
        <p className="notes">{submission.summary}</p>
        {submission.codeExcerpt ? <pre className="code">{submission.codeExcerpt}</pre> : <p className="meta">No code excerpt supplied.</p>}
        <button onClick={generate} disabled={!!pending}>
          {pending === "generate" ? "Writing draft…" : reviews.length ? "Generate another draft" : "Generate AI draft"}
        </button>
        <p className="meta">The AI only writes a draft. Nothing is released until you approve it.</p>
        {error && <p role="alert" className="error">{error}</p>}
      </section>

      {reviews.map((r, i) => (
        <section className="panel" key={r._id}>
          <span className={`pill ${r.status}`}>{reviewLabel(r, reviews)}</span> <small>Draft {i + 1} · {new Date(r.createdAt).toLocaleString()}</small>
          <h2>AI draft</h2>
          <p className="notes">{r.draftFeedback}</p>
          {r.status === "approved" ? (
            <div className="preview">
              <h2>Instructor-approved feedback</h2>
              <p className="notes">{r.finalFeedback}</p>
              <p className="meta">Approved {new Date(r.approvedAt).toLocaleString()}</p>
            </div>
          ) : canApprove(r, reviews) ? (
            <div className="preview">
              <label>
                Final feedback (edit before approving)
                <textarea className="draft" value={finals[r._id] ?? ""} onChange={(e) => setFinals((f) => ({ ...f, [r._id]: e.target.value }))} />
              </label>
              <button onClick={() => approve(r)} disabled={!!pending}>
                {pending === r._id ? "Approving…" : "Approve and release"}
              </button>
            </div>
          ) : (
            <p className="meta">Kept for comparison. This submission already has an approved review.</p>
          )}
        </section>
      ))}
    </>
  );
}
