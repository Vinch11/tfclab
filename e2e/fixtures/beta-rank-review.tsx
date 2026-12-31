import React from "react";
import {createRoot} from "react-dom/client";
import {MemoryRouter} from "react-router-dom";
import {BetaReadingBody} from "../../src/components/beta/DossierBetaReading";
import {buildBetaProjection} from "../../src/lib/beta/betaProjection";
import {syntheticBikePowerEvidence,syntheticFtpEvidence} from "../../src/lib/beta/scenarios";
import "../../src/index.css";

// Synthetic-only component fixture. It does not initialize an athlete or fetch a dossier.
const date="2026-12-20";
const tri=buildBetaProjection({date,source:"bike_track_day",ftp:270,weight_kg:80,pmax_5s:850,p30s_w:550,p60s_w:420,map5min_w:310,
  tte_observed_min:38,field_sources:{...syntheticBikePowerEvidence(date),ftp:syntheticFtpEvidence(date,270),
    weight_kg:{source:"manual",measurement:"mass",unit:"kg",estimate:false,testDate:date},
    tte_observed_min:{refW:270,testDate:date}}},{goal:"IM",ambition:"competitor",performanceGoal:{minutes:600,swimMinutes:60,bikeMinutes:310,runMinutes:220,bikeWatts:210},today:"2026-12-30",
  stableHierarchy:["FTP/kg","VLamax","TTE","FatMax"],stableLimiterDetails:[{metric:"FTP/kg",value:3.375,target:4,note:null}]});
const road=buildBetaProjection({date,vma:18,time_half_sec:5640,time_half_date:"2026-10-12",
  field_sources:{vma:{source:"vma_test"}},critical_metrics:{trackVma:{date,protocol:"6min_20min",metres6:1800,metres20:4800}}},{goal:"Semi",ambition:"competitor",today:"2026-12-30",performanceGoal:{minutes:88}});
const projection=new URLSearchParams(location.search).has("road")?road:tri;
createRoot(document.getElementById("root")!).render(<MemoryRouter><div className="mx-auto max-w-6xl p-3 sm:p-6"><BetaReadingBody projection={projection} view="compass" athleteName="Athlète fictif" sameDossierNote={false}/></div></MemoryRouter>);
