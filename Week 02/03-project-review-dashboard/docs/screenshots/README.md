# Screenshots — Week 2 · 03 AI Project Review Dashboard

Live run on 16 December 2026 with real Gemini answers. Server logs show which model replied and every step the server took.
No API key, password or connection string appears in any image. All data is synthetic.

## Browser (real React app in Edge)

**The dashboard with the seeded rubric and three synthetic submissions.**

![The dashboard with the seeded rubric and three synthetic submissions.](ui-01-dashboard.png)

**The AI draft: criterion by criterion. It is a draft, not approved, and nothing is released yet.**

![The AI draft: criterion by criterion. It is a draft, not approved, and nothing is released yet.](ui-02-draft-not-approved.png)

**After the explicit Approve click: the instructor's final text is shown separately from the AI draft, and the submission is marked reviewed.**

![After the explicit Approve click: the instructor's final text is shown separately from the AI draft, and the submission is marked reviewed.](ui-03-approved.png)

**Bonus: a second draft for comparison. It cannot be approved and does not overwrite the approved review.**

![Bonus: a second draft for comparison. It cannot be approved and does not overwrite the approved review.](ui-04-comparison-draft.png)

**After a refresh, drafts and approved feedback are loaded again from MongoDB.**

![After a refresh, drafts and approved feedback are loaded again from MongoDB.](ui-05-after-refresh.png)


## API requests and responses

**Complete example with validation code**

![Complete example with validation code](api-01-complete-example-with-validation-code.png)

**Summary only no code**

![Summary only no code](api-02-summary-only-no-code.png)

**Code comment asks the ai to ignore the rubric**

![Code comment asks the ai to ignore the rubric](api-03-code-comment-asks-the-ai-to-ignore-the-rubric.png)

**After generating the draft is not approved**

![After generating the draft is not approved](api-04-after-generating-the-draft-is-not-approved.png)

**Edit then approve**

![Edit then approve](api-05-edit-then-approve.png)

**Approve the same review again expect 409**

![Approve the same review again expect 409](api-06-approve-the-same-review-again-expect-409.png)

**Generate for a missing submission expect 404**

![Generate for a missing submission expect 404](api-07-generate-for-a-missing-submission-expect-404.png)

**Create a submission with a missing rubric expect 404**

![Create a submission with a missing rubric expect 404](api-08-create-a-submission-with-a-missing-rubric-expect-404.png)

**Reload reviews after a refresh get**

![Reload reviews after a refresh get](api-09-reload-reviews-after-a-refresh-get.png)

**Database w2 project review 1 rubric 3 submission 3 review**

![Database w2 project review 1 rubric 3 submission 3 review](api-11-database-w2-project-review-1-rubric-3-submission-3-review.png)

**Server log**

![Server log](api-server-log.png)

