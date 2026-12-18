# Functional assessment

- Keep this module independent from coachingCompass, diagnostic rankings, metabolic engines, training plans and Nolio; FMS observations cannot establish a physiological limiter.
- Preserve the protocol version with every stored assessment and compare raw scores only between identical versions; the current source is the FMS Level 1 V2.9 November 2021 manual, not the older elbow/knee rotary screen.
- Preserve null versus pain zero, retain raw left/right scores and clearing results, and derive final scores through scoring.ts only; missing observations must not become neutral scores.
- Use the existing protected STAFF_COACH check and athlete coach ownership for all storage access; never trust staff-mode localStorage as authorization.
- Export with openPrintableHTML and the existing /print-preview mechanism; the browser's native print dialog saves the PDF.
- Reports read assessments only through `athleteReport.ts`: the athlete report shows the latest completed assessment by test date (then creation, then id) and only when its seven movements are finalized; drafts and incomplete assessments are never published, and no older assessment is substituted. `toAthleteFunctional` strips coach notes, session notes and coach ideas; resting measures appear only when listed in `shared_resting`. Pain is never paired with an exercise, and no text predicts injury or performance. Why: the athlete chapter must show real observations only, without leaking the coach's internal notes.
- The full history, raw scores and dated comparison belong to the coach report annex (`functionalCoachSectionHTML`), never to the athlete report. Why: athlete reports carry no history.
