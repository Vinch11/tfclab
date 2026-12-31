import { Link } from "react-router-dom";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { NO_OBJECTIVE_LABEL, NO_OBJECTIVE_EXPLANATION } from "@/lib/declaredObjective";
import { unassignedObjectiveFacts } from "@/lib/unassignedObjectiveProfile";
import type { DbSnapshot } from "@/hooks/useCloudData";

export function UnassignedObjectiveProfile({ snapshot, athleteId }: { snapshot: DbSnapshot | null; athleteId: string }) {
  const facts = unassignedObjectiveFacts(snapshot);
  return <Card data-testid="unassigned-objective-profile">
    <CardHeader>
      <CardTitle>{NO_OBJECTIVE_LABEL}</CardTitle>
      <p className="text-sm text-muted-foreground">{NO_OBJECTIVE_EXPLANATION}</p>
    </CardHeader>
    <CardContent className="space-y-4">
      <h3 className="font-semibold">Repères du bilan de référence{snapshot ? " · " + snapshot.date : ""}</h3>
      <p className="text-xs text-muted-foreground">Valeurs enregistrées, sans présumer de leur protocole ni de leur provenance. Aucun score d’adéquation.</p>
      {facts.length ? <dl className="grid grid-cols-2 sm:grid-cols-3 gap-3">
        {facts.map(f => <div key={f.key} className="rounded-xl border p-3 min-w-0">
          <dt className="text-xs text-muted-foreground">{f.label}</dt>
          <dd className="font-semibold tabular-nums">{f.display}</dd>
        </div>)}
      </dl> : <p className="text-sm text-muted-foreground">Aucun repère disponible dans le bilan.</p>}
      <Button asChild variant="outline"><Link to={"/athlete/" + athleteId}>Définir un objectif quand il sera connu</Link></Button>
    </CardContent>
  </Card>;
}
