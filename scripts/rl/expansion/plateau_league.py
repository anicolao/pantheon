"""Weakest-first, recoverable league; fixed-field paired gates and no automatic deployment."""
import argparse,copy,hashlib,json,math,re,shutil,statistics,subprocess,sys,time
from pathlib import Path
from statistics import NormalDist
ROOT=Path(__file__).resolve().parents[3]
PROFILES=[(.0001,.006,.85),(.00005,.01,.7),(.0001,.003,1.),(.0002,.01,.8),(.00005,.003,1.),(.0001,.015,.65),(.0002,.006,1.),(.00005,.015,.85)]
def write(path,value):
 path=Path(path);temp=path.with_suffix(path.suffix+'.tmp');temp.write_text(json.dumps(value,indent=2));temp.replace(path)
def matrix_summary(folder):
 matrix={}
 for p in Path(folder).glob('*/results.json'):
  rows=json.loads(p.read_text());a,b=p.parent.name.split('--');share=statistics.mean(r['share'] for r in rows)
  assert all(r['replayVerified'] for r in rows)
  matrix.setdefault(a,{})[b]=share;matrix.setdefault(b,{})[a]=statistics.mean(r.get('opponentShare',1-r['share']) for r in rows)
 assert len(matrix)==8 and all(len(row)==7 for row in matrix.values())
 return matrix
def rank(matrix):return {hero:statistics.mean(row.values()) for hero,row in matrix.items()}
def cpu_usage():
 text=subprocess.check_output(['top','-l','2','-s','1','-n','0'],text=True)
 return 100-float(re.findall(r'([\d.]+)% idle',text)[-1])
def adjusted_gate(folder):
 result=json.loads((folder/'result.json').read_text());best=result['selected']
 a=json.loads((folder/'incumbent-confirm.json').read_text());b=json.loads((folder/(best+'-confirm.json')).read_text());blocks={}
 for x,y in zip(a,b):
  assert all(x[k]==y[k] for k in ['seed','gameSeed','first','opponentLeader','block'])
  blocks.setdefault(x['block'],[]).append(y['share']-x['share'])
 assert len(a)==len(b)==3584 and all(len(v)==2 for v in blocks.values())
 values=[statistics.mean(v) for v in blocks.values()];delta=statistics.mean(values)
 # Eight predeclared candidate families; conservative simultaneous two-sided 95% coverage per batch.
 half=NormalDist().inv_cdf(1-.05/(2*len(PROFILES)))*statistics.stdev(values)/math.sqrt(len(values))
 return dict(selected=best,delta=delta,simultaneous95=[delta-half,delta+half],accepted=best!='incumbent' and delta-half>0,result=result)
def main(args):
 out=Path(args.output).resolve();out.mkdir(parents=True,exist_ok=True);stop=out/'STOP';field_path=out/'latest-field.json'
 paths=[*sorted((ROOT/'scripts/rl/expansion').glob('*.py')),*sorted((ROOT/'scripts/rl/expansion').glob('*.ts')),*sorted((ROOT/'src/lib/game').glob('*.ts')),ROOT/'src/lib/bots/expansion-schema.ts',ROOT/'src/lib/bots/deploy-schema.ts',ROOT/'src/lib/bots/rl-runtime.ts',ROOT/'flake.nix',ROOT/'flake.lock']
 hashes={str(p.relative_to(ROOT)):hashlib.sha256(p.read_bytes()).hexdigest() for p in paths}
 if args.resume:
  protocol=json.loads((out/'protocol.json').read_text())
  if hashes!=protocol['sources']:
   changed={p for p in set(hashes)|set(protocol['sources']) if hashes.get(p)!=protocol['sources'].get(p)}
   assert args.scheduler_upgrade and changed<= {'scripts/rl/expansion/plateau_league.py','scripts/rl/expansion/train_league_member.py'},'Source drift'
   protocol.setdefault('sourceRevisions',[]).append(dict(sources=protocol['sources'],changed=sorted(changed),time=time.time(),reason='Schedule all candidate families together; permit independently confirmed warm starts'))
   protocol['sources']=hashes;protocol['args']=vars(args);write(out/'protocol.json',protocol)
  state=json.loads((out/'state.json').read_text());field=json.loads(field_path.read_text());matrix=state['matrix']
 else:
  assert not field_path.exists(),'Existing run; use --resume'
  field=json.loads(Path(args.field).read_text());field['focusNewest']=False;matrix=matrix_summary(args.initial_matrix)
  write(field_path,field);state=dict(batch=0,leader=None,plateau=[],history=[],matrix=matrix)
  write(out/'protocol.json',dict(startedAt=time.time(),sources=hashes,args=vars(args),profiles=PROFILES,stepsPerCandidate=args.steps,checkpointsPerCandidate=8,screen=896,confirm=3584,gate='Fresh paired seed-block lower confidence bound >0; Bonferroni correction for eight candidate families per batch. No global sequential error guarantee.',stop='All eight leaders fail to improve against the same current field. Every promotion clears prior plateau marks. Operational plateau means no detected positive improvement, not equivalence.',order='Weakest unchecked leader; continue that leader until a batch fails its gate.',cpuTarget=90,maxParallelCandidates=8,reportSeconds=600,deployment=False))
  write(out/'state.json',state)
 warm_start_batch=state['batch']+1
 last_report=0;last_cpu=0;cpu=0;low_samples=0
 def intact():assert all(hashlib.sha256((ROOT/p).read_bytes()).hexdigest()==h for p,h in hashes.items()),'Source drift'
 def progress(stage,active=None):
  nonlocal last_report
  scores=rank(matrix);hero=state['leader'];opponent=min(matrix[hero],key=matrix[hero].get) if hero else None
  data=dict(stage=stage,batch=state['batch'],leader=hero,winShare=scores.get(hero),strongestOpponent=opponent,winShareVsStrongest=matrix[hero][opponent] if opponent else None,cpuBusyPercent=cpu,plateau=state['plateau'],ranking=scores,active={},updatedAt=time.time())
  for name,(proc,handle,folder) in (active or {}).items():
   p=folder/'status.json';s=json.loads(p.read_text()) if p.exists() else {};data['active'][name]=dict(pid=proc.pid,**s)
   log=folder.with_suffix('.log')
   if log.exists():
    with log.open('rb') as f:f.seek(max(0,log.stat().st_size-12000));tail=f.read().decode(errors='replace')
    rows=[]
    for line in tail.splitlines():
     try:rows.append(json.loads(line))
     except ValueError:pass
    if rows:data['active'][name]['latest']=rows[-1]
  write(out/'progress.json',data)
  if time.time()-last_report>=600 or stage!='training':
   with (out/'progress-reports.jsonl').open('a') as f:f.write(json.dumps(data)+'\n')
   print(json.dumps(data),flush=True);last_report=time.time()
 while len(state['plateau'])<8 and not stop.exists():
  intact()
  if state['leader'] is None:state['leader']=min((h for h in matrix if h not in state['plateau']),key=lambda h:rank(matrix)[h])
  state['batch']+=1;hero=state['leader'];folder=out/f"batch-{state['batch']:04d}-{hero}";folder.mkdir(exist_ok=True);frozen=folder/'field.json';write(frozen,field);write(out/'state.json',state)
  active={};completed={};next_profile=0;limit=args.jobs;last_cpu=0;low_samples=0
  def launch(i):
   lr,entropy,temp=PROFILES[i];target=folder/f'candidate-{i+1}'
   if target.exists():target.rename(folder/f'candidate-{i+1}-interrupted-{time.time_ns()}')
   cmd=[sys.executable,'scripts/rl/expansion/train_league_member.py','--leader',hero,'--field',str(frozen),'--output',str(target),'--prefix',f'pile43-plateau-20261129:batch-{state["batch"]}:candidate-{i}:train','--eval-prefix',f'pile43-plateau-20261129:batch-{state["batch"]}:candidate-{i}:eval','--ruleset','acropolis4-actions3-melia-loot','--steps',str(args.steps),'--workers','8','--lr',str(lr),'--entropy',str(entropy),'--temperature',str(temp),'--stop-file',str(stop)]
   if args.warm_starts and state['batch']==warm_start_batch:
    warm=json.loads(Path(args.warm_starts).read_text());entry=warm.get(hero,{}).get(str(i))
    if entry:
     expected={h:v['sha256'] for h,v in field['actors'].items() if h!=hero}
     if entry['opponents']==expected:
      cmd+=['--checkpoint',entry['checkpoint'],'--reference-checkpoint',field['checkpoints'][hero]]
   log=target.with_suffix('.log').open('w');proc=subprocess.Popen(cmd,cwd=ROOT,stdout=log,stderr=subprocess.STDOUT);active[i]=(proc,log,target)
  try:
   while active or next_profile<limit:
    intact()
    while next_profile<limit and not stop.exists():launch(next_profile);next_profile+=1
    for i,(proc,handle,target) in list(active.items()):
     code=proc.poll()
     if code is None:continue
     handle.close();del active[i]
     if code:raise RuntimeError(f'candidate {i+1} failed: {code}')
     if (target/'result.json').exists():completed[i]=adjusted_gate(target)
    if time.time()-last_cpu>=30:
     cpu=cpu_usage();last_cpu=time.time()
     with (out/'utilization.jsonl').open('a') as f:f.write(json.dumps(dict(time=last_cpu,busy=cpu,active=len(active),limit=limit))+'\n')
     low_samples=low_samples+1 if cpu<90 else 0
     if low_samples>=2 and limit<8 and active and not stop.exists():limit+=1;low_samples=0
    progress('training',active)
    if stop.exists() and not active:break
    if active:time.sleep(10)
  except BaseException:
   stop.touch()
   for proc,handle,_ in active.values():proc.wait();handle.close()
   raise
  if stop.exists():progress('stopped');write(out/'state.json',state);return
  accepted=[(i,r) for i,r in completed.items() if r['accepted']]
  outcome=dict(batch=state['batch'],leader=hero,candidates=completed,accepted=bool(accepted))
  if accepted:
   i,best=max(accepted,key=lambda item:item[1]['delta']);r=best['result'];field=copy.deepcopy(field);field['actors'][hero]=r['actor'];field['checkpoints'][hero]=r['checkpoint'];write(field_path,field)
   state['plateau']=[];outcome['selectedCandidate']=i+1
   progress('refreshing-matrix')
   with (folder/'matrix.log').open('w') as log:subprocess.run(['bun','scripts/rl/expansion/matrix.ts',str(field_path),str(folder/'matrix'),'200','16','acropolis-count-exploratory-20261129-v1'],cwd=ROOT,stdout=log,stderr=subprocess.STDOUT,check=True)
   matrix=matrix_summary(folder/'matrix');state['matrix']=matrix
  else:state['plateau'].append(hero);state['leader']=None
  state['history'].append(outcome);write(folder/'result.json',outcome);write(out/'state.json',state);progress('batch-complete')
 progress('complete' if len(state['plateau'])==8 else 'stopped')
if __name__=='__main__':
 p=argparse.ArgumentParser();p.add_argument('--output',required=True);p.add_argument('--field',required=True);p.add_argument('--initial-matrix',required=True);p.add_argument('--jobs',type=int,default=8);p.add_argument('--steps',type=int,default=2097152);p.add_argument('--resume',action='store_true');p.add_argument('--scheduler-upgrade',action='store_true');p.add_argument('--warm-starts');args=p.parse_args()
 try:main(args)
 except BaseException as error:
  out=Path(args.output);out.mkdir(parents=True,exist_ok=True);write(out/'failure.json',dict(error=repr(error),time=time.time()));raise
