import React, { useState } from "react";
import { api } from "../services/api.js";
import { parseCriteria } from "../services/review.js";

const emptyRubric = { title: "", instructions: "", criteria: "" };
const emptySubmission = { rubricId: "", projectName: "", summary: "", codeExcerpt: "" };

/** Forms to add a rubric and a (synthetic) submission. */
export default function Records({ rubrics, onCreated }) {
  const [rubric, setRubric] = useState(emptyRubric);
  const [sub, setSub] = useState(emptySubmission);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function save(path, body, reset) {
    setBusy(true);
    setError("");
    try {
      const created = await api(path, "POST", body);
      reset();
      await onCreated(path === "/submissions" ? created._id : "");
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }

  function addRubric(e) {
    e.preventDefault();
    const parsed = parseCriteria(rubric.criteria);
    if (parsed.error) return setError(parsed.error);
    save("/rubrics", { title: rubric.title, assignmentInstructions: rubric.instructions, criteria: parsed.criteria }, () => setRubric(emptyRubric));
  }

  function addSubmission(e) {
    e.preventDefault();
    save("/submissions", sub, () => setSub(emptySubmission));
  }

  return (
    <div className="cards two">
      <section className="panel">
        <h2>Add a rubric</h2>
        <form onSubmit={addRubric}>
          <label>Title<input required value={rubric.title} onChange={(e) => setRubric({ ...rubric, title: e.target.value })} /></label>
          <label>Assignment instructions<textarea required value={rubric.instructions} onChange={(e) => setRubric({ ...rubric, instructions: e.target.value })} /></label>
          <label>
            Criteria (one per line, "Name: description")
            <textarea required value={rubric.criteria} placeholder={"Functionality: Required endpoints work\nValidation: Bad input is rejected"} onChange={(e) => setRubric({ ...rubric, criteria: e.target.value })} />
          </label>
          <button disabled={busy}>Save rubric</button>
        </form>
      </section>
      <section className="panel">
        <h2>Add a submission (synthetic data only)</h2>
        <form onSubmit={addSubmission}>
          <label>
            Rubric
            <select required value={sub.rubricId} onChange={(e) => setSub({ ...sub, rubricId: e.target.value })}>
              <option value="">Select a rubric</option>
              {rubrics.map((r) => <option key={r._id} value={r._id}>{r.title}</option>)}
            </select>
          </label>
          <label>Project name<input required value={sub.projectName} onChange={(e) => setSub({ ...sub, projectName: e.target.value })} /></label>
          <label>Summary<textarea required value={sub.summary} onChange={(e) => setSub({ ...sub, summary: e.target.value })} /></label>
          <label>Code excerpt (optional)<textarea className="draft" value={sub.codeExcerpt} onChange={(e) => setSub({ ...sub, codeExcerpt: e.target.value })} /></label>
          <button disabled={busy}>Save submission</button>
        </form>
      </section>
      {error && <p role="alert" className="error">{error}</p>}
    </div>
  );
}
