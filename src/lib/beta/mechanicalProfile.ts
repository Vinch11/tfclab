/**
 * Descriptive performance signature, independent of the historical glycolytic
 * estimator. Comparisons are transparent TFCL coaching landmarks, not population
 * norms, metabolic measurements or automatic limiter ranks.
 */
import type { NativeEntry, NativeSnapshot, PowerConflict } from "./nativeGIndex";

export type MechanicalRatio = {
  label: string; firstLabel: string; first: number; secondLabel: string; second: number;
  unit: "W" | "km/h"; pct: number; documented: boolean; detail: string;
  referencePct?: number;
};
export type MechanicalProfile = {
  direction: "explosive" | "endurance" | "mixed" | "partial" | "unknown";
  label: string; quality: "Documenté" | "Indicatif" | "Ancien bilan" | "Insuffisant";
  ratios: MechanicalRatio[]; coachLine: string; athleteLine: string; goalLine: string;
  relevance: "potential" | "no_signal" | "unknown"; relevanceLabel: string;
};
type Policy = { maxAgeDays: number; maxDateSpanDays: number };
type Sport = "bike" | "run";
const pct = (v:number) => (Math.round(v*10)/10).toLocaleString("fr-FR");
// Midpoints of the existing computeScoreG scales, NOT a new physiological norm:
// P30/FTP [1.30,2.20], P60/FTP [1.10,1.70], P5s/FTP [3,5].
const SHORT_REFERENCE = { p30s_w: 175, p60s_w: 140, pmax_5s: 400 } as const;
const days = (a:string,b:string) => (Date.parse(a)-Date.parse(b))/86400000;
const day = (v:unknown): v is string => typeof v==="string" && /^\d{4}-\d{2}-\d{2}$/.test(v) && Number.isFinite(Date.parse(v));
const positive = (v:unknown): v is number => typeof v==="number"&&Number.isFinite(v)&&v>0;
const badReason = /contradictoire|différente? (?:de|du|des)|divergente?|non admissible|incompatible|non concordante|incohérente?/i;
export function buildMechanicalProfile(s:NativeSnapshot,sport:Sport,entries:NativeEntry[],conflicts:PowerConflict[],goal:string|null,today:string,policy:Policy):MechanicalProfile {
  const ratioRows:MechanicalRatio[]=[];
  const selected=new Set<NativeEntry>();
  const ratioEvidence=new Map<MechanicalRatio,NativeEntry[]>();
  let directionRows:MechanicalRatio[]=[];
  const entry=(field:keyof NativeSnapshot)=>{
    const e=entries.find(x=>x.field===field);
    // The legacy CAP reader reports an ambiguous "missing evidence OR divergent archive"
    // reason even when there is no archive at all. That is not a confirmed conflict.
    // Retain the same-bilan raw arithmetic as indicative; never fill from the archive.
    const reason=e?.reason?.replace("manquants ou archive divergente","manquants ou archive à vérifier");
    return e?.verdict==="utilisee"&&(!reason||!badReason.test(reason))&&positive(s[field])?e:undefined;
  };
  const doc=(e:NativeEntry)=>e.provenance.startsWith("Provenance déclarée :")&&!e.reason&&day(e.date);
  const datedTogether=(es:NativeEntry[])=>{
    const d=es.map(e=>e.date).filter(day).sort();
    return d.every(x=>x<=today)&&(!d.length||days(d[d.length-1],d[0])<=policy.maxDateSpanDays);
  };
  const add=(a:keyof NativeSnapshot,b:keyof NativeSnapshot,label:string,firstLabel:string,secondLabel:string,first:number,second:number,unit:MechanicalRatio["unit"],ref?:number,requireHigher=true)=>{
    const x=entry(a),y=entry(b);
    if(!x||!y||!positive(first)||!positive(second)||!datedTogether([x,y])||(requireHigher&&first<=second))return;
    if(conflicts.some(c=>c.fields.includes(a)&&c.fields.includes(b)))return;
    const documented=doc(x)&&doc(y);
    selected.add(x);selected.add(y);
    const historical=[x,y].some(e=>day(e.date)&&days(today,e.date)>policy.maxAgeDays);
    const row:MechanicalRatio={label,firstLabel,secondLabel,first,second,unit,pct:100*first/second,documented,
      ...(ref!==undefined?{referencePct:ref}:{}),
      detail:(documented?`Entrées documentées : ${x.date}, ${y.date}.`:"Valeurs du même bilan ; date réelle et/ou provenance à confirmer.")+(historical?" Observation ancienne.":"")};
    ratioRows.push(row);ratioEvidence.set(row,[x,y]);
  };
  let direction:MechanicalProfile["direction"]="unknown", label="Profil non déterminé", explanation="", goalLine="";
  if(sport==="bike"){
    const ftp=Number(s.ftp);
    add("p30s_w","ftp","Puissance 30 s / FTP","30 s","FTP",Number(s.p30s_w),ftp,"W",SHORT_REFERENCE.p30s_w);
    add("p60s_w","ftp","Puissance 60 s / FTP","60 s","FTP",Number(s.p60s_w),ftp,"W",SHORT_REFERENCE.p60s_w);
    add("pmax_5s","ftp","Puissance 5 s / FTP","5 s","FTP",Number(s.pmax_5s),ftp,"W");
    add("map5min_w","ftp","Puissance 5 min / FTP","5 min","FTP",Number(s.map5min_w),ftp,"W");
    const a=ratioRows.find(r=>r.firstLabel==="30 s"),b=ratioRows.find(r=>r.firstLabel==="60 s"),peak=ratioRows.find(r=>r.firstLabel==="5 s");
    // Even when the threshold is missing or not usable, a coherent pair of
    // short recorded efforts remains a mechanical observation of the same
    // dossier. Do not rank it, use a threshold, or infer FTP from it.
    const unavailableFtp=!entry("ftp");
    if(unavailableFtp){
      add("p30s_w","p60s_w","Puissance 30 s / 60 s","30 s","60 s",Number(s.p30s_w),Number(s.p60s_w),"W");
      add("pmax_5s","p30s_w","Puissance 5 s / 30 s","5 s","30 s",Number(s.pmax_5s),Number(s.p30s_w),"W");
    }
    const shortOnly=unavailableFtp?ratioRows.filter(r=>r.secondLabel!=="FTP"):[];
    const shortFields=["ftp","p30s_w","p60s_w","pmax_5s","map5min_w"];
    const curveConflict=conflicts.some(c=>c.fields.every(f=>shortFields.includes(f)));
    // Only the ratios that actually determine the direction must be contemporary.
    // A separate older 5 min or 5 s observation may still be useful as an individual ratio.
    directionRows=a&&b?[a,b]:a&&peak?[a,peak]:a||b?[(a??b)!]:shortOnly;
    const compatible=datedTogether(directionRows.flatMap(r=>ratioEvidence.get(r)??[]))&&!curveConflict;
    let complementaryShortReading = "";
    if(a&&b&&compatible){
      const x=a.pct-SHORT_REFERENCE.p30s_w,y=b.pct-SHORT_REFERENCE.p60s_w;
      if(x>0&&y>0){direction="explosive";label="Tendance explosive";}
      else if(x<0&&y<0){direction="endurance";label="Tendance endurante";}
      else {
        direction="mixed";label="Profil intermédiaire / contrasté";
        // When 30 and 60 s disagree, the existing independent 5/30 s
        // mechanical view can clarify which component drives that contrast.
        // Never reweight the primary 30/60 reading, add a vote or use
        // a known historical peak to qualify a current pair.
        const primaryEntries = [a,b].flatMap(r=>ratioEvidence.get(r)??[]);
        const isOld = (e:NativeEntry) => day(e.date) && days(today,e.date)>policy.maxAgeDays;
        const peakEntries = peak ? ratioEvidence.get(peak)??[] : [];
        const peakCompatible = peak && datedTogether([...primaryEntries,...peakEntries]) &&
          (!peakEntries.some(isOld) || primaryEntries.some(isOld));
        if(peakCompatible && peak){
          const z=peak.pct-SHORT_REFERENCE.pmax_5s;
          const orientation=x<0&&z<0?"endurante":x>0&&z>0?"explosive":null;
          if(orientation){
            peak.referencePct=SHORT_REFERENCE.pmax_5s;
            directionRows=[a,b,peak];
            label=`Contraste 30/60 s · tendance ${orientation} sur 5/30 s`;
            complementaryShortReading=` En complément, 5 s : ${pct(peak.pct)} % de FTP (repère interne 400 %). Les efforts 5/30 s indiquent ensemble une tendance ${orientation}, mais 60 s reste discordant. C'est une lecture mécanique complémentaire, pas une classe globale ni un vote supplémentaire.`;
          }
        }
      }
    }else if(a&&peak&&compatible){
      // A 5 s effort describes a distinct neuromuscular component; use it
      // only as a transparent fallback mechanical orientation, not as 60 s.
      peak.referencePct=SHORT_REFERENCE.pmax_5s;
      const x=a.pct-SHORT_REFERENCE.p30s_w,y=peak.pct-SHORT_REFERENCE.pmax_5s;
      direction=x>0&&y>0?"explosive":x<0&&y<0?"endurance":"mixed";
      label=direction==="explosive"?"Tendance explosive · 5/30 s":direction==="endurance"?"Tendance endurante · 5/30 s":"Profil contrasté · 5/30 s";
    }else if((a||b)&&compatible){
      direction="partial";const short=(a??b)!;label=short.pct>short.referencePct!?"Réserve courte élevée · signal partiel":short.pct<short.referencePct!?"Réserve courte réduite · signal partiel":"Réserve courte intermédiaire · signal partiel";
    }else if(shortOnly.length&&compatible){
      direction="partial";label="Efforts courts disponibles · FTP à confirmer";
    }
    explanation=curveConflict?"Courbe de puissance incohérente : pas de dominante attribuée."
      :!compatible?"Les dates enregistrées sont trop éloignées pour attribuer une dominante."
      :a&&b?`30 s : ${pct(a.pct)} % de FTP (repère interne 175 %), 60 s : ${pct(b.pct)} % (140 %). Les deux rapports situent la réserve courte relativement à la FTP ; ils ne prouvent ni glycolyse ni résistance à la fatigue.`
      :a&&peak?`30 s : ${pct(a.pct)} % de FTP (repère interne 175 %), 5 s : ${pct(peak.pct)} % (400 %). Orientation mécanique partielle, la composante neuromusculaire 5 s ne remplace pas un effort 60 s ; aucune obligation de nouveau test.`
      :a||b?`Un seul rapport court disponible : ${pct((a??b)!.pct)} % de FTP. La puissance très courte et celle de 5 min restent visibles séparément ; aucune obligation de nouveau test.`:"Pas de couple puissance courte / FTP admissible.";
    if(complementaryShortReading)explanation+=complementaryShortReading;
    // Make the available evidence actionable even if the historical G-Index
    // does not compute. Never recast an isolated ratio as a class.
    if(shortOnly.length)explanation=(curveConflict||!compatible?explanation+" ":"")+shortOnly.map(r=>`${r.label} : ${pct(r.pct)} %`).join(" ; ")+". Comparaisons descriptives entre les efforts courts enregistrés ; sans FTP admissible, la réserve relativement au seuil et la dominante restent inconnues.";
    if(goal==="703"||goal==="IM"){
      goalLine=direction==="explosive"?"Longue distance : réserve courte élevée relativement au seuil. Vérifier si la puissance soutenue, le maintien sous fatigue et la capacité à courir après le vélo limitent plutôt la performance ; la réserve courte n'est pas en soi un défaut."
        :direction==="endurance"?"Longue distance : réserve courte relativement réduite, cohérente avec une orientation endurante ; vérifier séparément le niveau de FTP et sa tenue sous fatigue, sans déclarer la préparation suffisante."
        :"Longue distance : confronter les rapports aux capacités soutenues et à la durabilité ; aucune adéquation chiffrée établie.";
    }else if(goal==="Sprint"||goal==="Olympic"){
      goalLine=direction==="endurance"?"Distance courte : examiner si la capacité à accélérer et répéter les efforts courts est limitante dans le contexte réel de la course, sans supposer un déficit."
        :direction==="explosive"?"Distance courte : la réserve courte peut être un atout ; vérifier le niveau soutenu et la capacité à répéter les efforts."
        :"Distance courte : apprécier conjointement les capacités courtes et soutenues.";
    }
  }else{
    const sprint=Number(s.sprint_15s_distance)*3.6/15,vma=Number(s.vma),threshold=3600/Number(s.pace_threshold_sec_per_km);
    add("sprint_15s_distance","vma","Vitesse moyenne 15 s / VMA","Moyenne 15 s","VMA",sprint,vma,"km/h");
    if(threshold<=vma)add("pace_threshold_sec_per_km","vma","Vitesse soutenue / VMA","Vitesse soutenue","VMA",threshold,vma,"km/h",undefined,false);
    const short=ratioRows.find(r=>r.firstLabel==="Moyenne 15 s"), sustained=ratioRows.find(r=>r.firstLabel==="Vitesse soutenue");
    // The existing TFCL run Sprint Ratio is V15/V12, not V15/VMA.
    // Only confirmed maximal 6 & 20 min Track Day averages can bracket a
    // hypothetical maximal 12 min average under comparable conditions.
    const v6=entry("vma"),v20=entry("pace_threshold_sec_per_km");
    if(short&&sustained&&v6?.calculationSource?.kind==="track_6min"&&v20?.calculationSource?.kind==="track_20min"&&short.documented&&sustained.documented&&datedTogether([...selected])){
      directionRows=[short,sustained];
      const lo=sprint/vma, hi=sprint/threshold;
      if(lo>1.75){direction="explosive";label="Tendance explosive";}
      else if(hi<1.55){direction="endurance";label="Tendance endurante";}
      else if(lo>=1.55&&hi<=1.75){direction="mixed";label="Tendance intermédiaire";}
      else {direction="partial";label="Réserve courte · profil à préciser";}
      explanation=`V15/V12 serait entre ${pct(lo*100)} et ${pct(hi*100)} % si les efforts maximaux de 6, 12 et 20 min étaient comparables. Encadrement hypothétique par les vitesses 6 et 20 min, pas de 12 min mesuré ; repères internes TFCL 155–175 %.`;
    }else if(short){
      direction="partial";label=`Réserve courte relative · +${pct(short.pct-100)} % / VMA`;directionRows=[short,...(sustained?[sustained]:[])];
      explanation=`La vitesse moyenne 15 s est ${pct(short.pct)} % de la VMA${sustained?` ; la vitesse soutenue représente ${pct(sustained.pct)} % de la VMA`:""}. La grille TFCL V15/V12 ne peut pas être transférée à V15/VMA : pas de classe calibrée.`;
    }else explanation="Vitesse moyenne 15 s et VMA comparables non disponibles.";
    if(["703","IM","Semi","Marathon"].includes(goal??""))goalLine="Objectif long : examiner la vitesse soutenue et sa tenue sous fatigue, puis la résistance musculaire et, en triathlon, la course après le vélo. Le rapport sprint/VMA ne démontre pas à lui seul un limiteur.";
    else if(["Sprint","Olympic","5K","10km"].includes(goal??""))goalLine="Objectif court : examiner les vitesses courtes et soutenues ensemble, sans transposer les seuils du test 12 min.";
  }
  const basis=direction!=="unknown"&&directionRows.length?directionRows:ratioRows;
  const basisEntries=direction!=="unknown"&&directionRows.length?directionRows.flatMap(r=>ratioEvidence.get(r)??[]):[...selected];
  const dated=basisEntries.map(e=>e.date).filter(day);
  const old=dated.some(d=>days(today,d)>policy.maxAgeDays)||(basisEntries.some(e=>!doc(e))&&day(s.date)&&days(today,s.date)>policy.maxAgeDays);
  const quality:MechanicalProfile["quality"]=!ratioRows.length?"Insuffisant":old?"Ancien bilan":basis.every(r=>r.documented)&&!(sport==="bike"&&label.includes("5/30 s"))?"Documenté":"Indicatif";
  if(direction==="unknown"&&ratioRows.length)label="Rapports disponibles · dominante non établie";
  // Contextual coaching flag, not an automatic limiter or a Goal Fit score.
  // Duration alone never establishes that an athlete's absolute capabilities are sufficient.
  const long=sport==="bike"?["703","IM"].includes(goal??""):["703","IM","Semi","Marathon"].includes(goal??"");
  const short=sport==="bike"?["Sprint","Olympic"].includes(goal??""):["Sprint","Olympic","5K","10km"].includes(goal??"");
  const relevance:MechanicalProfile["relevance"]=old||!long&&!short||!["explosive","endurance"].includes(direction)?"unknown"
    :(long&&direction==="explosive"||short&&direction==="endurance")?"potential":"no_signal";
  const relevanceLabel=relevance==="potential"?"Piste limitante potentielle · à confirmer":relevance==="no_signal"?"Pas de signal défavorable sur cette signature":"Adéquation non établie";
  if(direction==="unknown")goalLine="Aucune hypothèse de limiteur à partir de cette signature ; vérifier les données déjà disponibles.";
  else if(old)goalLine="Lecture historique uniquement. "+goalLine+" Ne pas l'utiliser comme profil actuel sans confirmation.";
  else if(sport==="bike"&&direction==="partial"&&basis.every(r=>r.secondLabel!=="FTP"))goalLine="Les efforts courts restent utilisables comme observations. Relire d’abord la référence FTP déjà enregistrée ; aucune obligation de refaire les sprints et aucune adéquation au seuil déduite.";
  else if(!goalLine)goalLine="Objectif non reconnu ou absent : aucune adéquation supposée.";
  const athleteGoal=old?"Ton coach garde cette lecture historique et vérifiera ton niveau actuel.":relevance==="potential"?"Ton coach vérifiera si la relation entre tes efforts courts et soutenus est adaptée à ton objectif.":relevance==="no_signal"?"Ta signature relative ne présente pas de signal défavorable évident pour cette distance ; ton coach doit encore apprécier tes capacités et leur tenue.":"Ton coach croisera ces observations avec tes capacités soutenues et ton objectif.";
  const ratios=ratioRows.map(r=>`${r.label} ${pct(r.pct)} %`).join(" ; ");
  const limit=quality==="Indicatif"?" Lecture indicative : couverture et/ou provenance à confirmer.":quality==="Ancien bilan"?" Lecture historique, pas le niveau actuel.":"";
  return {direction,label,quality,ratios:ratioRows,
    relevance,relevanceLabel,
    coachLine:`${label} · ${quality}. ${explanation}${limit} ${relevanceLabel}. ${goalLine} Repères de coaching internes non calibrés ; aucun rang automatique ni estimation de VLamax.`,
    athleteLine:`${label} · ${quality}.${ratios?" "+ratios+".":""}${limit} ${athleteGoal} Ce profil décrit tes capacités relatives, pas un taux de lactate.`,
    goalLine};
}
