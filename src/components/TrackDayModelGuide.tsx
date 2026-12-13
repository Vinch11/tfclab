import { Check } from "lucide-react";
import { TRACK_J2_GUIDE, TRACK_PROFILES, type TrackProfile } from "@/lib/diagnostic/trackProtocol";

type Props = {
  suggested: TrackProfile | null;
  selected: TrackProfile;
  basis: "time" | "vma" | "default";
  invalidTime: boolean;
};

export function TrackDayModelGuide({ suggested, selected, basis, invalidTime }: Props) {
  const match = TRACK_J2_GUIDE.find(row => row.profile === suggested);
  const reason = basis === "time" ? "Pour ce chrono" : basis === "vma" ? "Avec la VMA du bilan" : "Sans chrono ni VMA";
  return (
    <div className="space-y-2">
      <div className="overflow-hidden rounded-xl border">
        <table className="w-full table-fixed text-left text-xs sm:text-sm">
          <caption className="sr-only">Choix du test complet de vitesse critique dans TESTING TFCL</caption>
          <thead className="bg-muted text-muted-foreground">
            <tr>
              <th scope="col" className="w-[43%] px-2.5 py-2 font-medium sm:px-4">Temps estimé sur <span className="whitespace-nowrap">3 000 m</span></th>
              <th scope="col" className="px-2.5 py-2 font-medium sm:px-4">Modèle Nolio</th>
            </tr>
          </thead>
          <tbody>
            {TRACK_J2_GUIDE.map(row => {
              const active = row.profile === suggested;
              return (
                <tr key={row.profile} aria-current={active ? "true" : undefined}
                  className={active ? "border-t bg-primary/10 font-semibold text-primary" : "border-t"}>
                  <th scope="row" className="px-2.5 py-2.5 [font-weight:inherit] tabular-nums sm:px-4">{row.range}</th>
                  <td className="px-2.5 py-2.5 sm:px-4">
                    <div className="flex items-center justify-between gap-1">
                      <span>{row.name}</span>
                      {active && <Check className="hidden size-4 shrink-0 min-[370px]:block" aria-hidden="true" />}
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <p className="text-sm" id="track-time-help" role="status" aria-atomic="true">
        {invalidTime ? "Indique les minutes et les secondes (12:30) ou le total en secondes (750)."
          : !match ? "Au-delà de 22’30, vérifie les durées avant de choisir une série."
          : <>{reason}, TFCLab propose <strong>{match.name}</strong>{match.name.endsWith(".") ? "" : "."}
            {selected !== suggested && <> La série choisie reste <strong>{TRACK_PROFILES[selected].label}</strong>.</>}</>}
      </p>
      <p className="text-xs text-muted-foreground">Dans Nolio, ouvre TESTING TFCL. J2 comprend trois efforts. CS Express sert au suivi.</p>
    </div>
  );
}
