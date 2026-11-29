import { mkdir, writeFile } from "node:fs/promises";

const repository=process.env.GITHUB_REPOSITORY;
const token=process.env.GITHUB_TOKEN;
if(!repository||!token)throw new Error("Run with a read-only GitHub token in CI.");
const api=async(path)=>{
  const response=await fetch("https://api.github.com/repos/"+repository+"/"+path,{
    headers:{Authorization:"Bearer "+token,Accept:"application/vnd.github+json","X-GitHub-Api-Version":"2022-11-28","User-Agent":"catprep-ci-history-audit"},
    signal:AbortSignal.timeout(30000),
  });
  if(!response.ok)throw new Error("GitHub API "+response.status+" for "+path);
  return response.json();
};
async function pages(path,key){
  const items=[];
  for(let page=1;;page++){
    const data=await api(path+(path.includes("?")?"&":"?")+"per_page=100&page="+page);
    const list=key?data[key]:data;
    if(!Array.isArray(list))throw new Error("Unexpected API shape");
    items.push(...list);
    if(list.length<100)return items;
  }
}
const [commits,runs,prs]=await Promise.all([pages("commits?sha=main"),pages("actions/runs","workflow_runs"),pages("pulls?state=all")]);
const runsBySha=new Map();
for(const run of runs){
  const entries=runsBySha.get(run.head_sha)||[];
  entries.push({id:run.id,name:run.name,event:run.event,status:run.status,conclusion:run.conclusion,url:run.html_url});
  runsBySha.set(run.head_sha,entries);
}
const shas=[...new Set([...commits.map(c=>c.sha),...prs.map(p=>p.head.sha)])];
const checksBySha=new Map();
let cursor=0;
async function worker(){
  while(cursor<shas.length){
    const sha=shas[cursor++];
    const [checks,status]=await Promise.all([pages("commits/"+sha+"/check-runs?filter=latest","check_runs"),api("commits/"+sha+"/status")]);
    checksBySha.set(sha,{
      checks:checks.map(c=>({name:c.name,status:c.status,conclusion:c.conclusion,app:c.app?.slug,url:c.html_url})),
      statuses:status.statuses.map(s=>({context:s.context,state:s.state})),
      workflowRuns:runsBySha.get(sha)||[]
    });
  }
}
await Promise.all(Array.from({length:3},worker));
const audit=sha=>checksBySha.get(sha);
const classify=record=>{
  const states=[...record.checks.map(c=>c.status==="completed"?c.conclusion:c.status),...record.statuses.map(s=>s.state)];
  if(!states.length)return "no recorded checks";
  if(states.every(s=>s==="success"))return "all reported checks successful";
  if(states.some(s=>["failure","error","cancelled","timed_out","action_required","startup_failure","stale"].includes(s)))return "reported failure";
  return "non-success or incomplete";
};
const history=commits.map(c=>({sha:c.sha,date:c.commit?.committer?.date,classification:classify(audit(c.sha)),...audit(c.sha)}));
const pullRequests=prs.map(p=>({number:p.number,state:p.state,merged:!!p.merged_at,sha:p.head.sha,classification:classify(audit(p.head.sha)),...audit(p.head.sha)}));
const counts=history.reduce((a,c)=>(a[c.classification]=(a[c.classification]||0)+1,a),{});
const result={mainHead:commits[0]?.sha,commitCount:history.length,workflowRunCount:runs.length,counts,history,pullRequests};
await mkdir("ci-audit-artifacts",{recursive:true});
await writeFile("ci-audit-artifacts/history.json",JSON.stringify(result,null,2));
let summary="# Repository CI history (read-only snapshot)\n\nMain head: "+result.mainHead+"\n\nCommits: "+history.length+"; recorded workflow runs: "+runs.length+"\n\n";
for(const [name,count] of Object.entries(counts))summary+="- "+name+": "+count+"\n";
summary+="\n| PR | Head | Current reported checks |\n|---|---|---|\n";
for(const p of pullRequests)summary+="| #"+p.number+" | "+p.sha.slice(0,8)+" | "+p.classification+" |\n";
summary+="\nHistorical failures are evidence, not current release blockers by themselves. Missing or incomplete checks are never treated as passing. This audit reads metadata only; it does not execute or certify historical code. The latest workflow must pass independently. Full per-commit metadata is in history.json.\n";
await writeFile("ci-audit-artifacts/SUMMARY.md",summary);
console.log(summary);
if(process.env.GITHUB_STEP_SUMMARY)await writeFile(process.env.GITHUB_STEP_SUMMARY,summary,{flag:"a"});
