/** Research adjudication only: prove that supply can never change again.
 * Conservative: unknown effects and unresolved choices are NOT stalemates.
 * No turn limit, repeated-state heuristic, or production-rule changes.
 */
import type {SetupState} from '../../../src/lib/game/setup';
import {actionEffects,leaderEffects,definition,type Effect} from '../../../src/lib/game/actions';

function cannotCreateBuyingPower(effect: Effect): boolean {
 switch(effect.kind){
  case 'resource': return effect.resource !== 'coins' || effect.amount <= 0;
  case 'trash': case 'discard': return !effect.forge && !effect.offering;
  case 'bind': return effect.source !== 'stillness-of-the-underworld';
  case 'draw': case 'seek': case 'echo': case 'deploy': case 'shield': return true;
  default: return false;
 }
}
export function provenEconomicStalemate(game: SetupState): boolean {
 if(game.phase !== 'playing' || game.turn.phase === 'finished' || game.turn.finalRound ||
    game.turn.choice || game.turn.queue.length || game.turn.revealed?.length || game.resources.coins > 0) return false;
 if(game.supply.acropolis === 0 || Object.values(game.supply).filter(n=>n===0).length >= 3) return false;
 // A free purchase or worship might recover the economy or empty a third pile.
 if(Object.entries(game.supply).some(([id,n])=>n>0 && (definition(id).cost??0)<=0) ||
    game.sharedEvents.some(id=>(definition(id).cost??0)<=0)) return false;
 if(Object.values(game.leaders).some(id=>!leaderEffects(id).every(cannotCreateBuyingPower))) return false;
 // All owned zones are considered, including cards available to Echo. Trash
 // cannot be recovered by any of the admitted effects.
 return Object.values(game.decks).every(zones=>Object.values(zones).every(cards=>cards.every(card=>{
  const def=definition(card.cardId);
  if(def.type==='Territory') return true;
  if(def.type!=='Action') return false;
  return actionEffects(card.cardId).every(cannotCreateBuyingPower);
 })));
}
