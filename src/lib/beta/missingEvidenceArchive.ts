/** Inventory of absent required native fields in other already loaded bilans.
 * No numerical values, calculations, merging, automatic reference changes or inferred tests.
 * The current dossier remains the only evidence for all current assessments.
 */
import type { CrossReading } from "./crossReading";
import type { DossierContext,DossierSnapshot,DossierSport } from "./fromDossier";
import { validTestDate } from "@/lib/testMeasurementReview";

const REQUIRED = {
  bike: {ftp:"FTP",p30s_w:"Puissance 30 s",map5min_w:"Puissance 5 min"},
  run: {sprint_15s_distance:"Sprint 15 s",vma:"VMA",pace_threshold_sec_per_km:"Allure soutenue (seuil)"},
} as const;
type RequiredField = keyof typeof REQUIRED.bike | keyof typeof REQUIRED.run;
const positive = (v:unknown):v is number => typeof v==="number"&&Number.isFinite(v)&&v>0;
const frDate = (d:string) => d.split("-").reverse().join("/");

export type MissingEvidenceCandidate={sport:"bike"|"run";date:string;labels:string[]};
/** Exact recorded-field presence, never the numerical value or an inferred test date. */
export function missingEvidenceArchiveCandidates(snapshot:DossierSnapshot|null,ctx:DossierContext,readings:readonly {sport:DossierSport;reading:CrossReading}[]):MissingEvidenceCandidate[] {
  if(!snapshot?.id||!validTestDate(snapshot.date)||!ctx.athleteId||!ctx.comparisonSnapshots?.length)return [];
  const referenceDate=snapshot.date;
  const today=validTestDate(ctx.today)?ctx.today:new Date().toISOString().slice(0,10);
  if(referenceDate>today)return [];
  // Do not collapse data from duplicate ids, current-day or later records.
  const scoped=ctx.comparisonSnapshots.filter(s=>s.athlete_id===ctx.athleteId&&!!s.id&&s.id!==snapshot.id);
  const counts=new Map<string,number>();
  for(const s of scoped)counts.set(s.id,(counts.get(s.id)??0)+1);
  const archives=scoped.filter(s=>counts.get(s.id)===1&&validTestDate(s.date)&&s.date<referenceDate)
    .sort((a,b)=>b.date!.localeCompare(a.date!)||a.id.localeCompare(b.id));
  const result:MissingEvidenceCandidate[]=[];
  for(const {sport,reading} of readings){
    if(sport==="swim")continue;
    const required=REQUIRED[sport] as Partial<Record<RequiredField,string>>;
    const missing=(Object.keys(required) as RequiredField[]).filter(f=>reading.gIndex.native.entries.some(e=>e.field===f&&e.verdict==="absente"));
    if(!missing.length)continue;
    // Keep at most one latest recorded date per field, including separate records on the same day.
    // Group by record, never imply that fields from different bilans form one set of test results.
    const groups=new Map<string,{date:string;labels:string[]}>();
    for(const field of missing){
      const found=archives.find(s=>positive(s[field]));
      if(!found)continue;
      const group=groups.get(found.id)??{date:found.date!,labels:[]};
      group.labels.push(required[field]!);
      groups.set(found.id,group);
    }
    const matches=[...groups.values()].sort((a,b)=>b.date.localeCompare(a.date));
    result.push(...matches.map(m=>({sport,date:m.date,labels:m.labels})));
  }
  return result;
}

export function missingEvidenceArchiveLines(snapshot:DossierSnapshot|null,ctx:DossierContext,readings:readonly {sport:DossierSport;reading:CrossReading}[]):string[] {
  return formatMissingEvidenceArchiveLines(missingEvidenceArchiveCandidates(snapshot,ctx,readings));
}
export function formatMissingEvidenceArchiveLines(candidates:readonly MissingEvidenceCandidate[]):string[]{
  return (["bike","run"] as const).flatMap(sport=>{
    const groups=candidates.filter(m=>m.sport===sport);
    if(!groups.length)return [];
    const text=groups.map(m=>`bilan du ${frDate(m.date)} (${m.labels.join(", ")})`).join(" ; ");
    return [`${sport==="bike"?"Vélo":"Course à pied"} · Champs requis absents du bilan de référence, mais enregistrés ailleurs : ${text}. Relire les bilans séparément et vérifier la provenance et la date réelle des tests. Aucune valeur ancienne n’est transférée au bilan actuel ; aucune comparaison ou priorité n'en est déduite.`];
  });
}
