import assert from "node:assert/strict";
import {test} from "node:test";
import {readBandPrefix} from "./nolioPowerBandPrefix.mjs";

const expected={id:"synthetic-session",athlete:"synthetic-person",sport:"synthetic-bike"};
function sample(watts) {
  return {ok:true,training:{id:expected.id,user:expected.athlete,sport:expected.sport,source:{untrusted_text:"fixture"}},
    streams:{available:true,time:watts.map((_,i)=>i),watts,from_index:0,every_nth_sample:1,units:{time:"s",watts:"W"}}};
}
test("inclusive band, earliest tied run, and genuine negative",()=>{
  const x=sample([...Array(30).fill(190),300,...Array(30).fill(210)]);
  assert.deepEqual(readBandPrefix(x,expected),{state:"observed",samples:61,seconds:30,firstIndex:0,complete:true});
  assert.equal(readBandPrefix(sample(Array(60).fill(211)),expected).state,"no_segment_in_prefix");
});
test("absence of signal and a break cannot become a negative observation",()=>{
  for (const w of [[],[null,null], [...Array(24).fill(200),null,...Array(24).fill(200)]])
    assert.equal(readBandPrefix(sample(w),expected).state,"unknown");
  const x=sample(Array(40).fill(200));x.streams.time=x.streams.time.map((t,i)=>t+(i>=20?2:0));
  assert.equal(readBandPrefix(x,expected).reason,"incomplete_prefix");
});
test("provenance, indices, identity, units and restrictions fail closed",()=>{
  const x=sample(Array(30).fill(200));
  for (const patch of [{from_index:3},{every_nth_sample:2},{units:{time:"s",watts:"kW"}},{restriction:"withheld"}])
    assert.equal(readBandPrefix({...x,streams:{...x.streams,...patch}},expected).state,"unknown");
  assert.equal(readBandPrefix(x,{...expected,id:"other"}).reason,"source_unverified");
  assert.equal(readBandPrefix({...x,training:{...x.training,restriction:"withheld"}},expected).reason,"restricted");
});
