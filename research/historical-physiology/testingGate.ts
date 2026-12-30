/** Research-only readiness policy. Not the production plan guard or a clinical clearance tool.
 * Admissibility is supplied by reviewed, metric-specific upstream evidence, never by raw records.
 * Protocol requirements and freshness windows are proposed TFCL coaching policy to validate.
 */
export type Discipline = 'run' | 'bike' | 'swim';
export type Assessment = 'sprint' | 'critical' | 'aerobic_reference' | 'submax_response' | 'durability' | 'css' | 'technique' | 'functional';
export type Requirement = `${Discipline}:${Assessment}`;
export type TestingProof = {
  athleteId: string;
  requirement: Requirement;
  date: string;
  source: 'field_test' | 'lab_test' | 'history_equivalent' | 'record' | 'model_only';
  review: 'accepted' | 'pending' | 'rejected' | 'conflict';
  // Must come from the metric-specific QC reader. Never infer from coach selection alone.
  protocolAdmissible: boolean;
  evidenceId: string;
};
export type GateInput = {
  athleteId: string;
  asOf: string;
  disciplines: Discipline[];
  purpose: 'performance' | 'foundation';
  longDistance: boolean;
  contextReviewed: boolean;
  // Only a coach-verified clearance to assess, not a medical assessment from an app.
  assessmentSafety: 'reviewed' | 'not_reviewed' | 'defer';
  history: 'available_complete' | 'empty' | 'partial' | 'unavailable' | 'not_linked';
  proofs: TestingProof[];
};
const AIR = ['sprint','critical','aerobic_reference','submax_response'] as const;
const DAY=86400000;
function validDate(date:string):boolean {
  const ms=Date.parse(date);
  return /^\d{4}-\d{2}-\d{2}$/.test(date)&&Number.isFinite(ms)&&new Date(ms).toISOString().slice(0,10)===date;
}
function requirements(input:GateInput):Requirement[]{
  const out:Requirement[]=[];
  for(const sport of [...new Set(input.disciplines)]){
    if(input.purpose==='foundation') out.push(`${sport}:functional`);
    else if(sport==='swim') out.push('swim:css','swim:technique');
    else {
      out.push(...AIR.map(a=>`${sport}:${a}` as Requirement));
      if(input.longDistance) out.push(`${sport}:durability`);
    }
  }
  return out;
}
/** Gate for a new plan/reassessment only; never invalidates an existing plan automatically. */
export function evaluateTestingGate(input:GateInput) {
  const required=requirements(input);
  const missing:Requirement[]=[];
  const conflicts:Requirement[]=[];
  const accepted:Record<string,string>={};
  if(!input.athleteId || !validDate(input.asOf) || !required.length ||
    !input.disciplines.every(s=>['run','bike','swim'].includes(s)) ||
    !['performance','foundation'].includes(input.purpose) ||
    !input.contextReviewed || input.assessmentSafety!=='reviewed') {
    return {state:'review_required' as const,performancePlanEligible:false,foundationPlanEligible:false,required,missing:required,conflicts,accepted};
  }
  for(const req of required){
    const rows=input.proofs.filter(p=>{
      if(p.athleteId!==input.athleteId||p.requirement!==req||!validDate(p.date)||p.date>input.asOf||!p.evidenceId.trim())return false;
      if(p.source==='history_equivalent'&&input.history!=='available_complete')return false;
      if(!['field_test','lab_test','history_equivalent'].includes(p.source))return false;
      // Critical and all historical equivalences use the existing 42-day vigilance rule;
      // other completed assessments 90 days (as in the TFCL checklist).
      const days=req.endsWith(':critical')||p.source==='history_equivalent'?42:90;
      return Date.parse(input.asOf)-Date.parse(p.date)<=days*DAY;
    });
    if(rows.some(p=>p.review==='conflict')){conflicts.push(req);missing.push(req);continue;}
    const valid=rows.filter(p=>p.review==='accepted'&&p.protocolAdmissible).sort((a,b)=>b.date.localeCompare(a.date)||a.evidenceId.localeCompare(b.evidenceId));
    if(!valid.length)missing.push(req);
    else accepted[req]=valid[0].evidenceId;
  }
  if(missing.length)return {state:'testing_required' as const,performancePlanEligible:false,foundationPlanEligible:false,required,missing,conflicts,accepted};
  return {state:input.purpose==='performance'?'performance_ready' as const:'foundation_ready' as const,
    performancePlanEligible:input.purpose==='performance',foundationPlanEligible:input.purpose==='foundation',required,missing,conflicts,accepted};
}
