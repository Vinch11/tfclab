import { describe, expect, it } from 'vitest';
import { buildExpressEdition } from './expressEdition';

describe('rapports Express', () => {
  const profile = { name: 'Camille', goal: 'Marathon', ambition: 'Finisher', date: '2026-11-17',
    logo: '', sport: 'run' as const, snapshot: { fc_max: 185, weight_kg: null }, calendar: [],
    evidence: '<section id="staff-evidence">Note réservée au coach</section>' };
  it('raconte le point de départ et le contrôle sans inventer de limiteur ni de programme', () => {
    const html = buildExpressEdition({ ...profile, coach: false });
    expect(html).toContain('185 bpm');
    expect(html).toContain('data-athlete-quick-overview="true"');
    expect(html).toContain('Vers quoi tu te diriges');
    expect(html).toContain('Un effort de référence dans ta discipline');
    expect(html).toContain('À renseigner');
    expect(html).toContain('Aucune séance à venir');
    expect(html).toContain('Au prochain bilan');
    expect(html).not.toMatch(/Note réservée au coach|Bloc ciblé par le moteur/);
  });
  it('conserve les sources privées dans le rapport coach et signale un calendrier inaccessible', () => {
    const html = buildExpressEdition({ ...profile, coach: true, calendar: null });
    expect(html).toContain('Note réservée au coach');
    expect(html).toContain('n’a pas pu être lu');
    expect(html).not.toContain('Aucune séance à venir');
  });
});

it("insère les lectures Express bêta près des repères et du suivi, sans les substituer",async()=>{
 const {buildBetaProjection}=await import("../beta/betaProjection");
 const snapshot={date:"2026-12-20",source:"finisher-express",fc_max:185,weight_kg:70};
 const projection=buildBetaProjection(snapshot,{goal:"Marathon",ambition:"finisher",today:"2026-12-30"});
 for(const coach of [true,false]){
  const input={name:"Synthétique",goal:"Marathon",ambition:"Finisher",date:snapshot.date,logo:"",sport:"run" as const,snapshot,calendar:[],evidence:"<section id='staff-evidence'>Source fictive</section>",coach};
  const parse=(html:string)=>new DOMParser().parseFromString(html.slice(html.indexOf("<main"),html.lastIndexOf("</main>")+7),"text/html");
  const a=parse(buildExpressEdition(input)), b=parse(buildExpressEdition({...input,betaProjection:projection}));
  expect(b.querySelectorAll("[data-beta-native]")).toHaveLength(coach?3:2);
  const position=b.querySelector('[data-beta-native]')!.compareDocumentPosition(b.querySelector("#preparation")!);
  expect(position & (coach ? Node.DOCUMENT_POSITION_FOLLOWING : Node.DOCUMENT_POSITION_PRECEDING)).toBeTruthy();
  expect(b.querySelector("[data-beta-chapter]")).toBeNull();
  b.querySelectorAll("[data-beta-native],a[href^='#beta-'],[data-athlete-beta-context]").forEach(el=>el.remove());
  expect(b.querySelector("main")?.textContent?.replace(/\s+/g," ").trim()).toBe(a.querySelector("main")?.textContent?.replace(/\s+/g," ").trim());
 }
});
