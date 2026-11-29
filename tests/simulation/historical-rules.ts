import {gameCards} from '../../src/lib/game/cards';
import {cards as historicalCards} from '../../balance-checkpoint/equal-turns/source/src/lib/game/cards';
import {runExperiment,type ExperimentOptions} from '../../scripts/balance/experiment';

/** Archived studies used the old pile quantities. Exercise today's strategy code
 * against those recorded quantities, preserving their exact event/result assertions.
 * Synchronous only; restore definitions even if the experiment throws.
 * These fixtures contain Thaleia/Nereon, whose triggers have not changed. */
export function runHistoricalExperiment(options:ExperimentOptions){
 if(options.lineup.some(id=>!['thaleia','nereon'].includes(id)))throw Error('Historical helper only supports unchanged Thaleia/Nereon rules');
 return withHistoricalSupplies(()=>runExperiment(options));
}

export function withHistoricalSupplies<T>(run:()=>T):T{
 const saved=gameCards.map(card=>({card,supply:card.supply}));
 try{
  for(const {card} of saved){const old=historicalCards.find(c=>c.id===card.id);if(old)card.supply={...old.supply};}
  return run();
 }finally{for(const {card,supply} of saved)card.supply=supply;}
}
