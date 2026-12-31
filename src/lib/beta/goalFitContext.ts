/** Strict scope of existing coaching references, never the legacy fallback to 70.3 or Semi. */
import { isKnownPhysiologicalObjective, normalizeObjective, getTTETargetByAmbition } from "@/lib/physiologicalTargets";
import { getTargetCalibration } from "@/lib/targetCalibration";
import type { AmbitionLevel } from "@/types/ambitionLevel";

type DirectAmbition = Exclude<AmbitionLevel, "world_class">;
const ROAD = ["5K","10km","Semi","Marathon"] as const;
const TRI = ["Sprint","Olympic","703","IM"] as const;
export type GoalFitContext = {
  family:"road"|"triathlon"|null;
  key:string|null;
  ambition:DirectAmbition|null;
  reason:string|null;
  reasonKind:"context"|"method"|null;
  age:number|null;
  ageNote:string;
};

export function resolveGoalFitContext(ctx:{goal?:string|null;ambition?:string|null;age?:number|null}):GoalFitContext {
  const raw=ctx.goal?.trim()??"";
  const key=raw && raw.toLowerCase().replace(/[\s_.-]/g,"")!=="course" && isKnownPhysiologicalObjective(raw) ? normalizeObjective(raw):null;
  const family=key && (ROAD as readonly string[]).includes(key) ? "road":key && (TRI as readonly string[]).includes(key) ? "triathlon":null;
  const ambition=["finisher","age_group","competitor","elite"].includes(ctx.ambition??"") ? ctx.ambition as DirectAmbition:null;
  const age=getTargetCalibration(ctx.age).age;
  const invalidAge=ctx.age!=null && age==null;
  const reason=!raw?"Objectif non renseigné : aucune comparaison contextualisée."
    :!family?"Distance ou discipline sans repère direct retenu : aucun semi, triathlon ou parcours supposé."
    :ctx.ambition==="world_class"?"Ambition Élite : l'ancienne grille extrapole le palier Qualifiable ; pas de comparaison directe retenue."
    :!ambition?"Ambition absente ou non reconnue : aucun niveau supposé."
    :invalidAge?"Âge déclaré hors de la population adulte de la grille TFCL : comparaison suspendue.":null;
  const reasonKind=reason==null?null:!raw||raw.toLowerCase().replace(/[\s_.-]/g,"")==="course"||!!family&&ctx.ambition!=="world_class"&&!ambition?"context":"method";
  return {family,key,ambition,reason,reasonKind,age,ageNote: age==null?"Âge absent ou hors champ : aucune correction d'âge supposée.":"Correction d'âge TTE de la grille TFCL, hypothèse non calibrée ; aucun percentile garanti."};
}

export function existingTteReference(scope:GoalFitContext,sport:"bike"|"run"|"swim"):number|null {
  if(scope.reason || !scope.key || !scope.ambition) return null;
  if((scope.family==="triathlon"&&sport!=="bike") || (scope.family==="road"&&sport!=="run"))return null;
  const ref=getTTETargetByAmbition(scope.key,scope.ambition,scope.age);
  return Number.isFinite(ref)&&ref>0?ref:null;
}
