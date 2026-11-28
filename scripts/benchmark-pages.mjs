import { chromium, devices } from "@playwright/test";
import { mkdir, writeFile } from "node:fs/promises";
import { performance } from "node:perf_hooks";

const base="http://localhost:3000";
const isolated="postgresql://catprep:catprep@localhost:5432/catprep?schema=public";
if(process.env.CATPREP_ISOLATED_TEST_DB!=="true" || process.env.DATABASE_URL!==isolated || process.env.DIRECT_URL!==isolated) throw new Error("Benchmark requires isolated CI fixture database");
const label=process.argv[2], directory=process.argv[3];
if(!["baseline","candidate"].includes(label)||!directory) throw new Error("Expected label and output directory");
await mkdir(directory,{recursive:true});
const browser=await chromium.launch({headless:true});
const results=[];
const routes=["/","/login","/dashboard","/quant","/varc","/lrdi","/mock-tests","/pyq","/performance"];
try{
  for(const [profile,device] of [["desktop",devices["Desktop Chrome"]],["mobile",devices["Pixel 7"]]]){
    const context=await browser.newContext(device);
    // Collect LCP and layout shifts in page context; these are unthrottled lab samples.
    await context.addInitScript(()=>{
      window.__catprepMetrics={lcp:null,cls:0};
      try{new PerformanceObserver(list=>{for(const entry of list.getEntries())window.__catprepMetrics.lcp=entry.startTime;}).observe({type:"largest-contentful-paint",buffered:true});}catch{}
      try{new PerformanceObserver(list=>{for(const entry of list.getEntries())if(!entry.hadRecentInput)window.__catprepMetrics.cls+=entry.value;}).observe({type:"layout-shift",buffered:true});}catch{}
    });
    const login=await context.newPage();
    await login.goto(base+"/login");
    await login.getByLabel("Email Address").fill("user@test.com");
    await login.getByLabel("Password").fill("password123");
    await login.getByRole("button",{name:/sign in/i}).click();
    await login.waitForURL("**/dashboard");
    await login.getByRole("heading",{level:1,name:/^Welcome back,/i}).waitFor();
    await login.close();
    for(const route of routes){
      for(let run=1;run<=3;run++){
        // Public pages must be measured without authenticated redirects.
        const publicContext=route==="/"||route==="/login"?await browser.newContext(device):null;
        const page=await (publicContext??context).newPage();
        try{
          const started=performance.now();
          const progress=route==="/dashboard" ? page.waitForResponse(r=>r.url()===base+"/api/user/progress"&&r.request().method()==="GET") : null;
          const response=await page.goto(base+route,{waitUntil:"load",timeout:45000});
          if(!response?.ok())throw new Error("Navigation failed: "+route);
          await page.getByRole("heading",{level:1}).first().waitFor({state:"visible",timeout:30000});
          if(progress && !(await progress).ok())throw new Error("Progress API failed");
          if(new URL(page.url()).pathname!==route)throw new Error("Unexpected redirect for "+route);
          const readyMs=performance.now()-started;
          await page.waitForTimeout(1000); // identical observation window
          const metrics=await page.evaluate(()=>{
            const nav=performance.getEntriesByType("navigation")[0];
            const resources=performance.getEntriesByType("resource");
            const api=resources.filter(r=>new URL(r.name).pathname.startsWith("/api/"));
            const js=resources.filter(r=>new URL(r.name).pathname.endsWith(".js"));
            return {domContentLoadedMs:nav.domContentLoadedEventEnd,loadMs:nav.loadEventEnd,fcpMs:performance.getEntriesByName("first-contentful-paint")[0]?.startTime??null, lcpMs:window.__catprepMetrics?.lcp??null, observedLayoutShift:window.__catprepMetrics?.cls??null,jsTransferBytes:js.reduce((n,r)=>n+r.transferSize,0),api:api.map(r=>({path:new URL(r.name).pathname,durationMs:r.duration,transferBytes:r.transferSize}))};
          });
          results.push({label,profile,route,run,readyMs,...metrics});
          if(run===1&&["/dashboard","/pyq"].includes(route))await page.screenshot({path:`${directory}/${label}-${profile}-${route.slice(1)}.png`,fullPage:true});
        } finally {await page.close();await publicContext?.close();}
      }
    }
    await context.close();
  }
} finally {await browser.close();}
await writeFile(directory+"/"+label+"-browser.json",JSON.stringify(results,null,2));
console.log("CATPREP_BENCH_BROWSER "+JSON.stringify(results));
