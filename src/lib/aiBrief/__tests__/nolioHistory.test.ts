import { describe, expect, it } from "vitest";
import { hoursText, nolioSituationText, summarizeHistory, type HistorySession, type NolioHistory } from "@/lib/aiBrief/nolioHistory";

const TODAY = "2026-12-07";
const s = (date: string, sport: HistorySession["sport"], min: number, load: number | null = null): HistorySession => ({ date, sport, durationSec: min * 60, distanceKm: null, load });

// Profil de reprise : printemps chargé, dernière sortie vélo le 4 octobre, coupure en novembre.
const history: NolioHistory = {
  from: "2025-12-08", to: TODAY,
  sessions: [
    s("2026-04-27", "bike", 300), s("2026-04-28", "bike", 360), s("2026-04-30", "run", 90), s("2026-05-02", "bike", 420),
    s("2026-10-04", "bike", 167, 132), s("2026-10-11", "run", 72, 66), s("2026-10-13", "run", 53, 48), s("2026-10-15", "swim", 35, 22),
    s("2026-10-29", "swim", 55, 41), s("2026-10-31", "run", 100, 73), s("2026-11-10", "swim", 52, 42), s("2026-11-13", "strength", 24, 18),
    s("2026-11-15", "run", 88, 72), s("2026-11-28", "run", 75, 54), s("2026-11-30", "swim", 50, 37), s("2026-12-04", "run", 45, 57),
    s("2026-11-26", "other", 200),
  ],
  competitions: [{ date: "2026-05-31", name: "IM 70.3 Kraichgau", sport: "other", durationSec: 11399, distanceKm: 88.15 }],
};

describe("Situation actuelle lue dans Nolio", () => {
  it("compte les volumes réels des 12 et 4 dernières semaines, sans les activités « autre »", () => {
    const r = summarizeHistory(history, TODAY);
    // 12 semaines (depuis le 15/09) : 167+72+53+35+55+100+52+24+88+75+50+45 = 816 min
    expect(Math.round(r.weeks12.perWeekSec / 60)).toBe(68);
    expect(Math.round((r.weeks12.bySportSec.bike ?? 0) / 60)).toBe(14);
    // 4 semaines (depuis le 10/11) : 52+24+88+75+50+45 = 334 min
    expect(Math.round(r.weeks4PerWeekSec / 60)).toBe(84);
    expect(r.otherSec12).toBe(200 * 60);
  });

  it("trouve la plus grosse semaine, la dernière séance par sport et les coupures", () => {
    const r = summarizeHistory(history, TODAY);
    expect(r.biggestWeek).toEqual({ start: "2026-04-27", sec: (300 + 360 + 90 + 420) * 60 });
    expect(r.lastBySport).toEqual({ bike: "2026-10-04", run: "2026-12-04", swim: "2026-11-30", strength: "2026-11-13" });
    expect(r.gaps).toEqual([
      { from: "2026-09-15", to: "2026-10-03", days: 19 },
      { from: "2026-10-16", to: "2026-10-28", days: 13 },
      { from: "2026-11-01", to: "2026-11-09", days: 9 },
      { from: "2026-11-16", to: "2026-11-27", days: 12 },
    ]);
  });

  it("écrit un texte factuel, avec l'ancienneté de la dernière sortie vélo et les compétitions", () => {
    const text = nolioSituationText(history, TODAY);
    expect(text).toContain("Lu dans Nolio le 07/12/2026, séances réalisées du 08/12/2025 au 07/12/2026.");
    expect(text).toContain("vélo 04/10/2026 (il y a 64 jours)");
    expect(text).toContain("du 16/11/2026 au 27/11/2026 (12 jours)");
    expect(text).toContain("IM 70.3 Kraichgau (31/05/2026, 3 h 10)");
    expect(text).toContain("Plus grosse semaine sur la période : 19 h 30 (semaine du 27/04/2026)");
    expect(text).toContain("Autres activités non comptées");
  });

  it("dit clairement quand un sport n'a aucune séance", () => {
    const text = nolioSituationText({ ...history, sessions: history.sessions.filter(x => x.sport !== "strength") }, TODAY);
    expect(text).toContain("force : aucune séance sur la période");
  });

  it("format des durées", () => {
    expect(hoursText(3600 * 3 + 600)).toBe("3 h 10");
    expect(hoursText(45 * 60)).toBe("45 min");
  });
});
