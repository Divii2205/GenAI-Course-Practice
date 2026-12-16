import React, { useEffect, useState } from "react";
import { api } from "../services/api.js";
import ProfilePicker from "./ProfilePicker.jsx";

/** Saved reviews for one profile, loaded from MongoDB (they survive a page refresh). */
export default function History({ profiles, profileId, setProfileId }) {
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    setReviews([]);
    setError("");
    if (!profileId) return;
    setLoading(true);
    api(`/profiles/${profileId}/reviews`)
      .then(setReviews)
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, [profileId]);

  return (
    <>
      <h1>Feedback history</h1>
      <section className="panel">
        <ProfilePicker profiles={profiles} profileId={profileId} setProfileId={setProfileId} />
      </section>
      {loading && <p role="status">Loading…</p>}
      {error && <p role="alert" className="error">{error}</p>}
      <div className="cards single">
        {reviews.map((r) => (
          <article key={r._id}>
            <span className="tag">{r.rubric}</span> <small>{new Date(r.createdAt).toLocaleString()}</small>
            <h2>{r.question}</h2>
            <p className="answer">
              <strong>Your answer:</strong> {r.answer}
            </p>
            <p className="notes">{r.feedback}</p>
          </article>
        ))}
      </div>
      {!loading && profileId && !reviews.length && !error && <p>No feedback saved for this profile yet.</p>}
    </>
  );
}
