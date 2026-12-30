import {test} from "node:test";
import assert from "node:assert/strict";
import {screenCatalogues} from "./screenLactateCatalogues.mjs";

test("filter complete catalogues and count concentration, rate and confusable thresholds as candidates only",()=>{
  const data=[{key:"Puissance au seuil lactate",unit:"W",computation:"derived"},{key:{untrusted_text:"V̇La_peak"},unit:{untrusted_text:"mmol/L/s"}},
    {key:"X",unit:"mmol·L⁻¹"},{key:"Lactémie",unit:null},{key:"FTP",unit:"W"}];
  assert.deepEqual(screenCatalogues([{ok:true,data:{data,has_more:false}},{ok:true,data:{data:[],has_more:true}}]),
    {accounts:2,complete:1,incomplete:1,definitions:5,candidates:4,accountsWithCandidates:1,computedCandidates:1});
});
