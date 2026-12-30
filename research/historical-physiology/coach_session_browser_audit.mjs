// Research-only browser audit. Offline; real page contents only travel over local pipes.
import {createRequire} from "node:module";
import {spawnSync} from "node:child_process";
import assert from "node:assert/strict";
import {fileURLToPath} from "node:url";
import {dirname} from "node:path";
import {readFileSync} from "node:fs";
const require=createRequire(import.meta.url);
const {chromium}=require("playwright");
const cwd=dirname(fileURLToPath(import.meta.url));
const [manifest,directory]=process.argv.slice(2);
if (!manifest || !directory) throw Error("Provide verified OSF manifest and archive directory");
function python(file,args) {
  const x=spawnSync(process.env.PYTHON || "python",["-B",file,...args],{cwd,encoding:"utf8"});
  if (x.error || ![0,2].includes(x.status)) throw Error("Research entry point failed");
  return x;
}
const demo=python("coach_session_view.py",["--demo"]);
assert.equal(demo.status,0);
assert.equal(demo.stdout,readFileSync(cwd+"/coach_session_demo.html","utf8"));
const browser=await chromium.launch({executablePath:process.env.CHROMIUM || undefined});
const counts={weeks:0, observed:0,no_segment:0,insufficient_signal:0,no_period:0,unavailable:0,viewportChecks:0,
              keyboardChecks:0,httpRequests:0,unexpectedControls:0};
try {
  const context=await browser.newContext({javaScriptEnabled:false,offline:true});
  await context.route(/^https?:/, async route=>{counts.httpRequests++;await route.abort();});
  const page=await context.newPage();
  page.on("request",r=>{if (/^https?:/.test(r.url())) throw Error("Unexpected external request");});
  for (const pos of [2,4,6,8,10]) {
    const expected=JSON.parse(python("coach_session_expected.py",[manifest,directory,String(pos)]).stdout);
    for (const [wk,row] of expected.entries()) {
      const result=python("coach_session_view.py",["--archive",String(pos),"--week",String(wk+1),
        "--manifest",manifest,"--directory",directory]);
      assert.equal(result.status,["unavailable","no_period"].includes(row.state)?2:0);
      for (const width of [390,1280]) {
        await page.setViewportSize({width,height:800});
        await page.setContent(result.stdout);
        const output=page.locator("output");
        assert.equal(await output.getAttribute("data-state"),row.state);
        assert.equal(await output.getAttribute("data-coverage"),row.coverage??"unknown");
        if (row.state==="observed") {
          assert.equal(await output.textContent(),row.headline);
          assert.equal(await page.locator("#session").textContent(),row.session);
          assert.equal(await page.locator("#offset").textContent(),row.offset);
        } else assert.equal(await page.locator("#session,#offset").count(),0);
        if(row.start){
          const period=await page.locator("#period").textContent();
          assert.ok(period.includes(row.start) && period.includes(row.end));
        } else assert.equal(await page.locator("#period").count(),0);
        assert.equal(await page.locator("script,form,button,input,iframe,a[href],img,link").count(),0);
        assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
        const summary=page.locator("summary");
        assert.equal(await summary.count(),4);
        for(let i=0;i<4;i++){
          const control=summary.nth(i);
          await control.focus();await page.keyboard.press("Enter");
          const detail=page.locator("details").nth(i);
          assert.equal(await detail.getAttribute("open"),"");
          assert.ok(await detail.locator("p").isVisible());
          assert.doesNotMatch(await detail.locator("p").textContent(),/\d/);
          counts.keyboardChecks++;
        }
        counts.viewportChecks++;
      }
      counts.weeks++;counts[row.state]++;
    }
  }
  console.log(JSON.stringify(counts));
} finally { await browser.close(); }
