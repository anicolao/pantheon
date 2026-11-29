"""Bounded, checkpointed full-field league. No automatic deployment."""
import argparse,copy,itertools,os,shutil
from common import *
from weakest_league import write
from league_transport import league_vector

def evaluation(task):
 torch.set_num_threads(1);path=Path(task['output']);field=json.loads(Path(task['field']).read_text())
 vec=league_vector(4,task['prefix'],task['leader'],task['field'],task['opponent'])
 try:
  rows=evaluate(vec,MaskablePPO.load(field['checkpoints'][task['leader']],device='cpu'),'matrix',256)
  result=summary(rows);write(path,rows);write(path.with_suffix('.summary.json'),result)
 finally:close_vector(vec)

def main(args):
 out=Path(args.output).resolve();out.mkdir(parents=True,exist_ok=args.resume);stop=out/'STOP'
 paths=[*sorted((ROOT/'scripts/rl/expansion').glob('*.py')),*sorted((ROOT/'scripts/rl/expansion').glob('*.ts')),*sorted((ROOT/'src/lib/game').glob('*.ts')),*[ROOT/p for p in ['src/lib/bots/expansion-schema.ts','src/lib/bots/deploy-schema.ts','src/lib/bots/rl-runtime.ts','flake.nix','flake.lock']]]
 hashes={str(p.relative_to(ROOT)):hashlib.sha256(p.read_bytes()).hexdigest() for p in paths}
 if args.resume:
  protocol=json.loads((out/'protocol.json').read_text());assert protocol['sources']==hashes
  state=json.loads((out/'status.json').read_text());deadline=protocol['deadline'];field=json.loads((out/'latest-field.json').read_text());round_no=state.get('nextRound',1)
 else:
  start=time.time();deadline=start+args.hours*3600
  field=json.loads((ROOT/'src/lib/bots/models/expansion/provenance.json').read_text())['field'];field['focusNewest']=False
  snapshots=out/'baseline';snapshots.mkdir()
  for hero,entry in field['actors'].items():
   raw=Path(entry['path']).read_bytes();assert hashlib.sha256(raw).hexdigest()==entry['sha256'];assert raw==(ROOT/'src/lib/bots/models/expansion'/f'{hero}.json').read_bytes()
   actor=snapshots/(hero+'.json');actor.write_bytes(raw);cp=snapshots/(hero+'.zip');shutil.copy2(field['checkpoints'][hero],cp)
   field['actors'][hero]=dict(path=str(actor),sha256=entry['sha256']);field['checkpoints'][hero]=str(cp)
  # Legacy bootstrap is only used to construct the research environment; snapshot it too.
  base=json.loads(Path(field['baseField']).read_text());base_dir=snapshots/'legacy';base_dir.mkdir()
  for hero,entry in base['actors'].items():
   dest=base_dir/(hero+'.json');shutil.copy2(entry['path'],dest);entry['path']=str(dest)
  write(snapshots/'legacy-field.json',base);field['baseField']=str(snapshots/'legacy-field.json')
  write(out/'baseline-field.json',field);write(out/'latest-field.json',field)
  write(out/'protocol.json',dict(startedAt=start,deadline=deadline,hours=args.hours,sources=hashes,baseline=field,stepsPerLeaderPerRound=args.steps,workersPerTraining=8,checkpointsPerRound=8,screenGames=896,confirmGames=3584,roundMatrixGamesPerPair=256,selection='Paired confirmation lower 95% bound >0; new selection/evaluation prefixes each round. Matrices are development monitoring, not untouched final claims.',reward='terminal win/tie/loss plus training-only 0.5 clipped score margin',deployment=False))
  write(out/'concurrency.json',dict(jobs=args.jobs));round_no=1
 def intact():assert all(hashlib.sha256((ROOT/f).read_bytes()).hexdigest()==h for f,h in hashes.items()),'Source drift'
 history=[]
 if (out/'round-history.json').exists():history=json.loads((out/'round-history.json').read_text())
 while time.time()<deadline and not stop.exists():
  intact();folder=out/f'round-{round_no:03d}';folder.mkdir(exist_ok=True);frozen=folder/'field.json'
  if frozen.exists():assert json.loads(frozen.read_text())==field
  else:write(frozen,field)
  tasks=[];active={};matrix=folder/'matrix';matrix.mkdir(exist_ok=True)
  for hero in field['stageLeaders']:
   target=folder/hero
   if (target/'result.json').exists():continue
   if target.exists():target.rename(folder/(hero+'-interrupted-'+str(time.time_ns())))
   tasks.append(dict(kind='train',name=hero,hero=hero,output=str(target)))
  for a,b in itertools.combinations(field['stageLeaders'],2):
   output=matrix/(a+'--'+b+'.json')
   if not output.exists():tasks.append(dict(kind='eval',name='matrix-'+a+'-'+b,leader=a,opponent=b,field=str(frozen),prefix='timed-full-field-20261128:matrix:'+a+':'+b,output=str(output)))
  try:
   while tasks or active:
    intact();budget_over=time.time()>=deadline or stop.exists()
    for name,(proc,handle,task) in list(active.items()):
     code=proc.poll()
     if code is None:continue
     handle.close();del active[name]
     if code:raise RuntimeError(name+' exited '+str(code))
    if budget_over:tasks=[]
    limit=int(json.loads((out/'concurrency.json').read_text())['jobs']);assert 1<=limit<=10
    while tasks and len(active)<limit:
     task=tasks.pop(0)
     if task['kind']=='train':
      hero=task['hero'];profile=(round_no-1)%3
      lr,entropy,temp=[(.0001,.003,1.),(.00005,.01,.7),(.0001,.006,.85)][profile]
      command=[sys.executable,'scripts/rl/expansion/train_league_member.py','--leader',hero,'--field',str(frozen),'--output',task['output'],'--prefix',f'timed-full-field-20261128:round-{round_no}:{hero}:train','--eval-prefix',f'timed-full-field-20261128:round-{round_no}:{hero}:eval','--ruleset','perseus-bind-2-stillness-vp-full-field','--steps',str(args.steps),'--workers','8','--lr',str(lr),'--entropy',str(entropy),'--temperature',str(temp),'--deadline',str(deadline),'--stop-file',str(stop)]
     else:command=[sys.executable,__file__,'--evaluate',json.dumps(task)]
     log=(folder/(task['name']+'.log')).open('w');proc=subprocess.Popen(command,stdout=log,stderr=subprocess.STDOUT);active[task['name']]=(proc,log,task)
    write(out/'status.json',dict(state='stopping-at-checkpoints' if budget_over else 'running',round=round_no,nextRound=round_no,deadline=deadline,secondsRemaining=max(0,deadline-time.time()),active={name:proc.pid for name,(proc,_,_) in active.items()},queued=len(tasks),completedLeaders=[h for h in field['stageLeaders'] if (folder/h/'result.json').exists()],updatedAt=time.time()))
    if active:time.sleep(10)
  except BaseException:
   stop.touch()
   for proc,handle,_ in active.values():proc.wait();handle.close()
   raise
  after=copy.deepcopy(field);results={}
  for hero in field['stageLeaders']:
   p=folder/hero/'result.json'
   if not p.exists():continue
   r=json.loads(p.read_text());results[hero]=dict(accepted=r['accepted'],before=r['baseline']['share'],after=r['candidate']['share'],paired=r['paired'],checkpoint=r['checkpoint'])
   if r['accepted']:after['actors'][hero]=r['actor'];after['checkpoints'][hero]=r['checkpoint']
  write(folder/'results.json',results);write(folder/'selected-field.json',after);write(out/'latest-field.json',after)
  shares={hero:[] for hero in field['stageLeaders']}
  for a,b in itertools.combinations(field['stageLeaders'],2):
   p=matrix/(a+'--'+b+'.summary.json')
   if p.exists():value=json.loads(p.read_text())['share'];shares[a].append(value);shares[b].append(1-value)
  rankings={hero:float(np.mean(values)) for hero,values in shares.items() if len(values)==7}
  write(folder/'ranking.json',rankings)
  history.append(dict(round=round_no,completed=len(results),promoted=[h for h,r in results.items() if r['accepted']],results=results,startingFieldRanking=rankings));write(out/'round-history.json',history)
  field=after;round_no+=1
  write(out/'status.json',dict(state='between-rounds',nextRound=round_no,deadline=deadline))
 write(out/'status.json',dict(state='stopped',reason='user stop marker' if stop.exists() else 'six-hour budget reached',nextRound=round_no,deadline=deadline,latestField=str(out/'latest-field.json'),completedRounds=len(history)))
if __name__=='__main__':
 p=argparse.ArgumentParser();p.add_argument('--output');p.add_argument('--hours',type=float,default=6);p.add_argument('--jobs',type=int,default=8);p.add_argument('--steps',type=int,default=4194304);p.add_argument('--resume',action='store_true');p.add_argument('--evaluate');args=p.parse_args()
 if args.evaluate:evaluation(json.loads(args.evaluate))
 else:
  try:main(args)
  except BaseException as error:
   if args.output and Path(args.output).exists():write(Path(args.output)/'failure.json',dict(error=repr(error),time=time.time()))
   raise
