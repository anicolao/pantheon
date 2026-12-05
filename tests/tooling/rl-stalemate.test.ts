import {test,expect} from 'bun:test';
import {readFileSync,mkdtempSync,rmSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {replaySetup,type SetupState} from '../../src/lib/game/setup';
import {provenEconomicStalemate} from '../../scripts/rl/expansion/stalemate';
import {ExpansionEnvironment} from '../../scripts/rl/expansion/environment';

const replay=JSON.parse(gunzipSync(readFileSync(new URL('../../docs/research/pile43-plateau-league-2026-11-29/perseus-batch62-stalled-game.json.gz',import.meta.url))).toString());
const saved=replaySetup(replay.events);
test('saved failure is a proven economic stalemate, not a normal game ending',()=>{
 expect(provenEconomicStalemate(saved)).toBe(true);
 expect(saved.turn.phase).not.toBe('finished');
 expect(saved.supply.acropolis).toBe(4);
});
test('recovery possibilities and unresolved effects prevent adjudication',()=>{
 const cases:((game:SetupState)=>unknown)[]=[
  g=>g.decks.p0.hand.push({id:'test',cardId:'obol',copy:1}),
  g=>g.decks.p1.deck.push({id:'test',cardId:'sacred-grove',copy:1}),
  g=>g.leaders.p1='nereon',
  g=>g.resources.coins=1,
  g=>g.supply.obol=1,
  g=>g.turn.queue.push({kind:'gain',source:'sacred-grove',limit:4}),
  g=>g.turn.revealed=[{id:'test',cardId:'talent',copy:1}],
  g=>g.turn.finalRound=true,
  g=>g.supply.acropolis=0,
  g=>g.supply.polis=0,
 ];
 for(const mutate of cases){const g=structuredClone(saved);mutate(g);expect(provenEconomicStalemate(g)).toBe(false);}
});
test('both learner perspectives receive a replay-verified loss without changing engine outcome',()=>{
 const dir=mkdtempSync(join(tmpdir(),'pantheon-stalemate-test-'));const old=process.env.PANTHEON_RL_FAILURE_DIR;process.env.PANTHEON_RL_FAILURE_DIR=dir;
 try{
  for(const uid of ['p0','p1'])for(const training of [false,true]){
   const env=Object.assign(Object.create(ExpansionEnvironment.prototype),{game:structuredClone(saved),events:structuredClone(replay.events),steps:0,stalemate:false,uid,leader:saved.leaders[uid],opponent:saved.leaders[uid==='p0'?'p1':'p0'],seed:replay.seed,gameSeed:replay.gameSeed,first:true,training});
   env.apply({type:'phase/advanced'});env.apply({type:'turn/ended'});
   expect(env.stalemate).toBe(true);
   const result=env.state();expect(result.done).toBe(true);expect(result.reward).toBe(-1);
   expect(result.info.share).toBe(0);expect(result.info.opponentShare).toBe(0);expect(result.info.replayVerified).toBe(true);
   expect(result.info.field.every((r:{winner:boolean})=>!r.winner)).toBe(true);expect(env.game.turn.phase).not.toBe('finished');
   expect(JSON.parse(readFileSync(result.info.trajectory,'utf8')).reason).toBe('stalemate');
  }
 }finally{if(old===undefined)delete process.env.PANTHEON_RL_FAILURE_DIR;else process.env.PANTHEON_RL_FAILURE_DIR=old;rmSync(dir,{recursive:true});}
});
