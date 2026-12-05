import json,time,shutil
from pathlib import Path
root=Path(__file__).resolve().parent
while True:
 if (root/'pipeline-failure.json').exists():raise RuntimeError('Pipeline failed before warm-start consumption')
 p=root/'pipeline-status.json'
 if p.exists() and json.loads(p.read_text()).get('stage')=='complete':
  progress=json.loads((root/'progress.json').read_text())
  if progress['stage']=='training' and len(progress['active'])==8:
   warm=root/'warm-starts.json';shutil.copy2(warm,root/'warm-starts-first-batch.json')
   tmp=root/'warm-starts.tmp';tmp.write_text('{}');tmp.replace(warm)
   (root/'warm-starts-consumed.json').write_text(json.dumps({'batch':progress['batch'],'time':time.time(),'reason':'Only use speculative warm starts for this first synchronized batch; subsequent batches continue from the newly accepted incumbent.'},indent=2));break
 time.sleep(5)
