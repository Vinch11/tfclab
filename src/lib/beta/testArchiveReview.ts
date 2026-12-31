/** Legacy test inventory for the coach only. The test row date may be a database
 * insertion timestamp, not an effort date (addTest historically supplied no date).
 * No values, test linkage, scoring, or qualification of current observations. */
import type { CrossReading } from "./crossReading";
import type { DossierContext,DossierSnapshot,DossierSport } from "./fromDossier";
import { readTestInventory } from "@/lib/diagnostic/testInventory";
import { MANUAL_TTE_CAPTURE,validTestDate,testRegistrationDay } from "@/lib/testMeasurementReview";

export type ArchiveTestRecord={id:string;athlete_id:string;date:string;type:string;sport?:string|null;raw:unknown};
const object=(v:unknown):Record<string,unknown>=>v&&typeof v==="object"&&!Array.isArray(v)?v as Record<string,unknown>:{};
const positive=(v:unknown):v is number=>typeof v==="number"&&Number.isFinite(v)&&v>0;
const fr=(d:string)=>d.split("-").reverse().join("/");

export const registrationDay=testRegistrationDay;
type Family="run-sprint"|"run-tte"|"bike-tte";
function family(t:ArchiveTestRecord):Family|null {
  const raw=object(t.raw);
  // Known legacy captures only; labels and origin strings alone are insufficient.
  if(t.sport==="run"&&t.type==="VLAMAX"&&raw.source==="CAP_TESTING_WEEK"&&raw.category==="CAP_TEST"&&raw.dayKey==="D1"&&positive(raw.bestDistance)
    &&Array.isArray(raw.sprint_attempts)&&raw.sprint_attempts.length>0&&raw.sprint_attempts.every(positive)&&Math.max(...raw.sprint_attempts)===raw.bestDistance)
    return "run-sprint";
  if(t.type!=="TTE"||![raw.tteObserved,raw.tte_minutes].some(positive))return null;
  if(t.sport==="run"&&raw.source==="CAP_TESTING_WEEK"&&raw.category==="CAP_TEST"&&["D5","D6"].includes(String(raw.dayKey)))return "run-tte";
  if(t.sport==="bike"&&raw.source==="TFCL_TESTING_WEEK"&&raw.category==="TFCL_REFERENCE_WEEK"&&["D5","D7"].includes(String(raw.dayKey)))return "bike-tte";
  return null;
}
const names:Record<Family,string>={"run-sprint":"Sprint 15 s CAP","run-tte":"Durée au seuil CAP","bike-tte":"Durée au seuil vélo"};

export function testArchiveReviewLines(snapshot:DossierSnapshot|null,ctx:DossierContext,readings:readonly {sport:DossierSport;reading:CrossReading}[]):string[]{
  if(!snapshot?.id||!validTestDate(snapshot.date)||!ctx.athleteId||!ctx.archiveTests?.length)return [];
  const referenceDate=snapshot.date,today=validTestDate(ctx.today)?ctx.today:new Date().toISOString().slice(0,10);
  if(referenceDate>today)return [];
  const needed=new Set<Family>();
  for(const {sport,reading} of readings){
    if(sport==="swim")continue;
    const tte=reading.rows.find(r=>r.key==="tte");
    if(!tte||tte.state!=="mesure"||tte.limitations.length)needed.add(sport==="bike"?"bike-tte":"run-tte");
    if(sport==="run"){
      const sprint=reading.rows.find(r=>r.key==="sprint");
      if(!sprint||sprint.state!=="mesure"||sprint.limitations.length)needed.add("run-sprint");
    }
  }
  const scoped=ctx.archiveTests.filter(t=>t.athlete_id===ctx.athleteId&&!!t.id);
  const counts=new Map<string,number>();
  for(const t of scoped)counts.set(t.id,(counts.get(t.id)??0)+1);
  const groups=new Map<Family,string[]>();
  for(const t of scoped){
    if(counts.get(t.id)!==1)continue;
    const date=registrationDay(t.date),f=family(t);
    if(!date||date>=referenceDate||!f||!needed.has(f))continue;
    const group=groups.get(f)??[];group.push(date);groups.set(f,group);
  }
  const lines:string[]=[];
  for(const f of ["run-sprint","bike-tte","run-tte"] as const){
    const group=groups.get(f);
    if(!group?.length)continue;
    const dates=[...new Set(group)].sort((a,b)=>b.localeCompare(a));
    const label=dates.slice(0,3).map(fr).join(", ")+(dates.length>3?"…":"");
    lines.push(`Archives de tests TFCL · ${names[f]} : ${group.length} fiche${group.length>1?"s":""} historique${group.length>1?"s":""}, date${dates.length>1?"s":""} d’enregistrement UTC ${label}. Date réelle de l’effort, protocole et lien au bilan non établis : consulter les fiches séparément. Ni valeur transférée, ni comparaison actuelle, ni nouveau test exigé.`);
  }
  // Versioned new manual TTE capture may exist separately from the active
  // bilan. Same inventory reader as TestsPage; only aggregate counts travel
  // to the coach review, never a transferred duration or inferred calibration.
  const manual=scoped.filter(t=>counts.get(t.id)===1&&t.type==="TTE"&&object(t.raw).captureProtocol===MANUAL_TTE_CAPTURE
    &&readings.some(r=>r.sport===t.sport)).map(t=>({...t,name:"Fiche TTE manuelle"}));
  if(manual.length){
    const linkScope=snapshot.athlete_id===ctx.athleteId?{...snapshot,id:snapshot.id,athlete_id:snapshot.athlete_id}:null;
    const inventory=readTestInventory(manual,{athleteId:ctx.athleteId,today,sportFilter:"all",snapshot:linkScope});
    for(const sport of ["bike","run"] as const){
      const rows=inventory.rows.filter(r=>r.sport===sport);
      if(!rows.length)continue;
      const linked=rows.filter(r=>r.linked).length,structured=rows.filter(r=>r.state==="structured").length;
      lines.push(`Fiches TTE manuelles · ${sport==="bike"?"Vélo":"CAP"} : ${rows.length} fiche(s), ${structured} structurée(s) déclarée(s), ${linked} liée(s) exactement au bilan affiché, ${rows.length-linked} non rattachée(s). Inventaire consultable dans Tests réalisés ; aucune durée transférée, aucun verdict ni calibration déduite.`);
    }
  }
  return lines;
}
