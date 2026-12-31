import {describe,it,expect} from "vitest";
import {dossierInput} from "../fromDossier";
import {compareToHistoricalReferences} from "../nativeGIndex";

describe("Goal Fit : contexte de distance et sport explicitement déclarés",()=>{
  const ctx={goal:"Course",ambition:"competitor",today:"2026-12-30"};
  it("ne transforme pas un objectif générique Course en semi-marathon",()=>{
    expect(compareToHistoricalReferences("run",0.5,{low:0.45,high:0.55},ctx).relation).toBe("non_evalue");
    expect(dossierInput(null,"run",ctx).tte.reference).toBeNull();
  });
  it("ne transpose pas le repère TTE du triathlon à la course à pied",()=>{
    expect(dossierInput(null,"run",{...ctx,goal:"IM"}).tte.reference).toBeNull();
  });
  it("ne transpose pas le repère TTE d'une course sur route au vélo",()=>{
    expect(dossierInput(null,"bike",{...ctx,goal:"Marathon"}).tte.reference).toBeNull();
  });
});
