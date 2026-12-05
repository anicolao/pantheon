"""Pretrain useful warm starts, then switch the league to synchronized batches."""
from pathlib import Path
import subprocess,sys,time,json,os
root=Path(__file__).resolve().parent;config=json.loads((root/'pipeline-config.json').read_text());src=Path(config['source']);folder=root/'perseus-continuations'
old_pid=int((root/'controller.pid').read_text());active=[]
def write(name,obj):(root/name).write_text(json.dumps(obj,indent=2))
def alive(pid):
 r=subprocess.run(['ps','-p',str(pid),'-o','stat='],capture_output=True,text=True)
 return r.returncode==0 and r.stdout.strip() and not r.stdout.strip().startswith('Z')
try:
 for i,(lr,entropy,temp) in enumerate(config['profiles']):
  target=folder/f'candidate-{i+1}';stop=folder/f'STOP-{i+1}'
  cmd=[sys.executable,'scripts/rl/expansion/train_league_member.py','--leader','perseus','--field',config['field'],'--checkpoint',config['checkpoint'],'--reference-checkpoint',config['checkpoint'],'--output',str(target),'--prefix',f'pile43-pipeline-20261129:profile-{i}:train','--eval-prefix',f'pile43-pipeline-20261129:profile-{i}:eval','--ruleset','acropolis4-actions3-melia-loot','--workers','8','--steps','2097152','--lr',str(lr),'--entropy',str(entropy),'--temperature',str(temp),'--stop-file',str(stop)]
  log=target.with_suffix('.log').open('w');p=subprocess.Popen(cmd,cwd=src,stdout=log,stderr=subprocess.STDOUT);active.append((p,log,target,stop))
 write('pipeline-status.json',dict(stage='pretraining',pids=[p.pid for p,_,_,_ in active],oldController=old_pid))
 while True:
  if (root/'failure.json').exists():raise RuntimeError('Original controller failed; preserve artifacts for recovery')
  state=json.loads((root/'state.json').read_text())
  if state['history']:break
  if not alive(old_pid):raise RuntimeError('Original controller exited before first batch completed')
  for p,_,_,_ in active:
   if p.poll() not in [None,0]:raise RuntimeError('Warm-start training failed')
  time.sleep(10)
 # First batch is now accepted/recorded. Stop only this run's controller at a checkpoint.
 (root/'STOP').touch();write('pipeline-status.json',dict(stage='switching',firstBatch=state['history'][0]['accepted']))
 while alive(old_pid):time.sleep(5)
 for _,_,_,stop in active:stop.touch()
 for p,log,_,_ in active:
  if p.wait()!=0:raise RuntimeError('Warm-start checkpoint stop failed')
  log.close()
 field=json.loads((root/'latest-field.json').read_text());opponents={h:v['sha256'] for h,v in field['actors'].items() if h!='perseus'}
 prior=json.loads(Path(config['field']).read_text());assert opponents=={h:v['sha256'] for h,v in prior['actors'].items() if h!='perseus'}
 warm={}
 for i,(_,_,target,_) in enumerate(active):
  screens=target/'screens.json'
  if screens.exists():
   scores=json.loads(screens.read_text());label=max(scores,key=lambda k:scores[k]['share']);cp=target/(label+'.zip')
   assert cp.exists();warm[str(i)]=dict(checkpoint=str(cp),opponents=opponents,screen=scores[label],label=label)
 write('warm-starts.json',{'perseus':warm})
 (root/'STOP').unlink();cmd=[sys.executable,'scripts/rl/expansion/plateau_league.py','--output',str(root),'--field',str(root/'baseline-field.json'),'--initial-matrix',str(root.parent/'action-count-sweep-20261129/count-3/games'),'--resume','--scheduler-upgrade','--jobs','8','--warm-starts',str(root/'warm-starts.json')]
 with (root/'controller-v2.log').open('a') as log:p=subprocess.Popen(cmd,cwd=src,stdout=log,stderr=subprocess.STDOUT,start_new_session=True)
 (root/'controller.pid').write_text(str(p.pid));write('pipeline-status.json',dict(stage='complete',controller=p.pid,warmStarts=warm))
except BaseException as e:
 for _,_,_,stop in active:stop.touch()
 write('pipeline-failure.json',dict(error=repr(e),time=time.time()));raise
