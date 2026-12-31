/** Local research-only companion to the pinned native replay. Pass the same
 * existing Testing Day payload on stdin, no additional test or new formula.
 * Never use production athlete exports; stdout is local and non-prescriptive.
 */
import { readFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { projectExperimentalGIndex } from "./differentialLimiterReview.mjs";
const root=process.argv[2]??".";
let payload;
try{payload=JSON.parse(readFileSync(0,"utf8"))}catch{console.error("Invalid local replay JSON");process.exit(2);}
const res=spawnSync(process.execPath,[fileURLToPath(new URL("./gIndexLocalCoachReplay.mjs",import.meta.url)),root],
 {input:JSON.stringify(payload),encoding:"utf8",maxBuffer:1024*1024});
if(res.error||res.status!==0){console.error("Pinned native replay unavailable. No profile admitted.");process.exit(2);}
let native;
try{native=JSON.parse(res.stdout)}catch{console.error("Unrecognized native replay result.");process.exit(2);}
const context=payload?.context;
console.log(JSON.stringify(projectExperimentalGIndex(native,{sport:payload?.sport,objective:context?.objective,ambition:context?.ambition}),null,2));
