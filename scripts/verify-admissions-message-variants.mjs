import assert from 'node:assert/strict';
import path from 'node:path';

// Run only against the disposable database and synthetic attribution used by CI.
export async function verifyAdmissionsMessageVariants({browser,origin,output,results}) {
  const base='/landing/preschool-admissions-dwarka-sector-12';
  const themes=[['preschool','',/Preschool in Dwarka Sector 12/],['play-school','?intent=play-school',/Play School in Dwarka Sector 12/],['daycare','?programme=DAYCARE',/Daycare in Dwarka Sector 12/]];
  for(const [theme,query,heading] of themes) for(const width of [320,390,768,1440]) {
    const context=await browser.newContext({viewport:{width,height:900},reducedMotion:'reduce'});
    try {
      const page=await context.newPage();const errors=[];
      page.on('pageerror',e=>errors.push(e.message));
      await page.addInitScript(()=>{window.__messageEvents=[];window.addEventListener('kidzee:website-event',e=>window.__messageEvents.push(e.detail));});
      await page.goto(origin+base+query,{waitUntil:'networkidle'});
      assert.equal(await page.locator('h1').count(),1);
      assert.match(await page.locator('h1').innerText(),heading);
      assert.match(await page.title(),theme==='daycare'?/Daycare/:heading);
      assert.equal(await page.locator('form').count(),1);
      assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
      const form=await page.locator('#admission-enquiry').boundingBox();
      if(width<768) {
        assert.ok(form.y<760,'The mobile form must be visible sooner: '+form.y);
        const benefit=await page.locator('ul[aria-label$="benefits"]').boundingBox();
        assert.ok(benefit.y>=form.y+form.height,'Longer benefits follow the mobile form');
      }
      assert.equal(await page.locator('#ad-enquiry').evaluate(el=>Boolean(el.compareDocumentPosition(document.querySelector('ul[aria-label$="benefits"]')) & Node.DOCUMENT_POSITION_FOLLOWING)),true,'Reading and keyboard order must reach the form before the longer benefits');
      const publicCopy=await page.evaluate(()=>document.body.innerText+'\n'+[...document.querySelectorAll('meta[content],script[type="application/ld+json"]')].map(el=>el.getAttribute('content')||el.textContent).join('\n'));
      assert.doesNotMatch(publicCopy,/₹|\b(?:INR|Rs\.?)\s*\d|2026[–-]27|monthly tuition|\bpricing\b|\bfees?\b/i);
      if(theme==='daycare') {
        assert.equal(await page.locator('#january-start').count(),0);
        assert.doesNotMatch(publicCopy,/30%|Summer Camp Included|Tuition Begins in March/i);
        assert.match(publicCopy,/12:30 PM/);assert.match(publicCopy,/7:00 PM/);
      } else {
        assert.match(await page.locator('#offer-terms').innerText(),/December 2026 for a January start/);
        assert.match(publicCopy,/Playgroup 1:8/);assert.match(publicCopy,/Nursery to UKG 1:10/);
      }
      assert.equal(await page.evaluate(()=>window.__messageEvents.filter(e=>['FORM_SUBMITTED','WHATSAPP_CLICK'].includes(e.eventType)).length),0);
      await page.locator('main img').evaluateAll(images=>Promise.all(images.map(image=>{image.loading='eager';return image.decode();})));
      await page.screenshot({path:path.join(output,theme+'-message-'+width+'.png'),fullPage:true});
      await page.screenshot({path:path.join(output,theme+'-message-'+width+'-viewport.png')});
      assert.deepEqual(errors,[]);
      results.push({theme,width,messageMatch:'pass',singleSharedForm:'pass',mobileOrder:'pass',noPricing:'pass',noFalseLeadEvents:'pass'});
    } finally {await context.close();}
  }
}
