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
const [commits,runs,prs,branches]=await Promise.all([pages("commits?sha=main"),pages("actions/runs","workflow_runs"),pages("pulls?state=all"),pages("branches")]);
const allCommits=new Map(commits.map(c=>[c.sha,c]));
const branchCommits=new Map();
const mainShas=new Set(commits.map(c=>c.sha));
// Pin each traversal to its enumerated head, so moving branches cannot
// silently change the snapshot during the audit.
for(const branch of branches){
  const history=branch.name==="main"&&branch.commit.sha===commits[0]?.sha
    ?commits:await pages("commits?sha="+encodeURIComponent(branch.commit.sha));
  branchCommits.set(branch.name,history.map(c=>c.sha));
  for(const commit of history)allCommits.set(commit.sha,commit);
}
for(const pr of prs){
  if(allCommits.has(pr.head.sha))continue;
  // Closed PRs can have commits absent from every surviving branch.
  const history=await pages("commits?sha="+encodeURIComponent(pr.head.sha));
  for(const commit of history)allCommits.set(commit.sha,commit);
}
const runsBySha=new Map();
for(const run of runs){
  const entries=runsBySha.get(run.head_sha)||[];
  entries.push({id:run.id,name:run.name,event:run.event,status:run.status,conclusion:run.conclusion,url:run.html_url});
  runsBySha.set(run.head_sha,entries);
}
const shas=[...new Set([...allCommits.keys(),...prs.map(p=>p.head.sha)])];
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
const countByClass=items=>items.reduce((a,c)=>(a[c.classification]=(a[c.classification]||0)+1,a),{});
const counts=countByClass(history);
const reachableHistory=[...allCommits.values()].map(c=>({sha:c.sha,date:c.commit?.committer?.date,classification:classify(audit(c.sha)),...audit(c.sha)}));
const branchReport=branches.map(b=>({name:b.name,sha:b.commit.sha,protected:b.protected,commitCount:branchCommits.get(b.name).length,commitsOutsideMain:branchCommits.get(b.name).filter(sha=>!mainShas.has(sha)).length,classification:classify(audit(b.commit.sha)),...audit(b.commit.sha)}));
const runCounts=runs.reduce((a,r)=>{const key=r.status==="completed"?(r.conclusion||"unknown"):r.status;a[key]=(a[key]||0)+1;return a;},{});
const result={mainHead:commits[0]?.sha,commitCount:history.length,reachableCommitCount:reachableHistory.length,branchCount:branchReport.length,workflowRunCount:runs.length,counts,reachableCounts:countByClass(reachableHistory),runCounts,history,reachableHistory,branches:branchReport,pullRequests};
await mkdir("ci-audit-artifacts",{recursive:true});
await writeFile("ci-audit-artifacts/history.json",JSON.stringify(result,null,2));
let summary="# Repository CI history (read-only snapshot)\n\nMain head: "+result.mainHead+"\n\nCommits: "+history.length+"; recorded workflow runs: "+runs.length+"\n\n";
for(const [name,count] of Object.entries(counts))summary+="- "+name+": "+count+"\n";
summary+="\nAll branch/PR reachable commits: "+result.reachableCommitCount+"; branches: "+result.branchCount+"\n";
for(const [name,count] of Object.entries(result.reachableCounts))summary+="- "+name+": "+count+"\n";
summary+="\nWorkflow outcomes:\n";
for(const [name,count] of Object.entries(runCounts))summary+="- "+name+": "+count+"\n";
summary+="\n| Branch | Head | Commits outside main | Reported checks |\n|---|---|---:|---|\n";
for(const b of branchReport)summary+="| "+b.name+" | "+b.sha.slice(0,8)+" | "+b.commitsOutsideMain+" | "+b.classification+" |\n";
summary+="\n| PR | Head | Current reported checks |\n|---|---|---|\n";
for(const p of pullRequests)summary+="| #"+p.number+" | "+p.sha.slice(0,8)+" | "+p.classification+" |\n";
summary+="\nHistorical failures are evidence, not current release blockers by themselves. Missing or incomplete checks are never treated as passing. This audit reads metadata only; it does not execute or certify historical code. The latest workflow must pass independently. Full per-commit metadata is in history.json.\n";
await writeFile("ci-audit-artifacts/SUMMARY.md",summary);
console.log(summary);
if(process.env.GITHUB_STEP_SUMMARY)await writeFile(process.env.GITHUB_STEP_SUMMARY,summary,{flag:"a"});
