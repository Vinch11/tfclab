// Research only. Pujol & Faiss 2021, J Sci Cycling 10(3), Table 2,
// DOI 10.28985/1221.jsc.10, CC BY 4.0.
// Published signed percentage differences, applied as hypothetical vectors;
// no actual athlete absolute powers reconstructed, no repeatability claim.
import { readNativeGIndex, type NativeSnapshot } from "../../src/lib/beta/nativeGIndex";
import { syntheticBikePowerEvidence } from "../../src/lib/beta/scenarios";
const ctx={goal:"703",ambition:"competitor",today:"2026-12-30"};
const date="2026-12-20";
const changes={
  training: {
    p5:[-2.6,.1,5.9,-17.1,-2.9,-7.6,-16.3,-3.7],
    p30:[4.7,-.2,-8.3,3.1,7.3,-2.4,-7.7,12.5],
    p300:[2.1,-7.4,-2.6,-11.5,.2,-2.7,-5.8,-4.7],
    p1200:[1.7,-7.2,-1.5,-11.4,-4.9,0,-2.9,-6.3],
  },
  competition:{
    p5:[1.72,7.97,10.86,6.64,22.43,4.59,-17.18,1.63],
    p30:[24.02,25.53,14.78,-5.09,22.51,12.18,-10.59,17.61],
    p300:[4.88,5.16,11.96,-5.37,3.16,1.68,-7.61,-3.95],
    p1200:[-2.56,2.49,8.33,-3.51,-3.36,2.06,-4.96,-1.92],
  },
};
const profiles=[{name:"A",pmax_5s:850,p30s_w:550},{name:"B",pmax_5s:950,p30s_w:655},{name:"C",pmax_5s:1050,p30s_w:760}];
const scale=(value:number,pct:number)=>Math.round(value*(1+pct/100));
const results=[];
for(const {name,...powers} of profiles){
  const base:NativeSnapshot={
    source:"bike_track_day",date,ftp:270,map5min_w:310,p60s_w:null,...powers,
    field_sources:{...syntheticBikePowerEvidence(date),ftp:{source:"test_20min",testDate:date}},
  };
  const b=readNativeGIndex(base,"bike",ctx);
  for(const [condition,v] of Object.entries(changes)){
    const cases=v.p5.map((d,i)=>{
      // Assumption for sensitivity only: the baseline FTP was estimated from P20 by a fixed factor.
      const perturbed={...base,pmax_5s:scale(base.pmax_5s!,d),p30s_w:scale(base.p30s_w!,v.p30[i]),
        map5min_w:scale(base.map5min_w!,v.p300[i]),ftp:scale(base.ftp!,v.p1200[i])};
      const g=readNativeGIndex(perturbed,"bike",ctx);
      return {value:g.value,status:g.status,relation:g.comparison.relation, ratio30to300:perturbed.p30s_w/perturbed.map5min_w};
    });
    const values=cases.flatMap(c=>c.value==null?[]:[c.value]);
    results.push({profile:name,condition,baseline:b.value,baselineStatus:b.status,cases,
      pointRange:values.length?[Math.min(...values),Math.max(...values)]:null,
      states:Object.fromEntries([...new Set(cases.map(c=>c.status))].map(s=>[s,cases.filter(c=>c.status===s).length])),
      ratioChangePct:cases.map(c=>100*(c.ratio30to300/(base.p30s_w!/base.map5min_w!)-1))
    });
  }
}
console.log(JSON.stringify(results,null,2));
