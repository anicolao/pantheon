import {expect,test} from 'bun:test';
import {gameCards} from '../../src/lib/game/cards';
import {setupSupply} from '../../src/lib/game/setup';
for(const players of [2,3,4] as const)test(`${players} players use four Acropolis and three copies of each market Action per player`,()=>{
 const actions=gameCards.filter(c=>c.type==='Action'&&!c.uniqueStartingCard);
 expect(actions).toHaveLength(24);
 for(const card of actions)expect(card.supply[players]).toBe(3*players);
 for(const card of gameCards.filter(c=>c.uniqueStartingCard))expect(card.supply[players]).toBe(0);
 for(const leaders of [['melia','thaleia'],['echo','perseus'],['theseus','achilles']]){
  const supply=setupSupply(players,leaders,'pile-quantities',true);
  expect(supply.find(p=>p.id==='acropolis')?.count).toBe(4*players);
  const piles=supply.filter(p=>actions.some(c=>c.id===p.id));expect(piles).toHaveLength(12);
  for(const pile of piles)expect(pile.count).toBe(3*players);
 }
});
