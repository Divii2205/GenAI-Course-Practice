# Screenshots — Week 2 · 01 StudyPilot AI Plan Preview

Live run on 16 December 2026 with real Gemini answers. Server logs show which model replied and every step the server took.
No API key, password or connection string appears in any image. All data is synthetic.

## Browser (real React app in Edge)

**The Plans page with the new AI study plan panel. Nothing has been generated yet.**

![The Plans page with the new AI study plan panel. Nothing has been generated yet.](ui-01-plans-page.png)

**Preview: 5 days and 7.5 hours from the saved goal. Plans in the database: 0 before, 0 after — nothing saved.**

![Preview: 5 days and 7.5 hours from the saved goal. Plans in the database: 0 before, 0 after — nothing saved.](ui-02-preview-not-saved.png)

**After Confirm: the approved (edited) draft is saved as an AI plan. Plans in the database now: 1.**

![After Confirm: the approved (edited) draft is saved as an AI plan. Plans in the database now: 1.](ui-03-confirmed-and-saved.png)

**The goal was edited after the preview: the server answers 409 and the app asks for a new preview. Nothing is saved.**

![The goal was edited after the preview: the server answers 409 and the app asks for a new preview. Nothing is saved.](ui-04-goal-changed-409.png)


## API requests and responses

**Preview react goal deadline in 4 days 1 5 h day**

![Preview react goal deadline in 4 days 1 5 h day](api-01-preview-react-goal-deadline-in-4-days-1-5-h-day.png)

**Regenerate the same goal**

![Regenerate the same goal](api-02-regenerate-the-same-goal.png)

**Preview deadline today**

![Preview deadline today](api-03-preview-deadline-today.png)

**Preview past deadline expect 400**

![Preview past deadline expect 400](api-04-preview-past-deadline-expect-400.png)

**Preview more than 30 days expect 400**

![Preview more than 30 days expect 400](api-05-preview-more-than-30-days-expect-400.png)

**Preview invalid id expect 400**

![Preview invalid id expect 400](api-06-preview-invalid-id-expect-400.png)

**Preview unknown id expect 404**

![Preview unknown id expect 404](api-07-preview-unknown-id-expect-404.png)

**Confirm the preview**

![Confirm the preview](api-08-confirm-the-preview.png)

**Bonus confirm the same preview again**

![Bonus confirm the same preview again](api-09-bonus-confirm-the-same-preview-again.png)

**Confirm after the goal was edited expect 409**

![Confirm after the goal was edited expect 409](api-10-confirm-after-the-goal-was-edited-expect-409.png)

**Confirm a blank draft expect 400**

![Confirm a blank draft expect 400](api-11-confirm-a-blank-draft-expect-400.png)

**Database w2 study pilot 5 studygoal 1 studyplan**

![Database w2 study pilot 5 studygoal 1 studyplan](api-13-database-w2-study-pilot-5-studygoal-1-studyplan.png)

**Server log**

![Server log](api-server-log.png)

