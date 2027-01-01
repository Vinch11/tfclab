import { expect, test, type Page } from '@playwright/test';
import { getDocument, GlobalWorkerOptions } from 'pdfjs-dist/legacy/build/pdf.mjs';
import { fileURLToPath } from 'node:url';

GlobalWorkerOptions.workerSrc = fileURLToPath(new URL('../node_modules/pdfjs-dist/legacy/build/pdf.worker.mjs', import.meta.url));


/** Keep the existing five-second render assertion. On failure log only
 * transport state and structure, never the body or session document. */
async function openProfileReport(page:Page,audience:"athlète"|"coach"):Promise<Page> {
  const events:string[]=[];
  const onPage=(popup:Page)=>{
    popup.on("pageerror",error=>events.push("pageerror: "+error.name+" "+error.message.slice(0,160)));
    popup.on("requestfailed",request=>events.push("requestfailed: "+request.resourceType()+" ("+(request.failure()?.errorText??"")+")"));
  };
  const ctx=page.context();
  ctx.on("page",onPage);
  let report:Page|undefined;
  try {
    [report]=await Promise.all([
      ctx.waitForEvent("page"),
      page.getByRole("button",{name:new RegExp("^Rapport "+audience)}).click(),
    ]);
    await expect(report.locator("main.edition")).toBeVisible();
    await expect(report).toHaveURL(/\/print-preview\?d=/);
    return report;
  } catch(error) {
    // All fixtures are fictitious. Inspect only the transport metadata
    // (no document contents, IDs, URL query or auth information).
    const inspect=(p:Page)=>p.evaluate(()=>{
      const body=document.body?.innerText??"";
      let sizes:number[]|null=null,requestedSize:number|null=null;
      try{
        sizes=Object.keys(sessionStorage).filter(k=>k.startsWith("tfc:printPreview:")).map(k=>sessionStorage.getItem(k)?.length??0);
        const key=new URLSearchParams(location.search).get("d");
        if(key?.startsWith("tfc:printPreview:"))requestedSize=sessionStorage.getItem(key)?.length??0;
      }catch{/* Storage may be unavailable in the new tab. */}
      return {location:location.pathname,ready:document.readyState,main:!!document.querySelector("main.edition"),
        appShell:!!document.getElementById("root"),opening:body.includes("Ouverture de la page"),bodyLength:body.length,
        missing:body.includes("Document introuvable"),opener:!!window.opener,documentSizes:sizes,requestedSize};
    }).catch(()=>({unavailable:true}));
    console.error("PRINT_TRANSPORT_DIAGNOSTIC",JSON.stringify({audience,source:await inspect(page),
      popup:report?await inspect(report):null,events:events.slice(0,12)}));
    throw error;
  } finally {ctx.off("page",onPage);}
}

test('les deux éditions du dashboard ouvrent le bon contenu sur téléphone et ordinateur', async ({page, context, browserName}) => {
  // The document also supports system fonts when the external font CDN is unavailable.
  await context.route('https://fonts.googleapis.com/**', route => route.fulfill({contentType: 'text/css', body: ''}));
  await context.route('**/rest/v1/**', async route => {
    const calendar = new URL(route.request().url()).pathname.endsWith('/training_plan');
    await route.fulfill({json:calendar ? [
      {date:'2027-01-04', phase:'Endurance', custom_workout_title:'Sortie vélo régulière'},
      {date:'2027-01-12', phase:'Allure de course', custom_workout_title:'Enchaînement spécifique'},
    ] : []});
  });
  await page.goto('/__e2e/dashboard-profile');
  for (const audience of ['athlète','coach']) {
    if (!(await page.getByRole('dialog').isVisible())) {
      await page.getByRole('button', {name:'Rapports coach et athlète'}).click();
    }
    const report=await openProfileReport(page,audience as "athlète"|"coach");
    await expect(report.locator('main')).toContainText('Camille');
    if (audience === 'coach') await expect(report.locator('main')).toContainText('Enchaînement spécifique');
    else await expect(report.locator('main')).not.toContainText('Enchaînement spécifique');
    await expect(report.locator('#empreinte .lab-gauge').first()).toBeVisible();
    await expect(report.locator('#terrain')).toContainText('Puissance pendant le test');
    await expect(report.locator('[data-critical-sport="bike"]')).toContainText('232 W');
    await expect(report.locator('[data-critical-sport="run"]')).toContainText('4:16 min/km');
    await expect(report.locator('[data-critical-sport="run"]')).toContainText('Estimation à confirmer');
    await expect(report.locator('.durability-summary').first()).toContainText('2 sorties longues');
    // Historique des bilans : édition coach seulement (règle : aucune progression côté athlète).
    if (audience === 'coach') await expect(report.locator('#evolution')).toContainText('171 W');
    else await expect(report.locator('#evolution')).toHaveCount(0);
    if (audience === 'coach') {
      await expect(report.locator('#terrain')).toContainText('Capteur témoin');
      await expect(report.locator('#staff-evidence')).toContainText('Note réservée au coach');
      await expect(report.locator('#lecture-coach')).toBeVisible();
    } else {
      const summary=report.locator('[data-athlete-quick-overview]');
      await expect(summary).toHaveCount(0);
      await expect(report.locator('main')).not.toContainText('Note réservée au coach');
      await expect(report.locator('#preparation')).toContainText('Ce qui est déjà dans ton calendrier');
      await expect(report.locator('#reperes-swim')).toContainText('1:40 min/100 m');
      await expect(report.locator('#suivi')).toBeVisible();
      await expect(report.locator('#terrain')).not.toContainText('Capteur témoin');
      await expect(report.locator('#reperes-swim img')).toBeVisible();
    }
    expect(await report.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    await report.emulateMedia({media:'print'});
    await report.setViewportSize({width:650,height:920});
    await report.evaluate(async () => {
      await document.fonts.ready;
      await Promise.all(Array.from(document.images, img => img.decode()));
    });
    const cover = report.locator('.folio-cover');
    expect((await cover.boundingBox())!.height).toBeLessThan(945); // 250 mm of usable A4 height
    await expect(report.locator('.tfc-print-helper')).toBeHidden();
    await expect(report.locator('#empreinte .print-introduction').first()).toContainText('VO₂max');
    if (browserName === 'chromium') {
      // Allow room for native printer headers and footers, as on a phone.
      await report.addStyleTag({content:'@page { margin:20mm !important }'});
      const pdf = await getDocument({data: new Uint8Array(await report.pdf({
        format:'A4', printBackground:true, preferCSSPageSize:true,
      })), isEvalSupported:false}).promise;
      try {
        const first = await (await pdf.getPage(1)).getTextContent();
        const firstPage = first.items.map(item => 'str' in item ? item.str : '').join(' ');
        for (const fact of await cover.locator('dd').allTextContents()) expect(firstPage).toContain(fact);
        expect(firstPage).toContain('Camille');
        if(audience==='athlète') expect(firstPage).not.toContain('Où tu en es');
        const pages = [];
        for (let i = 2; i <= pdf.numPages; i++) {
          const pageText = await (await pdf.getPage(i)).getTextContent();
          pages.push(pageText.items.map(item => 'str' in item ? item.str : '').join(' '));
        }
        if (audience === 'coach') expect(pages.join(' ')).toContain('Enchaînement spécifique');
        else expect(pages.join(' ')).not.toContain('Enchaînement spécifique');
        expect(pages.join(' ')).toContain(audience === 'coach' ? 'Note réservée au coach' : 'Ce que tu observeras avec ton coach');
      } finally {
        await pdf.destroy();
      }
    }
    await report.close();
  }
});

test('Bêta : même profil, rapport décisionnel par défaut, annexe complète et retour Stable sans écriture', async ({page,context})=>{
  test.setTimeout(90_000); // seven independent native report openings
  const writes:string[]=[];
  await context.route('**/*',async route=>{
    const url=new URL(route.request().url()), method=route.request().method();
    if(url.hostname==='localhost'||url.hostname==='127.0.0.1')return route.continue();
    if(url.pathname.includes('/rest/v1/')){
      if(!['GET','HEAD','OPTIONS'].includes(method)){writes.push(method+' '+url.pathname);return route.abort();}
      if(url.pathname.endsWith('/profiles'))return route.fulfill({json:[{role:'STAFF_COACH'}]});
      if(url.pathname.endsWith('/training_plan'))return route.fulfill({json:[
        {date:'2027-01-04',phase:'Endurance',custom_workout_title:'Sortie vélo régulière'},
        {date:'2027-01-12',phase:'Allure de course',custom_workout_title:'Enchaînement spécifique'},
      ]});
      return route.fulfill({json:[]});
    }
    if(url.pathname.includes('/auth/v1/')||url.pathname.includes('/functions/v1/')){
      if(!['GET','HEAD','OPTIONS'].includes(method))writes.push(method+' '+url.pathname);
      return route.fulfill({status:401,json:{message:'Offline test'}});
    }
    if(url.hostname==='fonts.googleapis.com')return route.fulfill({contentType:'text/css',body:''});
    // Isolated fixture: no access to a real coach account, athletes or Nolio.
    return route.abort();
  });
  await page.goto('/__e2e/dashboard-profile?beta-reports=1');
  const selector=page.getByTestId('version-switch');
  const stable=selector.getByRole('button',{name:'TFCL 2.1'}), beta=selector.getByRole('button',{name:'Bêta'});
  const openDialog=async()=>page.getByRole('button',{name:'Rapports coach et athlète'}).click();
  const closeDialog=async()=>{await page.keyboard.press('Escape');await expect(page.getByRole('dialog')).toHaveCount(0);};
  const appendix=page.getByRole('switch',{name:'Inclure l’annexe scientifique Bêta'});
  // The offline dev server lazily loads the dashboard on the first Safari visit.
  // Wait for that real control, retaining the exact Stable default assertion.
  await expect(stable).toHaveAttribute('aria-pressed','true',{timeout:15_000});
  await openDialog();
  await expect(appendix).toHaveCount(0);
  const original=await openProfileReport(page,'coach');
  await expect(original.locator('main')).toContainText('Camille');
  await expect(original.locator('[data-beta-native]')).toHaveCount(0);
  const originalText=await original.locator('main').innerText();
  await original.close();
  const stableAthlete=await openProfileReport(page,'athlète');
  await expect(stableAthlete.locator('[data-athlete-quick-overview]')).toHaveCount(0);
  const stableAthleteText=await stableAthlete.locator('main').innerText();
  await stableAthlete.close();
  await closeDialog();

  await beta.click();
  await expect(beta).toHaveAttribute('aria-pressed','true');
  await expect(page.locator('[data-reference-snapshot]')).toHaveAttribute('data-reference-snapshot','s1');
  await openDialog();
  await expect(appendix).not.toBeChecked();
  const fold=page.getByTestId('dossier-beta-fold');
  await expect(fold).toBeVisible();
  // Exact same scoped athlete/bilan before the native renderer is opened.
  await fold.locator(':scope > summary').click();
  const reading=page.getByTestId('dossier-beta');
  await expect(reading).toHaveAttribute('data-athlete-id','a1');
  await expect(reading).toHaveAttribute('data-snapshot-id','s1');
  // The actual Stable reader may produce no ranked diagnostic for this fixture.
  // Report cards must match its exact count, never invent a priority to satisfy a test.
  const stableRankCount=await reading.getByTestId('dossier-beta-rank-stable').count();
  await fold.locator(':scope > summary').click();
  const compact=await openProfileReport(page,'coach');
  await expect(compact.locator('main')).toContainText('Camille');
  await expect(compact.locator('[data-beta-detail="decision"]')).toHaveCount(1);
  await expect(compact.locator('[data-beta-decision-ranks]')).toBeVisible();
  await expect(compact.locator('#lecture-coach')).toContainText('hors hiérarchie du Brief');
  const priorityCards=compact.locator('[data-beta-priority-card]');
  await expect(priorityCards).toHaveCount(stableRankCount);
  if(stableRankCount)await expect(priorityCards.first()).toBeVisible();
  else await expect(compact.locator('[data-beta-decision-ranks]')).toContainText('Aucune priorité structurée');
  await expect(compact.locator('#beta-decision [data-beta-fit-constraint-summary]')).toBeVisible();
  await expect(compact.locator('#beta-decision [data-beta-fit-obstacle-matrix]')).toHaveCount(0);
  const annex=compact.locator('#coach-appendices [data-beta-legacy-appendix]').first();
  await expect(annex).toBeVisible();
  expect(await annex.evaluate(el=>!(el as HTMLDetailsElement).open)).toBe(true);
  await annex.locator('summary').click();
  expect(await annex.evaluate(el=>(el as HTMLDetailsElement).open)).toBe(true);
  await annex.locator('summary').click();
  const figureBeforeText=await compact.evaluate(()=>{const figure=document.querySelector('#empreinte, #terrain, #natation, #metabolisme, #evolution');const stable=document.querySelector('#lecture-coach');return !figure || !!(stable && figure.compareDocumentPosition(stable)&Node.DOCUMENT_POSITION_FOLLOWING);});
  expect(figureBeforeText).toBe(true);
  expect(await compact.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2)).toBe(true);
  await compact.close();
  const betaAthlete=await openProfileReport(page,'athlète');
  const summary=betaAthlete.locator('[data-athlete-quick-overview]');
  await expect(summary).toBeVisible();
  for(const heading of ['Où tu en es','Vers quoi tu te diriges','Comment ça va se passer']) await expect(summary).toContainText(heading);
  await expect(summary).toContainText('1:40 /100 m');
  await expect(betaAthlete.locator('main')).not.toContainText('Note réservée au coach');
  await betaAthlete.close();

  await appendix.click();
  await expect(appendix).toBeChecked();
  const complete=await openProfileReport(page,'coach');
  await expect(complete.locator('main')).toContainText('Camille');
  await expect(complete.locator('[data-beta-detail="decision"]')).toHaveCount(0);
  await expect(complete.locator('#beta-decision')).toBeVisible();
  await expect(complete.locator('[data-beta-legacy-appendix]')).toHaveCount(0);
  await complete.close();
  await closeDialog();

  await stable.click();
  await expect(stable).toHaveAttribute('aria-pressed','true');
  await openDialog();
  await expect(appendix).toHaveCount(0);
  const returned=await openProfileReport(page,'coach');
  await expect(returned.locator('[data-beta-native]')).toHaveCount(0);
  expect(await returned.locator('main').innerText()).toBe(originalText);
  await returned.close();
  const returnedAthlete=await openProfileReport(page,'athlète');
  await expect(returnedAthlete.locator('[data-athlete-quick-overview]')).toHaveCount(0);
  expect(await returnedAthlete.locator('main').innerText()).toBe(stableAthleteText);
  await returnedAthlete.close();
  expect(writes).toEqual([]);
});

test("aperçu rapport : la copie de sessionStorage manquante est récupérée depuis l'onglet d'origine",async({page,context})=>{
  await context.route('https://fonts.googleapis.com/**',route=>route.fulfill({contentType:'text/css',body:''}));
  await context.route('**/rest/v1/**',route=>route.fulfill({json:[]}));
  await context.addInitScript(()=>{
    const read=Storage.prototype.getItem;
    Storage.prototype.getItem=function(key:string){
      if(location.pathname==="/print-preview"&&key.startsWith("tfc:printPreview:"))return null;
      return read.call(this,key);
    };
  });
  await page.goto('/__e2e/dashboard-profile');
  await page.getByRole('button',{name:'Rapports coach et athlète'}).click();
  const report=await openProfileReport(page,"coach");
  await expect(report.locator("main.edition")).toContainText("Camille");
  await expect(report.locator("#lecture-coach")).toBeVisible();
  expect(await report.evaluate(()=>{const key=new URLSearchParams(location.search).get("d");return !!key&&sessionStorage.getItem(key)===null;})).toBe(true);
  await report.close();
});
