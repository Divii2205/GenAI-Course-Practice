import React from "react";

export default function ProfilePicker({ profiles, profileId, setProfileId, disabled }) {
  return (
    <label>
      Profile
      <select value={profileId} onChange={(e) => setProfileId(e.target.value)} disabled={disabled}>
        <option value="">Select a profile</option>
        {profiles.map((p) => (
          <option key={p._id} value={p._id}>
            {p.role} · {p.experienceLevel} · {p.topics.join(", ")}
          </option>
        ))}
      </select>
    </label>
  );
}
