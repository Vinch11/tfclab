import {describe,it,expect} from "vitest";
import {captureMassDeclaration,EMPTY_MASS_DECLARATION,withMassDeclaration,reviewedMassCapture} from "../testMeasurementReview";
const today="2026-12-31";
const draft={...EMPTY_MASS_DECLARATION,weight_kg:"68"};
const explicit={...draft,mass_origin:"manual",mass_date:"2026-12-30",mass_confirmed_value:"68"};
describe("Déclaration facultative d'une mesure de masse",()=>{
  it("n'infère pas une mesure ni une date en l'absence de déclaration",()=>{
    const sources={weight_kg:{source:"nolio",testDate:"2026-11-20"}};
    expect(captureMassDeclaration({...draft,date:today},today)).toEqual({error:null,evidence:null});
    expect(withMassDeclaration(sources,draft,today)).toBe(sources);
  });
  it("exige confirmation exacte, date réelle et origine déclarée",()=>{
    const review=captureMassDeclaration(explicit,today);
    expect(review.error).toBeNull();
    expect(reviewedMassCapture(review.evidence!,68)).toBe(true);
    expect(reviewedMassCapture(review.evidence!,69)).toBe(false);
    for(const form of [{...explicit,weight_kg:"69"},{...explicit,mass_origin:"watch"},{...explicit,mass_date:"2027-01-01"},{...explicit,mass_date:"2026-02-31"},{...explicit,mass_confirmed_value:""},{...explicit,weight_kg:"68kg",mass_confirmed_value:"68kg"}])
      expect(captureMassDeclaration(form,today).error).not.toBeNull();
  });
  it("conserve les autres preuves à l'identique et n'accepte pas un protocole différent",()=>{
    const ftp={source:"manual",testDate:"2026-12-20"};
    const next=withMassDeclaration({ftp},explicit,today);
    expect(next.ftp).toBe(ftp);
    expect(reviewedMassCapture({...(next.weight_kg as object),captureProtocol:"tfcl-mass-v2"},68)).toBe(false);
  });
});
