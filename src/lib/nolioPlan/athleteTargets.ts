/**
 * Valeurs Nolio de l'athlète utilisées par les cibles en % d'un plan (10/12/2026).
 *
 * Un modèle écrit en % de FTP, de VMA ou de vitesse critique en natation ne se traduit en
 * watts et en allures qu'au moment où Nolio l'applique, avec les valeurs de l'athlète dans
 * Nolio. Sans valeur, la montre reçoit les étapes de chaque séance mais aucune cible chiffrée.
 * Ce module dit au coach, avant d'appliquer le plan, quelles valeurs manquent.
 */
import type { TemplateContent } from "./templateToPlan";

export const TARGET_LABEL: Record<string, string> = {
  FTP: "FTP vélo", VMA: "VMA", VITESSECRITIQUENATATION: "vitesse critique en natation", FCMAX: "FC max",
  PMA: "PMA", VITESSECRITIQUERUNNING: "vitesse critique en course", PUISSANCECRITIQUECYCLISME: "puissance critique vélo", FTPRUNNING: "FTP course",
};
export const targetLabel = (key: string) => TARGET_LABEL[key] ?? key;

/** Clés des métriques citées par les cibles du plan, de la plus utilisée à la moins utilisée (RPE exclu). */
export function planTargetKeys(t: TemplateContent | null): string[] {
  if (!t) return [];
  const count = new Map<string, number>();
  for (const s of t.sessions) for (const p of s.parts ?? []) {
    if (!p.metric || p.metric === "RPE" || !/^[A-Z0-9_]{2,40}$/.test(p.metric)) continue;
    count.set(p.metric, (count.get(p.metric) ?? 0) + 1);
  }
  return [...count.entries()].sort((a, b) => b[1] - a[1]).map(([k]) => k).slice(0, 8);
}

export type TargetStatus =
  | { key: string; status: "set"; value: number; date: string; unit: string | null }
  | { key: string; status: "missing" | "unreadable" | "rate_limited" };

const frDay = (iso: string) => iso.split("-").reverse().join("/");
const fmt = (v: number, unit: string | null) => `${v.toLocaleString("fr-FR", { maximumFractionDigits: 2 })}${unit ? ` ${unit}` : ""}`;

type SetTarget = Extract<TargetStatus, { status: "set" }>;
const pace100 = (v: number) => {
  const sec = Math.round(v);
  return `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, "0")} /100 m`;
};

// Nolio has returned CSS values such as 80 and 115 with the catalogue unit
// "min/100m". Their magnitude matches the existing TFCL CSS seconds range
// (nolioTerrainProfile: 50–300 s/100 m), not literal minutes. This is a
// display-only interpretation, not a confirmed API storage contract.
const possibleSeconds = (t: SetTarget) => t.key === "VITESSECRITIQUENATATION"
  && /^min\/100\s?m$/.test(t.unit ?? "") && Number.isFinite(t.value) && t.value >= 50 && t.value <= 300;
function betaTargetValue(t: SetTarget): string {
  if (possibleSeconds(t)) return `${pace100(t.value)} (lecture en secondes à confirmer ; brut Nolio : ${fmt(t.value, t.unit)})`;
  if (t.key === "VITESSECRITIQUENATATION" && /^s\/100\s?m$/.test(t.unit ?? "") && Number.isFinite(t.value) && t.value >= 50 && t.value <= 300) return pace100(t.value);
  return fmt(t.value, t.unit);
}

/** Lignes à montrer au coach : valeurs présentes, valeurs absentes et ce que cela change pour la montre. */
export function targetCheck(athleteName: string, targets: TargetStatus[], beta = false): { ok: boolean; lines: string[] } {
  const missing = targets.filter(t => t.status === "missing").map(t => targetLabel(t.key));
  const unknown = targets.filter(t => t.status === "unreadable" || t.status === "rate_limited").map(t => targetLabel(t.key));
  const set = targets.filter((t): t is Extract<TargetStatus, { status: "set" }> => t.status === "set");
  const lines: string[] = [];
  if (set.length) lines.push(`Dans Nolio : ${set.map(t => `${targetLabel(t.key)} ${beta ? betaTargetValue(t) : fmt(t.value, t.unit)} (${frDay(t.date)})`).join(" · ")}.`);
  if (missing.length) lines.push(`${athleteName || "L'athlète"} n'a pas de ${missing.join(", ")} dans Nolio : sa montre recevra les étapes des séances, sans cible chiffrée pour ${missing.length > 1 ? "ces valeurs" : "cette valeur"}. Inscrivez-${missing.length > 1 ? "les" : "la"} dans Nolio avant d'appliquer le plan.`);
  if (unknown.length) lines.push(`Valeur non vérifiée (Nolio n'a pas répondu) : ${unknown.join(", ")}.`);
  if (beta && set.some(possibleSeconds)) lines.push("La CSS est présente dans Nolio, mais son unité catalogue est incohérente avec la valeur. Ni la donnée, ni les cibles du plan ne sont modifiées.");
  return { ok: !missing.length && !unknown.length && !(beta && set.some(possibleSeconds)), lines };
}
