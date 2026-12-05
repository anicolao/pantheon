/** Fixed-weight, paired-seat rule comparison for one leader against a frozen field. */
import {Worker,isMainThread,parentPort,workerData} from 'node:worker_threads';
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {gzipSync} from 'node:zlib';
import {createHash} from 'node:crypto';
import {resolve} from 'node:path';
import {LeagueEnvironment} from './league_environment';
import {commands,observation} from './schema';
import {deployQueueFeatures} from './deploy_schema';
if(!isMainThread){
 const env=new LeagueEnvironment(workerData.leader,workerData.field);
 parentPort!.on('message',(index:number)=>{
  let state=env.reset(`${workerData.prefix}:${index}`);
  while(!state.done){
   const mask=commands(env.game).map(Boolean),obs=observation(env.game);
   state=env.step(env.actors[workerData.leader].action(env.queueActors.has(workerData.leader)?[...obs,...deployQueueFeatures(env.game.turn.deploy??[])]:obs,mask));
  }
  parentPort!.postMessage({index,info:state.info,replay:gzipSync(JSON.stringify({info:state.info,events:env.events}))});
 });
}else{
 const [fieldArg,outArg,leader,prefix,gamesArg='1400',workersArg='16']=process.argv.slice(2);
 if(!fieldArg||!outArg||!leader||!prefix)throw Error('Usage: leader_comparison.ts FIELD OUTPUT LEADER PREFIX [games] [workers]');
 const field=resolve(fieldArg),out=resolve(outArg),games=Number(gamesArg),workers=Number(workersArg),manifest=JSON.parse(readFileSync(field,'utf8'));
 if(!manifest.stageLeaders.includes(leader)||manifest.focusNewest!==false||!Number.isInteger(games)||games<=0||games%(2*(manifest.stageLeaders.length-1))||!Number.isInteger(workers)||workers<1)throw Error('Require complete opponent/seat blocks and positive workers');
 mkdirSync(out);const sources=['src/lib/game/actions.ts','src/lib/game/expansion-cards.ts','src/lib/game/cards.ts','src/lib/game/setup.ts','src/lib/bots/expansion-schema.ts','src/lib/bots/deploy-schema.ts','src/lib/bots/rl-runtime.ts','scripts/rl/expansion/environment.ts','scripts/rl/expansion/league_environment.ts','scripts/rl/expansion/stalemate.ts','scripts/rl/expansion/leader_comparison.ts'];
 writeFileSync(out+'/protocol.json',JSON.stringify({leader,prefix,games,workers,field:manifest,sourceHashes:Object.fromEntries(sources.map(p=>[p,createHash('sha256').update(readFileSync(p)).digest('hex')]))},null,2));
 const rows:any[]=Array(games);let next=0,completed=0;
 await Promise.all(Array.from({length:Math.min(workers,games)},()=>new Promise<void>((done,reject)=>{
  const worker=new Worker(import.meta.filename,{workerData:{field,leader,prefix}});
  const send=()=>{if(next<games)worker.postMessage(next++);else{void worker.terminate();done();}};
  worker.on('error',reject);worker.on('message',({index,info,replay})=>{
   if(!info.replayVerified||info.seed!==`${prefix}:${index}`)throw Error('Invalid replay');
   rows[index]=info;writeFileSync(out+'/'+index+'.json.gz',replay);
   if(++completed%100===0){const progress={completed,total:games};writeFileSync(out+'/progress.json',JSON.stringify(progress));console.log(JSON.stringify(progress));}send();
  });send();
 })));
 if(rows.some(r=>!r?.replayVerified))throw Error('Incomplete comparison');
 writeFileSync(out+'/results.json',JSON.stringify(rows));console.log(JSON.stringify({games,share:rows.reduce((s,r)=>s+r.share,0)/games}));
}
