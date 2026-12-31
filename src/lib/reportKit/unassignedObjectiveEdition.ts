import type { DbSnapshot } from "@/hooks/useCloudData";
import { NO_OBJECTIVE_LABEL, NO_OBJECTIVE_EXPLANATION } from "@/lib/declaredObjective";
import { unassignedObjectiveFacts } from "@/lib/unassignedObjectiveProfile";
import { betaReportSectionsHTML, type BetaProjection } from "@/lib/beta/betaProjection";
import { editionCover, editionNav, dateLabel } from "./editions";
import { esc, reportDocument } from "./index";
import editionCSS from "./editions.css?raw";

export function buildUnassignedObjectiveEdition(data: {
  name: string; snapshot: DbSnapshot | null; audience: "coach" | "athlete"; logo?: string;
  betaProjection?: BetaProjection | null;
}): string {
  const coach = data.audience === "coach";
  const label = coach ? "Rapport coach" : "Rapport athlète";
  const betaSections = data.betaProjection ? betaReportSectionsHTML(data.betaProjection, data.audience) : null;
  const facts = unassignedObjectiveFacts(data.snapshot);
  const cover = editionCover({
    label, name: data.name, title: "Profil de référence", intro: coach
      ? "Lecture descriptive des capacités disponibles, sans classement propre à une course."
      : "Voici les repères enregistrés lors de ton bilan. Nous pourrons les mettre en perspective lorsque ton objectif sera choisi.",
    meta: [["Objectif", NO_OBJECTIVE_LABEL], ["Bilan de référence", data.snapshot ? dateLabel(data.snapshot.date) : "Non disponible"]],
    logo: data.logo,
  });
  const nav: [string, string][] = [["profil", "Repères du bilan"]];
  if (betaSections) nav.push([coach ? "beta-decision" : "beta-profil", "Lecture bêta"]);
  return reportDocument({
    title: label + " · " + data.name, extraCSS: editionCSS,
    body: `<main class="edition">${cover}${editionNav(nav)}
      <section id="profil" class="edition-section"><p class="eyebrow">Bilan de référence</p><h2>${esc(NO_OBJECTIVE_LABEL)}</h2>
      <p>${esc(NO_OBJECTIVE_EXPLANATION)}</p><p>Valeurs enregistrées dans le bilan, sans présumer de leur protocole ni de leur provenance.</p>
      ${facts.length ? `<table><thead><tr><th>Repère</th><th>Valeur enregistrée</th></tr></thead><tbody>${facts.map(f => `<tr><td>${esc(f.label)}</td><td>${esc(f.display)}</td></tr>`).join("")}</tbody></table>` : "<p>Aucune valeur disponible dans le bilan.</p>"}</section>
      ${betaSections ? betaSections.decision + betaSections.evidence + betaSections.review : ""}
      <footer>Two For Coaching Lab · ${esc(data.name)}</footer></main>`,
  });
}
