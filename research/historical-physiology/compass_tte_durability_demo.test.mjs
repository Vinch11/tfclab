import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
const html=readFileSync(new URL('./compass_tte_durability_demo.html',import.meta.url),'utf8');
const source=readFileSync(new URL('./tteDurabilityProjection.mjs',import.meta.url),'utf8');
test('offline demo embeds the current projection, not a second decision model',()=>{
 assert.ok(html.includes(source.replace('export function projectTteDurability','function projectTteDurability')));
 assert.doesNotMatch(html,/<script[^>]+src=|<link[^>]+href=/i);
});
function boot(){
 class Element{
  constructor(){this.value='';this.textContent='';this.hidden=false;this.style={};this.handlers={};this.dataset={};}
  replaceChildren(...opts){this.options=opts;this.value=opts[0]?.value??''}
  get selectedOptions(){return [this.options?.find(o=>o.value===this.value)??{text:this.value}]}
  addEventListener(event,handler){this.handlers[event]=handler}
 }
 class Option{constructor(text,value){this.text=text;this.value=value}}
 const nodes=Object.fromEntries(Array.from(html.matchAll(/\bid="([^"]+)"/g),m=>[m[1],new Element()]));
 Object.assign(nodes.goal,{value:'bike_tt'});
 nodes.scenario.value='paired';
 const body=new Element();
 const document={getElementById:id=>{assert.ok(nodes[id],id);return nodes[id]},body};
 runInNewContext(html.match(/<script>([\s\S]*)<\/script>/)[1],{document,Option,Intl});
 const choose=(id,value)=>{nodes[id].value=value;nodes[id].handlers.change()};
 const tx=id=>nodes[id].textContent;
 return {nodes,body,choose,tx};
}
test('visible TTE, duration bounds, durability, and incomparability',()=>{
 const {nodes,body,choose,tx}=boot();
 assert.equal(tx('tteValue'),'50 min');assert.equal(tx('durValue'),'10 %');
 choose('scenario','planned');assert.equal(tx('tteValue'),'≥ 50 min');
 choose('scenario','proxy');assert.equal(tx('durValue'),'9,1 %');assert.match(tx('durStatus'),/Proxy/);assert.equal(nodes.bars.hidden,true);
 choose('scenario','mismatch');assert.equal(tx('durValue'),'—');assert.match(tx('durStatus'),/À revoir/);
 choose('scenario','missing');for(const id of ['tteValue','durValue','ratioValue'])assert.equal(tx(id),'—');
 assert.equal(body.dataset.locked,'true');
});
test('all offered objectives and specific triathlon running context keep prescriptions locked',()=>{
 const {body,choose,tx}=boot();
 for(const goal of ['5k','10k','half_marathon','marathon','ultra','70.3','ironman','bike_tt']){
  choose('goal',goal);assert.equal(body.dataset.locked,'true');assert.notEqual(tx('tteValue'),'—');
 }
 choose('goal','ironman');choose('sport','run');assert.equal(tx('durValue'),'5 %');assert.match(tx('durQuestion'),/vélo/);
 choose('goal','marathon');assert.doesNotMatch(tx('durQuestion'),/vélo/);
});
