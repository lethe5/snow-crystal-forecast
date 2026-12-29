'use strict';
const fs=require('node:fs');
// A batch of four workers may issue at most 1,440 requests and read
// 300 MB. Count worker launches conservatively, including retries, and
// leave room for collection spanning the daily reset.
const midnight=Math.floor((Date.now()+9*3600000)/86400000)*86400000-9*3600000;
const cutoff=midnight-20*60000;
function cost(jobs){
  let workers=0;
  for(const job of jobs){
    if(!job.started_at||Date.parse(job.started_at)<cutoff||job.conclusion==='skipped')continue;
    if(/^collect \([0-3]\)$/.test(job.name))workers++;
    const ran=name=>job.steps?.some(s=>s.name===name&&s.conclusion!=='skipped'&&s.status!=='queued');
    if(job.name==='build'&&ran('Collect public forecast fields'))workers+=4;
    if(ran('Check KMA response formats'))workers++;
  }
  return workers;
}
async function check(){
  const repo=process.env.GITHUB_REPOSITORY;
  if(!/^[a-zA-Z0-9._-]+\/[a-zA-Z0-9._-]+$/.test(repo))throw Error('Repo');
  const get=async resource=>{
    const r=await fetch('https://api.github.com/repos/'+repo+'/actions/'+resource,{
      headers:{Authorization:'Bearer '+process.env.GH_TOKEN,Accept:'application/vnd.github+json'},
      redirect:'error',signal:AbortSignal.timeout(12000)});
    if(!r.ok)throw Error('History unavailable');
    const page=await r.json();
    if(!Number.isInteger(page.total_count)||page.total_count>100)throw Error('History too long');
    return page;
  };
  const from=new Date(cutoff-3600000).toISOString().slice(0,19)+'Z';
  const page=await get('workflows/pages.yml/runs?per_page=100&created='+encodeURIComponent('>='+from));
  let used=0;
  for(const item of page.workflow_runs){
    if(!Number.isSafeInteger(item.id))throw Error('Run ID');
    if(String(item.id)===process.env.GITHUB_RUN_ID&&item.run_attempt===1)continue;
    const {jobs}=await get('runs/'+item.id+'/jobs?filter=all&per_page=100');
    used+=cost(jobs);
    if(used>=52)break;
  }
  const ok=used+(process.env.DIAGNOSTIC==='true'?1:4)<=52;
  fs.appendFileSync(process.env.GITHUB_OUTPUT,'allowed='+ok+'\n');
  if(!ok)console.warn('::warning::오늘의 수집 예산을 보호하기 위해 이번 갱신을 건너뜁니다.');
}
if(require.main===module)check().catch(()=>{console.error('수집 이력을 확인하지 못해 이번 요청을 보류합니다.');process.exitCode=1});
module.exports=cost;
