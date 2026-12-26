// Offline, metadata-only audit. No individual row values or IDs are returned.
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { join } from 'node:path';
const manifest = [
  [
    "cycling_reference.json",
    "src/data/tfcl_reference/cycling_reference.json",
    "e577d23c0566103fe271d88d08d3ebd5ec01c673"
  ],
  [
    "running_reference.json",
    "src/data/tfcl_reference/running_reference.json",
    "d50f0fb2a4185d309f54351eecedf0c44bb89ee0"
  ],
  [
    "triathlon_reference.json",
    "src/data/tfcl_reference/triathlon_reference.json",
    "8f14ba456dca0781a97bf081072171fd46efd565"
  ],
  [
    "referenceStats.ts",
    "src/lib/reference/referenceStats.ts",
    "1916cba9888454193c0e2467e38d1d83f0ea224e"
  ],
  [
    "referenceCalibration.ts",
    "src/lib/reference/referenceCalibration.ts",
    "16e2aa8adef5d0483844504f83a2c74a0bbb8946"
  ],
  [
    "referenceLoader.ts",
    "src/lib/reference/referenceLoader.ts",
    "975d00b70f14549b44a359a9adcdb16ae414e577"
  ],
  [
    "tfclV2Core.ts",
    "src/lib/reference/tfclV2Core.ts",
    "c351d513db65bc8f6d9b4ee823738c4d4aaf6dea"
  ],
  [
    "clusterSelector.ts",
    "src/lib/reference/clusterSelector.ts",
    "83962c348c2d60329ddd08d4f7c705d61fb5a674"
  ],
  [
    "jan19-clusterSelector.ts",
    "src/lib/reference/clusterSelector.ts",
    "3351537410c83540c9b14b0344466f23dbe60069"
  ],
  [
    "jan19-VLamaxExplainedCard.tsx",
    "src/components/VLamaxExplainedCard.tsx",
    "a70b450c9eab895cfc05561288e1a37c58eb0005"
  ],
  [
    "jan19-vlamaxBikeV2Enhanced.ts",
    "src/lib/v2/vlamaxBikeV2Enhanced.ts",
    "672533bd6d847bd009d7d3959a43108d684f66b4"
  ],
  [
    "jan19-tfclV2Core.ts",
    "src/lib/reference/tfclV2Core.ts",
    "c351d513db65bc8f6d9b4ee823738c4d4aaf6dea"
  ]
];
function audit(files, manifest) {
  for(const [name,,sha] of manifest) {
    if(!files[name] || files[name].sha!==sha) throw Error(`Missing or unpinned blob: ${name}`);
  }
  const datasets=manifest.filter(([n])=>n.endsWith(".json")).map(([name,,sha])=>{
    const d=JSON.parse(files[name].content);
    if(!Array.isArray(d.data)||d.data.some(x=>!x||typeof x!=="object"||Array.isArray(x)))throw Error("Invalid dataset envelope");
    const keys=[...new Set(d.data.flatMap(x=>Object.keys(x)))].sort();
    const counts=Object.fromEntries(keys.map(k=>[k,d.data.filter(x=>Object.hasOwn(x,k)).length]));
    const allSchema=keys.join(",")==="id,sex,type,vlamax_mmol_l_s,vo2max_mlkgmin,weight_kg";
    if(!allSchema)throw Error("Unexpected schema: reassess prerequisites, do not auto-admit");
    // All rows lack every mandatory protocol, time, independent input and source field.
    return {name,sha,rows:d.data.length,fieldPresence:counts,metadataKeys:Object.keys(d).sort(),
      sourceIsInternal:d.source==="Two For Coaching Lab Internal Dataset",
      documentedNativePairs:0,documentedGoalOutcomePairs:0};
  });
  const stat=files["referenceStats.ts"].content, cal=files["referenceCalibration.ts"].content, loader=files["referenceLoader.ts"].content,
    core=files["tfclV2Core.ts"].content, sel=files["clusterSelector.ts"].content;
  const mapping=core.slice(core.indexOf("export const OBJECTIF_CLUSTER_MAPPING"),core.indexOf("function computeZone"));
  const m=[...mapping.matchAll(/^\s*(\w+|"[^"]+"):\s*\{\s*sportRef:\s*"([^"]+)",\s*primaryCluster:\s*"([^"]+)"/gm)].map(x=>[x[1].replace(/"/g,""),`${x[2]}/${x[3]}`]);
  if(m.length!==8)throw Error("Mapping parse did not recover all eight objectives");
  const groups=m.reduce((a,x)=>{(a[x[1]]??=[]).push(x);return a;},{});
  const duplicateObjectiveGroups=Object.values(groups).filter(g=>g.length>1).map(g=>g.map(x=>x[0]));
  const checks={
    statsUseRecordedColumn:stat.includes("points.map(p => p.vlamax_mmol_l_s)"),
    statsUseTypeAndSex:stat.includes("point.type}|${point.sex}"),
    sexSpecificMin3:stat.includes("withSex.n >= 3"),
    loadsAllThree: ["cycling","running","triathlon"].every(x=>loader.includes(`${x}_reference.json`)),
    envelopeP25P75:cal.includes("low: clusterStats.p25_vlamax")&&cal.includes("high: clusterStats.p75_vlamax"),
    zoneFromPercentiles:core.includes("computeZone(vlamax, range.p25, range.p75, range.p10, range.p90)"),
    primaryClusterActuallyUsed:core.includes("findBestMatchingCluster(stats, mapping.primaryCluster, sex)"),
    selectedLabelUsedInEnvelope:core.includes("clusterSelection.clusterLabel"),
    selectorReadsVlamax:sel.includes("if (vlamax > 0.75)"),
    levelInferredFromVo2:sel.includes("inferLevelByVo2(sex, sportRef, vo2max)"),
    heuristicMargins: ["±0.03","±0.05","±0.08"].every(x=>core.includes(`margin = "${x}"`))
  };
  if(!Object.values(checks).every(Boolean))throw Error("Pinned source assertions failed; review source");
  const engine=files["jan19-vlamaxBikeV2Enhanced.ts"].content,card=files["jan19-VLamaxExplainedCard.tsx"].content,selector19=files["jan19-clusterSelector.ts"].content;
  const engineTable=engine.slice(engine.indexOf("const CLUSTER_VLAMAX_STATS"),engine.indexOf("function computePercentileFromCluster"));
  const literalRows=[...engineTable.matchAll(/^\s*\w+:\s*\{\s*p10:.*p25:.*p50:.*p75:.*p90:.*\}/gm)].length;
  const ambitionTable=card.slice(card.indexOf("const AMBITION_TARGETS"),card.indexOf("function getInterpretation"));
  const ambitionRows=[...ambitionTable.matchAll(/^\s*"(finisher|performance|podium|elite)":\s*\{/gm)].length;
  const payload=engine.match(/cluster = buildClusterSelectionEnvelope\(\{([\s\S]*?)\}\);/)?.[1];
  const jan19Checks={
    coreUnchanged:files["jan19-tfclV2Core.ts"].sha===files["tfclV2Core.ts"].sha,
    selectorAddedAmbition:selector19.includes("if (ambitionLevel)"),
    enginePercentilesLookUpLiteralTable:engine.includes("const stats = CLUSTER_VLAMAX_STATS[clusterId]"),
    engineClusterCallOmitsAmbition:!!payload&&!/ambitionLevel|targetTime/.test(payload),
    cardUsesSeparateAmbitionTarget:card.includes("targetVLamax || (ambitionLevel ? AMBITION_TARGETS[ambitionLevel] : undefined)"),
    cardUsesLiteralClusterStats:card.includes("CLUSTER_VLAMAX_STATS[cluster.clusterId]")
  };
  if(literalRows!==15||ambitionRows!==4||!Object.values(jan19Checks).every(Boolean))throw Error("January 19 source trace mismatch");
  return {jan19:{literalRows,literalPercentileConstants:5*literalRows,ambitionRows,checks:jan19Checks},datasets,totalRows:datasets.reduce((a,x)=>a+x.rows,0),documentedNativePairs:0,documentedGoalOutcomePairs:0,
    objectiveCount:m.length,distinctPrimaryClusters:Object.keys(groups).length,duplicateObjectiveGroups,checks};
}

const dir=process.argv[2];
if (!dir || process.argv.length!==3) throw Error('Usage: node gIndexJanuaryReferenceProvenance.mjs <offline-dir>');
const files=Object.fromEntries(manifest.map(([name,,expected])=>{
  const bytes=readFileSync(join(dir,name));
  const sha=createHash('sha1').update(Buffer.from('blob '+bytes.length+'\0')).update(bytes).digest('hex');
  if(sha!==expected)throw Error('Missing or unpinned blob: '+name);
  return [name,{sha,content:bytes.toString('utf8')}];
}));
console.log(JSON.stringify(audit(files,manifest),null,2));
