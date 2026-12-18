import { assertEquals, assertRejects } from 'jsr:@std/assert@1';
import { readTerrainProfile, terrainMetricItem, terrainMetricValues, terrainSports } from './terrainProfile.ts';
const sports=[{id:'spt_road',name:'Vélo - Route',slug:'velo-route',sport_base:'bike'},{id:'spt_ht',name:'Vélo - Home Trainer',slug:'velo-home-trainer',sport_base:'bike'},{id:'spt_commute',name:'Vélo - Déplacement',slug:'velo-deplacement',sport_base:'bike'},{id:'spt_run',name:'Course à pied',slug:'course-a-pied',sport_base:'run'},{id:'spt_trail',name:'Trail',slug:'trail',sport_base:'run'},{id:'spt_pool',name:'Natation',slug:'natation',sport_base:'swim'},{id:'spt_ow',name:'Eau Libre',slug:'eau-libre',sport_base:'swim'}];
Deno.test('active sport variants kept independently; no open water, commute or trail anchors',()=>{
 assertEquals(terrainSports(sports,new Set(sports.map(s=>s.id))).map(s=>[s.id,s.sportBase]),[['spt_road','cycling'],['spt_ht','cycling'],['spt_run','running'],['spt_pool','swimming']]);
});
Deno.test('exact key and sleep unit; refused or out-of-period measurements excluded',()=>{
 const items=[{id:'mti_1',key:'SOMMEIL',unit:'/10'},{id:'mti_2',key:'SOMMEIL',unit:'hh:mm:ss'}];
 assertEquals(terrainMetricItem(items,'SOMMEIL')?.id,'mti_2');
 assertEquals(terrainMetricValues([{value:53,date_start:'2026-12-02',source:'garmin'},{value:54,date_start:'2026-12-03',restriction:'garmin'},{value:60,date_start:'2026-01-01'}],'2026-11-01','2026-12-18'),[{value:53,date:'2026-12-02',source:'garmin'}]);
});
Deno.test('incomplete reads fail closed and never yield a partial import',async()=>{
 await assertRejects(()=>readTerrainProfile(async()=>({status:200,data:{data:[],has_more:false}}), async()=>({items:[],complete:false}),'usr_demo','2026-10-01','2026-12-18'));
 await assertRejects(()=>readTerrainProfile(async()=>({status:429,data:null}),async path=>({items:path.startsWith('sports/')?sports:path.startsWith('real/')?[{sport:'spt_run'}]:[],complete:true}),'usr_demo','2026-10-01','2026-12-18'));
});
