'use strict';
const fs=require('node:fs');
// A batch of four workers may issue at most 1,440 requests and read
// 300 MB. Count worker launches conservatively, including retries, and
// leave room for collection spanning the daily reset.
const minute=60000,hour=60*minute;
const midnight=now=>Math.floor((now+9*hour)/(24*hour))*24*hour-9*hour;
const isWorker=job=>/^collect \([0-3]\)$/.test(job.name);
function cost(jobs,now=Date.now()){
  const cutoff=midnight(now)-20*minute;
  let workers=0;
  for(const job of jobs){
    if(!job.started_at||Date.parse(job.started_at)<cutoff||job.conclusion==='skipped')continue;
    if(isWorker(job))workers++;
    const ran=name=>job.steps?.some(s=>s.name===name&&s.conclusion!=='skipped'&&s.status!=='queued');
    if(job.name==='build'&&ran('Collect public forecast fields'))workers+=4;
    if(ran('Check KMA response formats'))workers++;
  }
  return workers;
}
// A successful workflow can also mean the check skipped collection. Only a
// successful deployment of a collected batch can suppress the next poll.
function recentlyPublished(jobs,now){
  return jobs.some(job=>job.name==='deploy'&&job.conclusion==='success')&&
    jobs.some(job=>isWorker(job)&&job.conclusion==='success'&&Date.parse(job.started_at)>now-90*minute);
}
function skipReason({used,now,scheduled,diagnostic,recent}){
  if(scheduled&&recent)return '최근 90분 안에 수집한 기상청 자료가 이미 배포됐습니다.';
  // Keep one nationwide batch for each remaining two-hour window in Korea.
  // The 13th batch is available for retries, rollovers or additional runs.
  const reserve=4*(11-Math.floor((now-midnight(now))/(2*hour)));
  if(used+(diagnostic?1:4)+reserve>52)return '남은 시간대의 기상청 수집 예산을 보호하기 위해 이번 갱신을 건너뜁니다.';
  return '';
}
async function check(){
  const now=Date.now(),scheduled=process.env.GITHUB_EVENT_NAME==='schedule';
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
  // Look across midnight for recent successes, independently of today's cost.
  const from=new Date(midnight(now)-3*hour).toISOString().slice(0,19)+'Z';
  const page=await get('workflows/pages.yml/runs?per_page=100&created='+encodeURIComponent('>='+from));
  let used=0,recent=false;
  for(const item of page.workflow_runs){
    if(!Number.isSafeInteger(item.id))throw Error('Run ID');
    if(String(item.id)===process.env.GITHUB_RUN_ID&&item.run_attempt===1)continue;
    const {jobs}=await get('runs/'+item.id+'/jobs?filter=all&per_page=100');
    used+=cost(jobs,now);
    if(scheduled&&recentlyPublished(jobs,now))recent=true;
    if(recent||used>=52)break;
  }
  const reason=skipReason({used,now,scheduled,recent,diagnostic:process.env.DIAGNOSTIC==='true'});
  fs.appendFileSync(process.env.GITHUB_OUTPUT,'allowed='+!reason+'\n');
  if(reason)console.log((recent?'::notice::':'::warning::')+reason);
  if(process.env.GITHUB_STEP_SUMMARY)fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY,
    (reason||'기상청 조회를 시작합니다.')+'\n');
}
if(require.main===module)check().catch(()=>{console.error('수집 이력을 확인하지 못해 이번 요청을 보류합니다.');process.exitCode=1});
module.exports=cost;
module.exports.recentlyPublished=recentlyPublished;
module.exports.skipReason=skipReason;
