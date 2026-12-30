import {readFileSync,writeFileSync} from 'node:fs';
const read=p=>readFileSync(new URL(p,import.meta.url),'utf8');
const core='const projectTteDurability=(()=>{\n'+read('./tteDurabilityProjection.mjs').replace(/^export /gm,'')+'\nreturn projectTteDurability;})();\n'+read('./briefCoachReview.mjs').replace(/^import .*\n/m,'').replace(/^export /gm,'');
const template=read('./brief_review_template.html');
if(template.split('/*__CORE__*/').length!==2)throw Error('template marker');
writeFileSync(new URL('./brief_review_demo.html',import.meta.url),template.replace('/*__CORE__*/',()=>core));
