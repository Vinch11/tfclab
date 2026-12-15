# Race simulation rules

- The « Intensité et glucides en course » recap has one source, `lib/raceSimulation/raceIntensityCarbs` (read-only projection of the RaceCard: `target.text`, `carbs.burnGH`, `carbs.gh`, one row per discipline, no transitions); `/race`, the exported race card and the athlete reports (standard and Express, via `reportRaceIntensity`) render it and show no second carb table. A missing value keeps a named state, never 0. Why: expenditure and intake were shown in different places with different wording, and a marathon report presented a bike chapter.
