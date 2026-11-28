import { readFile, writeFile, readdir } from "node:fs/promises";
const dir=process.argv[2];
const median=values=>{const sorted=values.filter(v=>typeof v==="number"&&Number.isFinite(v)).sort((a,b)=>a-b);return sorted.length?sorted[Math.floor(sorted.length/2)]:null};
const round=n=>n===null?"n/a":Math.round(n).toString();
const baseline=JSON.parse(await readFile(dir+"/baseline-browser.json","utf8"));
const candidate=JSON.parse(await readFile(dir+"/candidate-browser.json","utf8"));
const rows=[];
for(const profile of ["desktop","mobile"])for(const route of [...new Set(baseline.map(r=>r.route))]){
  const a=baseline.filter(r=>r.profile===profile&&r.route===route),b=candidate.filter(r=>r.profile===profile&&r.route===route);
  if(a.length!==3||b.length!==3)throw new Error("Incomplete browser samples: "+profile+" "+route);
  const readyBefore=median(a.map(r=>r.readyMs)),readyAfter=median(b.map(r=>r.readyMs));
  const progressBefore=median(a.flatMap(r=>r.api.filter(x=>x.path==="/api/user/progress").map(x=>x.durationMs)));
  const progressAfter=median(b.flatMap(r=>r.api.filter(x=>x.path==="/api/user/progress").map(x=>x.durationMs)));
  rows.push({profile,route,readyBefore,readyAfter,progressBefore,progressAfter,jsBefore:median(a.map(r=>r.jsTransferBytes)),jsAfter:median(b.map(r=>r.jsTransferBytes))});
}
const lighthouse=[];
for(const filename of (await readdir(dir)).filter(f=>f.endsWith("-lighthouse.json"))){
  const report=JSON.parse(await readFile(dir+"/"+filename,"utf8"));
  if(report.runtimeError)throw new Error(filename+": "+report.runtimeError.message);
  lighthouse.push({filename,performance:report.categories.performance.score,LCP:report.audits["largest-contentful-paint"].numericValue,FCP:report.audits["first-contentful-paint"].numericValue,TBT:report.audits["total-blocking-time"].numericValue,CLS:report.audits["cumulative-layout-shift"].numericValue});
}
let markdown="# CATPrep benchmark (synthetic CI only)\n\nThree browser samples per route/profile, median values; same runner/database, baseline followed by candidate. Browser samples are unthrottled, not field metrics. Cache warming, server startup order and CI noise limit comparisons. Lighthouse covers public pages separately.\n\n| Device | Route | Ready before ms | Ready after ms | Progress API before ms | Progress API after ms | JS before bytes | JS after bytes |\n|---|---|---:|---:|---:|---:|---:|---:|\n";
for(const r of rows)markdown+=`| ${r.profile} | ${r.route} | ${round(r.readyBefore)} | ${round(r.readyAfter)} | ${round(r.progressBefore)} | ${round(r.progressAfter)} | ${round(r.jsBefore)} | ${round(r.jsAfter)} |\n`;
markdown+="\n## Lighthouse public pages (raw runs)\n\n| Report | Score | LCP ms | FCP ms | TBT ms | CLS |\n|---|---:|---:|---:|---:|---:|\n";
for(const r of lighthouse)markdown+=`| ${r.filename} | ${Math.round(r.performance*100)} | ${round(r.LCP)} | ${round(r.FCP)} | ${round(r.TBT)} | ${r.CLS.toFixed(3)} |\n`;
await writeFile(dir+"/SUMMARY.md",markdown);
console.log(markdown);
