import React, { useState } from "react";
import { api } from "../services/api.js";
import { isPreviewStale, draftProblem, confirmBody, errorMessage } from "../services/aiPlan.js";

/**
 * AI plan panel: Preview -> (edit) -> Confirm.
 * Preview and Regenerate never save anything. Only Confirm saves the approved draft.
 */
export default function AiPlanPreview({ goals, reload }) {
  const [goalId, setGoalId] = useState("");
  const [preview, setPreview] = useState(null);
  const [draft, setDraft] = useState("");
  const [pending, setPending] = useState(""); // "preview" | "confirm" | ""
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const stale = isPreviewStale(preview, goals);

  function chooseGoal(id) {
    // A preview belongs to one goal: changing the goal throws it away.
    setGoalId(id);
    setPreview(null);
    setDraft("");
    setError("");
    setNotice("");
  }

  async function makePreview() {
    if (!goalId || pending) return;
    setPending("preview");
    setError("");
    setNotice("");
    try {
      const data = await api("/plans/preview", "POST", { goalId });
      setPreview(data);
      setDraft(data.generatedPlan);
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setPending("");
    }
  }

  async function confirm() {
    const problem = draftProblem(draft);
    if (problem) return setError(problem);
    if (!preview || pending) return;
    setPending("confirm");
    setError("");
    try {
      const saved = await api("/plans/confirm", "POST", confirmBody(preview, draft));
      setNotice(saved.duplicate ? "This preview was already saved." : "Plan saved. You can find it below.");
      setPreview(null);
      setDraft("");
      await reload();
    } catch (e) {
      setError(errorMessage(e));
      if (e.status === 409) setPreview(null); // stale: a new preview is required
    } finally {
      setPending("");
    }
  }

  function discard() {
    setPreview(null);
    setDraft("");
    setError("");
  }

  return (
    <section className="panel" aria-label="AI study plan">
      <h2>✨ AI study plan</h2>
      <p>Preview a plan made from your saved goal. Nothing is saved until you confirm.</p>
      <label>
        Study goal
        <select value={goalId} onChange={(e) => chooseGoal(e.target.value)} disabled={!!pending}>
          <option value="">Select a goal</option>
          {goals.map((g) => (
            <option key={g._id} value={g._id}>
              {g.subject} — due {g.deadline.slice(0, 10)}
            </option>
          ))}
        </select>
      </label>
      <div className="actions">
        <button type="button" onClick={makePreview} disabled={!goalId || !!pending}>
          {pending === "preview" ? "Creating preview…" : preview ? "Regenerate" : "Preview plan"}
        </button>
      </div>

      {error && <p role="alert" className="error">{error}</p>}
      {notice && <p role="status" className="success">{notice}</p>}

      {preview && (
        <div className="preview">
          <p className="meta">
            <strong>{preview.days}</strong> day(s) · <strong>{preview.availableHours}</strong> study hours in total · not saved yet
          </p>
          {stale && (
            <p role="alert" className="error">
              This goal was edited after the preview. Please preview again before saving.
            </p>
          )}
          <label>
            Plan draft (you can edit it before saving)
            <textarea className="draft" value={draft} onChange={(e) => setDraft(e.target.value)} />
          </label>
          <div className="actions">
            <button type="button" onClick={confirm} disabled={!!pending || stale}>
              {pending === "confirm" ? "Saving…" : "Confirm and save"}
            </button>
            <button type="button" className="secondary" onClick={discard} disabled={!!pending}>
              Discard
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
