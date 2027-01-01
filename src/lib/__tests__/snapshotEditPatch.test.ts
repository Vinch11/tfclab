import {describe,it,expect} from "vitest";
import type {DbSnapshot} from "@/hooks/useCloudData";
import {snapshotEditPatch} from "../snapshotEditPatch";
import {writeTte} from "../snapshotTestDays";

const oldManual={source:"manual_tte",captureProtocol:"tfcl-manual-tte-v1",testId:"fictif",value:42,testDate:"2026-12-10",thresholdDate:"2026-12-01",refW:270,actualW:270,continuousConfirmed:true,exhaustionConfirmed:true};
const fs={ftp:{source:"cp_test",testDate:"2026-12-01",protocol:"raw",maximal:true},vma:{source:"vma_test",date:"2026-12-03",raw:1},vo2max:{source:"lab",testDate:"2026-12-02",protocol:"lab"},pmax_5s:{source:"bike_track_day",testDate:"2026-12-01",powerMeter:true},tte_observed_min:oldManual,tte_observed_min_record:{value:22,date:"2026-11-20",refW:250},tte_observed_min_run:{refPaceSec:245,testDate:"2026-12-09"},untouched:{value:1}};
const base:DbSnapshot={id:"ref",athlete_id:"fake",coach_id:"fake-coach",date:"2026-12-01",source:"manual",updated_at:"2026-12-15T00:00:00Z",ftp:270,vma:16,vo2max:52,pmax_5s:900,confidence:0.6,tte_observed_min:42,tte_observed_min_run:30,pace_threshold_sec_per_km:245,field_sources:fs,coach_notes:"avant"};
const form={date:base.date,ftp:"270",ftp_origin:"cp_test",vma:"16",vma_origin:"vma_test",vo2max:"52",vo2max_origin:"lab",pmax_5s:"900",tte_observed_min:"42",tte_ref_w:"270",tte_observed_min_run:"30",tte_ref_pace:"4:05",pace_threshold:"4:05",coach_notes:"avant"};
const oldSerializer=(f:Record<string,string>):Partial<DbSnapshot>=>{
  const t=writeTte({ ...fs,ftp:{source:"cp_test",protocol:"label"},vma:{source:"vma_test"},vo2max:{source:"lab"} },f,f.date);
  return {...t,ftp:Number(f.ftp),pmax_5s:Number(f.pmax_5s),vma:Number(f.vma),vo2max:Number(f.vo2max),coach_notes:f.coach_notes,date:f.date,confidence:0.9,field_sources:t.field_sources as DbSnapshot["field_sources"]};
};
describe("édition ciblée du bilan",()=>{
  it("notes seules : aucun autre champ ni JSON réécrit, même si sérialisation donne une confiance différente",()=>{
    const f={...form,coach_notes:"nouvelle note"};
    expect(snapshotEditPatch(base,form,f,oldSerializer(f))).toEqual({coach_notes:"nouvelle note"});
    expect(snapshotEditPatch(base,form,form,oldSerializer(form))).toEqual({});
  });
  it("nouvelle FTP dans la tolérance : garde la durée et les métadonnées historiques, mais ne recycle pas date/protocole brut du seuil",()=>{
    const f={...form,ftp:"280"};
    const p=snapshotEditPatch(base,form,f,oldSerializer(f));
    expect(p.ftp).toBe(280);
    expect(p).not.toHaveProperty("tte_observed_min");
    expect(p.field_sources).toMatchObject({...fs,ftp:{source:"cp_test",protocol:"label",testDate:null}});
    expect((p.field_sources as typeof fs).ftp).not.toHaveProperty("maximal");
  });
  it("seuil changé >5 % : archive sans inventer la date, préserve la preuve et l'archive précédente",()=>{
    const f={...form,ftp:"300"};
    const p=snapshotEditPatch(base,form,f,oldSerializer(f));
    expect(p.tte_observed_min).toBeNull();
    expect(p.field_sources).toMatchObject({tte_observed_min_record:{...oldManual,threshold:300,previousRecord:fs.tte_observed_min_record},tte_observed_min_run:fs.tte_observed_min_run});
    expect(p.field_sources).not.toHaveProperty("tte_observed_min");
  });
  it("une durée archive seule ne devient pas active à la suite d’un changement du seuil",()=>{
    const archived={...base,tte_observed_min:null,field_sources:{...fs,tte_observed_min:null,tte_observed_min_record:{value:42,refW:270,date:"2026-12-10"}}};
    const before={...form,ftp:"320"},f={...before,ftp:"270"};
    const p=snapshotEditPatch({...archived,ftp:320},before,f,oldSerializer(f));
    expect(p).not.toHaveProperty("tte_observed_min");
    expect(p.field_sources).toMatchObject({tte_observed_min_record:{value:42,refW:270,date:"2026-12-10"}});
  });
  it("durée explicitement remplacée : ni source manuelle structurée ancienne ni fausse date de test",()=>{
    const f={...form,tte_observed_min:"44"};
    const p=snapshotEditPatch(base,form,f,oldSerializer(f));
    expect(p.tte_observed_min).toBe(44);
    const m=(p.field_sources as Record<string,unknown>).tte_observed_min;
    expect(m).toEqual({refW:270,testDate:null});
    expect(p.field_sources).toMatchObject({ftp:fs.ftp,tte_observed_min_record:fs.tte_observed_min_record});
  });
  it("un nouveau sprint ne récupère pas les preuves de l'ancien compteur ; une correction de date ne redaté pas les autres tests",()=>{
    const f={...form,pmax_5s:"930",date:"2026-12-20"};
    const p=snapshotEditPatch(base,form,f,oldSerializer(f));
    expect(p.pmax_5s).toBe(930);
    expect(p.field_sources).toMatchObject({pmax_5s:{testDate:null},ftp:fs.ftp,vma:fs.vma,vo2max:fs.vo2max,tte_observed_min:oldManual});
    expect((p.field_sources as typeof fs).pmax_5s).not.toHaveProperty("powerMeter");
  });
  it("une VO₂max de montre inchangée n'est pas redatée ; sa nouvelle valeur ne récupère pas la date de campagne",()=>{
    const watch={...base,vo2max:null,field_sources:{vo2max_watch:{source:"watch",value:51,date:"2026-11-22"}}};
    const before={...form,vo2max:"51",vo2max_origin:"watch"},f={...before,vo2max:"53"};
    const cand={vo2max:null,field_sources:{vo2max_watch:{source:"watch",value:53,date:base.date}}};
    expect(snapshotEditPatch(watch,before,before,cand)).toEqual({});
    expect(snapshotEditPatch(watch,before,f,cand)).toEqual({field_sources:{vo2max_watch:{source:"watch",value:53,testDate:null}}});
  });
});
