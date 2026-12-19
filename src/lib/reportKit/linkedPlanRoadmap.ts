import type { ReportRoadmap } from '../athleteProfileReport/types';
import type { TemplateContent } from '../nolioPlan/templateToPlan';
import { dateLabel } from './editions';
import { esc } from './index';
import { racePriority } from '../races/racePriority';

type Race = {id?: string; race_type:string; race_date:string; race_name?:string|null};
export type ReportRaceMilestone = {date:string; name:string; priority:'A'|'B'|'C'|null};
export function raceMilestones(races: Race[], refs: unknown, goal: string|null|undefined): ReportRaceMilestone[] {
  return [...races].sort((a,b)=>a.race_date.localeCompare(b.race_date)).map(r=>({date:r.race_date,name:r.race_name || r.race_type,priority:racePriority(r,refs,goal).priority}));
}
export function milestoneHTML(milestones: ReportRaceMilestone[]|undefined) {
  return milestones?.length ? '<div class="keep-together"><h3>Les rendez-vous de la saison</h3><ul>'+milestones.map(r=>'<li><b>'+esc(dateLabel(r.date))+'</b> · '+esc(r.name)+(r.priority?' · '+(r.priority==='A'?'Objectif principal':r.priority==='B'?'Course de préparation':'Course d’entraînement'):'')+'</li>').join('')+'</ul></div>':'';
}
const at=(start:string,w:number,d:number)=>{
  const t=Date.parse(start+'T00:00:00Z')+((w-1)*7+d-1)*86400000;
  return Number.isFinite(t)?new Date(t).toISOString().slice(0,10):undefined;
};
/** Cycle dates are read literally; only the coach sees raw plan descriptions. */
export function linkedPlanRoadmap(t: Pick<TemplateContent,'name'|'nbWeeks'|'cycles'>, startDate: string|null): ReportRoadmap|null {
  if(!t.cycles?.length)return null;
  return {title:t.name,totalWeeks:t.nbWeeks,source:'nolio',limiterSummary:'',personalized:true,startDate:startDate??undefined,
    phases:[...t.cycles].sort((a,b)=>a.week-b.week||a.day-b.day).map((c,i)=>({
      id:i+1,name:c.name,subtitle:'',startWeek:c.week,endWeek:c.endWeek,color:'',focus:c.description,levers:[],targets:[],
      fromDate:startDate?at(startDate,c.week,c.day):undefined,
      toDate:startDate?at(startDate,c.endWeek,c.endDay):undefined,
    }))};
}
