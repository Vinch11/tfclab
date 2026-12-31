import {describe,it,expect} from "vitest";
import {bikeConfirmationKey,bikeCriticalEfforts,bikeRecordMetadata,bike20MinuteEvidence,clearBikeRecord,decodeBikeRecords,type CriticalBikeCapture} from "../bikeDayCapture";
import {fitCriticalEfforts} from "@/lib/criticalEfforts";
import {toStoredCritical} from "@/lib/criticalMetrics";

const base:CriticalBikeCapture={testDate:"2026-12-10",setup:"ht",tempC:"20",values:{p12min:"275",map5min:"310",cp3min:"350"},records:{}};
const imported={valueW:310.2,enteredValue:"310",dateRecorded:"2026-11-28",origin:"nolio"};

describe("Bike Day : déclaration CP liée aux valeurs et provenance importée",()=>{
  it("la validation est attachée aux trois valeurs et aux conditions exactes",()=>{
    const approved=bikeConfirmationKey(base);
    expect(approved).not.toBeNull();
    expect(bikeCriticalEfforts(base,approved).every(e=>e.confirmed)).toBe(true);
    for(const changed of [{...base,values:{...base.values,map5min:"311"}},{...base,testDate:"2026-12-11"},{...base,setup:"route" as const},{...base,tempC:"21"}]){
      expect(bikeCriticalEfforts(changed,approved).every(e=>!e.confirmed)).toBe(true);
    }
    const before=bikeCriticalEfforts(base,approved),after=bikeCriticalEfforts(base,null);
    const a=fitCriticalEfforts(before,"cycling",base.testDate),b=fitCriticalEfforts(after,"cycling",base.testDate);
    expect([a.critical,a.reserve]).toEqual([b.critical,b.reserve]);
    expect(toStoredCritical(a,before,true,base.testDate)?.status).toBe("confirmed");
    expect(toStoredCritical(b,after,false,base.testDate)?.status).toBe("estimate");
  });
  it("l'import conserve la date réelle et ne reprend pas une validation précédemment donnée",()=>{
    const c={...base,records:{map5min:imported}};
    const efforts=bikeCriticalEfforts(c,bikeConfirmationKey(base));
    expect(efforts.find(e=>e.durationSec===300)).toMatchObject({value:310,date:"2026-11-28",source:"nolio",conditions:"",confirmed:false});
    expect(efforts.every(e=>!e.confirmed)).toBe(true);
    expect(bikeCriticalEfforts(c,bikeConfirmationKey(c)).find(e=>e.durationSec===300)?.date).toBe("2026-11-28");
  });
  it("une date source absente ou un effort manquant ne sont pas confirmables",()=>{
    const c={...base,records:{map5min:{...imported,dateRecorded:null}}};
    expect(bikeConfirmationKey(c)).toBeNull();
    expect(bikeCriticalEfforts(c,null).find(e=>e.durationSec===300)).toMatchObject({date:"",confirmed:false});
    expect(bikeConfirmationKey({...base,values:{...base.values,cp3min:""}})).toBeNull();
  });
  it("un record non confirmé conserve les watts bruts et la véritable date, sans maximalité présumée",()=>{
    const m=bikeRecordMetadata({map5min:imported},"map5min","310");
    expect(m).toEqual({source:"nolio",testDate:"2026-11-28",durationSec:300,unit:"W",measurement:"power",recordValueW:310.2,recordOrigin:"nolio"});
    expect(bikeRecordMetadata({map5min:imported},"map5min","311")).toBeUndefined();
    expect(bikeRecordMetadata({map5min:{...imported,dateRecorded:null}},"map5min","310")?.testDate).toBeNull();
  });
  it("un brouillon invalide n'est pas réinterprété ; éditer retire le lien à l'ancien record",()=>{
    expect(decodeBikeRecords("[1]")).toEqual({});
    expect(decodeBikeRecords(JSON.stringify({map5min:{...imported,enteredValue:"311"}}))).toEqual({});
    const serialized=JSON.stringify({map5min:imported});
    expect(decodeBikeRecords(serialized).map5min).toEqual(imported);
    expect(decodeBikeRecords(clearBikeRecord(serialized,"map5min"))).toEqual({});
  });
});

it("P20 garde le record brut et sa date réelle même s’il n’est pas le seuil sélectionné",()=>{
  const record={valueW:270.2,enteredValue:"270",dateRecorded:"2026-11-28",origin:"nolio"};
  const evidence=bike20MinuteEvidence({p20min:record},"270","2026-12-10")!;
  expect(evidence).toMatchObject({valueW:270,ftpConventionW:256.5,recordValueW:270.2,testDate:"2026-11-28",source:"nolio"});
  expect(evidence).not.toHaveProperty("maximal");
  expect(bike20MinuteEvidence({p20min:{...record,dateRecorded:null}},"270","2026-12-10")?.testDate).toBeNull();
  expect(bike20MinuteEvidence({p20min:record},"","2026-12-10")).toBeNull();
});
