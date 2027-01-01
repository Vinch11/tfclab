import { act, renderHook } from "@testing-library/react";
import { useState } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import {useTestFormPersistence} from "../useTestFormPersistence";

const a="tfcl-test-fictif-a", b="tfcl-test-fictif-b";
function useFixture(storageKey:string|null){
  const [watts,setWatts]=useState("");
  const [date,setDate]=useState("2026-12-31");
  const controls=useTestFormPersistence(storageKey,{
    watts:{value:watts,set:setWatts,default:""},
    date:{value:date,set:setDate,default:"2026-12-31"}
  });
  return {watts,date,setWatts,setDate,...controls};
}
const saved=(key:string)=>JSON.parse(localStorage.getItem(key)??"null");
beforeEach(()=>localStorage.clear());
describe("isolation des brouillons de Testing Day (fictifs)",()=>{
  it("ne transmet pas les champs du premier athlète au second sans brouillon",()=>{
    const r=renderHook(({key}:{key:string|null})=>useFixture(key),{initialProps:{key:a}});
    act(()=>{r.result.current.setWatts("620");r.result.current.setDate("2026-11-28");});
    expect(saved(a)).toEqual({watts:"620",date:"2026-11-28"});
    r.rerender({key:b});
    expect(r.result.current.watts).toBe("");
    expect(r.result.current.date).toBe("2026-12-31");
    expect(saved(b)).toEqual({watts:"",date:"2026-12-31"});
    r.rerender({key:a});
    expect(r.result.current.watts).toBe("620");
    expect(r.result.current.date).toBe("2026-11-28");
  });
  it("ne réécrit pas le brouillon de l'autre athlète avant la restauration de ses champs",()=>{
    const memory=new Map<string,string>([[a,JSON.stringify({watts:"620",date:"2026-11-28"})],[b,JSON.stringify({watts:"350"})]]);
    const writes=vi.fn((key:string,value:string)=>memory.set(key,value));
    vi.stubGlobal("localStorage",{getItem:(key:string)=>memory.get(key)??null,setItem:writes,removeItem:(key:string)=>memory.delete(key)});
    try{
      const renders:{key:string|null,ready:boolean,watts:string}[]=[];
      const r=renderHook(({key}:{key:string|null})=>{
        const state=useFixture(key);
        renders.push({key,ready:state.ready,watts:state.watts});
        return state;
      },{initialProps:{key:a}});
      expect(r.result.current.watts).toBe("620");
      r.rerender({key:b});
      expect(r.result.current.watts).toBe("350");
      expect(r.result.current.date).toBe("2026-12-31");
      const bWrites=writes.mock.calls.filter(([key])=>key===b).map(([,value])=>JSON.parse(value));
      expect(bWrites.length).toBeGreaterThan(0);
      expect(bWrites.every(x=>x.watts==="350"&&x.date==="2026-12-31")).toBe(true);
      expect(renders.filter(x=>x.key===b&&x.ready).every(x=>x.watts==="350")).toBe(true);
      r.unmount();
    }finally{vi.unstubAllGlobals()}
  });
  it("réinitialise lors de la désélection et d'un brouillon local illisible",()=>{
    const r=renderHook(({key}:{key:string|null})=>useFixture(key),{initialProps:{key:a}});
    act(()=>r.result.current.setWatts("620"));
    localStorage.setItem(b,"malformed");
    r.rerender({key:null});
    expect(r.result.current.watts).toBe("");
    expect(saved(a).watts).toBe("620");
    r.rerender({key:b});
    expect(r.result.current.watts).toBe("");
    expect(saved(b)).toEqual({watts:"",date:"2026-12-31"});
  });
  it("rejette les types locaux invalides et invalide définitivement les réponses asynchrones d'une ancienne sélection",()=>{
    localStorage.setItem(a,JSON.stringify({watts:620,date:null}));
    const r=renderHook(({key}:{key:string|null})=>useFixture(key),{initialProps:{key:a}});
    expect(r.result.current.watts).toBe("");
    expect(r.result.current.date).toBe("2026-12-31");
    const oldAction=r.result.current.isCurrentScope;
    expect(oldAction()).toBe(true);
    r.rerender({key:b});
    expect(oldAction()).toBe(false);
    r.rerender({key:a});
    expect(oldAction()).toBe(false);
    const newAction=r.result.current.isCurrentScope;
    expect(newAction()).toBe(true);
    r.unmount();
    expect(newAction()).toBe(false);
  });
});
