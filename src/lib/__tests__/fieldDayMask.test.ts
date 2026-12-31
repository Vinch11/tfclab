import {describe,it,expect} from "vitest";
import type {DbSnapshot} from "@/hooks/useCloudData";
import {fieldDayObservations,prepareLegacyTteUpdate} from "../fieldDayObservations";
const day="2026-11-10T12:00:00Z";
const row:DbSnapshot={id:"fake",athlete_id:"fake-a",coach_id:"fake-c",source:"bike_track_day",date:"2026-11-10",created_at:day,updated_at:day,coach_notes:"Bilan · TTE 30min",tte_observed_min:30,ftp:250,field_sources:{ftp:{source:"cp_test",testDate:"2026-11-10"}}};
describe("préservation des anciennes estimations déjà masquées",()=>{
 it("une note ne réactive pas la durée calculée, le chiffre brut reste dans la colonne",()=>{
   const visible=fieldDayObservations(row);expect(visible.tte_observed_min).toBeNull();
   const protectedUpdate=prepareLegacyTteUpdate(visible,{coach_notes:"note changée"});
   expect(protectedUpdate.requiresRevision).toBe(true);
   expect(protectedUpdate.updates).not.toHaveProperty("tte_observed_min");
   const saved={...row,...protectedUpdate.updates,updated_at:"2026-12-01T12:00:00Z"};
   expect(saved.tte_observed_min).toBe(30);
   expect(fieldDayObservations(saved).tte_observed_min).toBeNull();
   expect(saved.field_sources).toMatchObject({ftp:{source:"cp_test",testDate:"2026-11-10"}});
 });
 it("une nouvelle durée explicite n'est jamais masquée, même au même nombre de minutes",()=>{
   const p=prepareLegacyTteUpdate(fieldDayObservations(row),{tte_observed_min:30,tte_mode:"OBSERVED"});
   expect(fieldDayObservations({...row,...p.updates,updated_at:"2026-12-01T12:00:00Z"}).tte_observed_min).toBe(30);
 });
 it("une ancienne durée CAP déjà identifiée reste masquée après modification indépendante; aucun transfert d'identité",()=>{
   const r={...row,source:"track_day",vma:15,pace_threshold_sec_per_km:280,tte_observed_min:null,tte_observed_min_run:33,coach_notes:"TFCL Track Day™"};
   const p=prepareLegacyTteUpdate(fieldDayObservations(r),{weight_kg:65});
   const saved={...r,...p.updates,updated_at:"2026-12-01T12:00:00Z"};
   expect(fieldDayObservations(saved).tte_observed_min_run).toBeNull();
   expect(fieldDayObservations({...saved,id:"other"}).tte_observed_min_run).toBe(33);
   expect(fieldDayObservations({...saved,athlete_id:"other"}).tte_observed_min_run).toBe(33);
 });
 it("une durée ancienne non identifiée reste inchangée : aucune reclassification rétrospective",()=>{
   const r={...row,updated_at:"2026-12-01T12:00:00Z"};
   expect(fieldDayObservations(r).tte_observed_min).toBe(30);
   expect(prepareLegacyTteUpdate(r,{coach_notes:"note"})).toEqual({requiresRevision:false,updates:{coach_notes:"note"}});
 });
});
