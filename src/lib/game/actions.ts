import { gameCards as cards } from './cards';
import { shuffle } from './random';
import type { CardInstance, SetupState } from './setup';

export type ActionCommand =
  | { type: 'action/played'; instanceId: string }
  | { type: 'choice/resolved'; choiceId: string; targets: string[] }
  | { type: 'choice/browsed'; choiceId: string; cardId: string }
  | { type: 'market/browsed'; cardId: string }
  | { type: 'worship/focused'; cardId: string }
  | { type: 'choice/staged'; choiceId: string; count: number }
  | { type: 'phase/advanced'; automatic?: boolean }
  | { type: 'action/undone'; targetSequence: number }
  | { type: 'treasure/played'; instanceId: string }
  | { type: 'territory/deployed'; instanceId: string }
  | { type: 'treasures/played' }
  | { type: 'card/bought'; cardId: string }
  | { type: 'god/worshipped'; cardId: string }
  | { type: 'turn/ended' };
export type Effect =
  | { kind: 'resource'; resource: 'actions' | 'coins' | 'buys' | 'worship'; amount: number; source: string }
  | { kind: 'draw'; amount: number; source: string }
  | { kind: 'trash' | 'discard'; amount: number; source: string; forge?: boolean; offering?: 'sum' | 1 | 3 }
  | { kind: 'gain'; limit: number; source: string; actionOnly?: boolean; topdeck?: boolean; optional?: boolean; cardId?: string }
  | { kind: 'reveal'; source: string }
  | { kind: 'echo' | 'bind' | 'deploy'; amount: number; source: string }
  | { kind: 'seek'; amount: number; source: string; filter?: 'Action' | 'Treasure' }
  | { kind: 'shield'; source: string }
  | { kind: 'resolution'; source: string; card: CardInstance; number: number };
export type Choice = { id: string; kind: 'trash' | 'discard' | 'gain' | 'echo' | 'seek' | 'bind'; filter?: 'Action' | 'Treasure' | 'Territory'; shield?: boolean; source: string; min: number; max: number; limit?: number; forge?: boolean; offering?: 'sum' | 1 | 3; actionOnly?: boolean; topdeck?: boolean; browsedCardId?: string; selectedCount?: number };
export type MoveAnchor = {zone:'hand'|'deck'|'play'|'discard'|'reveal';uid:string};
export type Movement = { notice?: string; batch?: string; from?: MoveAnchor; to?: MoveAnchor; sequence: number; index: number; uid: string; kind: 'play' | 'draw' | 'trash' | 'discard' | 'gain' | 'reveal' | 'topdeck' | 'shuffle' | 'leader' | 'worship' | 'resolution' | 'notice'; card?: CardInstance; source: string; amount?: number };
export type TurnState = { deploy?: number[]; revealed?: CardInstance[]; marketFocus?: {cardId:string;sequence:number}; worshipFocus?: string; equalTurns?: boolean; finalRound?: boolean; endTriggeredBy?: string; number: number; index: number; phase: 'actions' | 'treasures' | 'buys' | 'finished'; leaderUsed: boolean; queue: Effect[]; choice: Choice | null; shuffles: Record<string, number>; turns: Record<string, number> };
export function initialTurn(): TurnState { return { equalTurns: true, number: 1, index: 0, phase: 'actions', leaderUsed: false, queue: [], choice: null, shuffles: {}, turns: {} }; }
export const definition = (id: string) => { const card = cards.find(card => card.id === id); if (!card) throw new Error('Unknown card.'); return card; };
export const activePlayer = (game: SetupState) => game.turnOrder[game.turn.index];
export function eligibleGains(game: SetupState, limit: number, actionOnly = false) { return cards.filter(card => (game.supply[card.id] ?? 0) > 0 && card.cost !== null && card.cost <= limit && (!actionOnly || card.type === 'Action')).sort((a,b)=>a.cost!-b.cost! || a.name.localeCompare(b.name)); }
export function devotionCards(game: SetupState, uid: string, eventId: string) {
  const god = definition(eventId).god;
  return (game.decks[uid]?.play ?? []).filter(card => definition(card.cardId).type === 'Action' && definition(card.cardId).god === god);
}
export function worshipReason(game: SetupState, uid: string, eventId: string): string {
  if (game.phase !== 'playing' || game.turn.phase === 'finished') return 'Worship is available during play.';
  if (activePlayer(game) !== uid) return 'Wait for your turn.';
  if (game.turn.choice || game.turn.queue.length) return 'Finish your current choice.';
  if (!game.sharedEvents.includes(eventId)) return 'This god is not at this table.';
  if (game.resources.worship < 1) return 'No Worship remaining.';
  const cost = definition(eventId).cost!;
  if (game.resources.coins < cost) return `You need ${cost - game.resources.coins} more ${cost - game.resources.coins === 1 ? 'Coin' : 'Coins'}.`;
  return '';
}
export function worshipEffects(id: string, favored: boolean): Effect[] {
  const buy: Effect = { kind: 'resource', source: id, resource: 'buys', amount: 1 };
  switch (id) {
    case 'reverberation': return [{kind:'echo',amount:favored?2:1,source:id}];
    case 'open-the-hidden-way': return [{kind:'seek',amount:favored?6:4,source:id},...(favored?[resource(id,'actions',1)]:[])];
    case 'march-of-victory': return [{kind:'deploy',amount:favored?3:1,source:id}];
    case 'stillness-of-the-underworld': return [{kind:'bind',amount:favored?2:1,source:id}];
    case 'counsel-of-olympus': return [{ kind: 'gain', source: id, limit: favored ? 5 : 3, actionOnly: true, topdeck: true }];
    case 'tribute-of-the-tides': return [{ kind: 'gain', source: id, limit: 3, cardId: 'drachma', topdeck: favored }, ...(favored ? [buy] : [])];
    case 'blessing-of-the-fields': return [{ kind: 'trash', source: id, amount: 2, ...(favored ? { offering: 'sum' as const } : {}) }, ...(favored ? [buy] : [])];
    case 'trial-of-the-spear': return [{ kind: 'trash', source: id, amount: 1, offering: favored ? 3 : 1 }];
    default: throw new Error('Choose a shared god event.');
  }
}
export function canPlayAction(game: SetupState, uid: string, instanceId: string) {
  return game.phase === 'playing' && activePlayer(game) === uid && ((game.turn.phase === 'actions' && game.resources.actions > 0) || (game.turn.deploy?.length ?? 0) > 0) && !game.turn.choice && game.decks[uid]?.hand.some(card => card.id === instanceId && definition(card.cardId).type === 'Action');
}
// Keep historical base-game replays and frozen policy behavior unchanged.
export function expansionRules(game: SetupState) { return !!game.expansion || Object.values(game.leaders).some(id=>['echo','theseus','achilles','perseus'].includes(id)); }
function treasurePhase(game:SetupState) { return ['actions','treasures'].includes(game.turn.phase) || (game.turn.phase==='buys' && expansionRules(game)); }
export function canPlayTreasure(game: SetupState, uid: string, instanceId: string) {
  return game.phase === 'playing' && activePlayer(game) === uid && treasurePhase(game) && !game.turn.choice && game.decks[uid]?.hand.some(card => card.id === instanceId && definition(card.cardId).type === 'Treasure');
}
export function canDeployCard(game: SetupState, uid: string, instanceId: string) {
  return !!game.turn.deploy?.length && (canPlayAction(game, uid, instanceId) || canPlayTreasure(game, uid, instanceId) || canDeployTerritory(game, uid, instanceId));
}
export function canDeployTerritory(game: SetupState, uid: string, instanceId: string) {
  return game.phase === 'playing' && activePlayer(game) === uid && ['actions','treasures','buys'].includes(game.turn.phase) && !!game.turn.deploy?.length && !game.turn.choice && !game.turn.queue.length && game.decks[uid]?.hand.some(card => card.id === instanceId && definition(card.cardId).type === 'Territory');
}
export function purchaseReason(game: SetupState, uid: string, id: string): string {
  if (game.turn.phase === 'finished') return 'The game is over.';
  if (activePlayer(game) !== uid) return 'Wait for your turn.';
  if (game.turn.choice) return 'Finish your current choice.';
  if (game.phase !== 'playing' || game.turn.queue.length) return 'Finish your current choice.';
  if (!game.supply[id]) return 'This pile is empty.';
  if (game.resources.buys < 1) return 'No Buys remaining.';
  const cost = definition(id).cost;
  if (cost === null || game.resources.coins < cost) return `You need ${cost! - game.resources.coins} more Coins.`;
  return '';
}
/** Printed cost is the reminder's value; ties use card ID, independent of hand/pile order. */
export function departureReminder(game: SetupState, uid: string) {
  if (game.phase !== 'playing' || activePlayer(game) !== uid || game.turn.choice || game.turn.phase === 'finished') return null;
  const highest = (options: ReturnType<typeof definition>[]) => options.sort((a, b) => (b.cost ?? 0) - (a.cost ?? 0) || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0))[0];
  const playable = game.decks[uid].hand.filter(card => canPlayAction(game, uid, card.id) || canDeployTerritory(game, uid, card.id) || (game.turn.phase !== 'actions' && canPlayTreasure(game, uid, card.id))).map(card => definition(card.cardId));
  const card = highest(playable);
  if (card) return { verb: 'play' as const, card };
  if (game.turn.phase === 'actions') return null;
  const purchase = highest(cards.filter(card => !['obol', 'hamlet'].includes(card.id) && !purchaseReason(game, uid, card.id)));
  if(purchase)return {verb:'buy' as const,card:purchase};
  const worship=highest(game.sharedEvents.filter(id=>!worshipReason(game,uid,id)).map(definition));
  return worship?{verb:'worship' as const,card:worship}:null;
}
export function standings(game: SetupState) {
  const rows = game.players.map(player => {
    const owned = [...Object.entries(game.decks).flatMap(([holder,zones])=>Object.values(zones).flat().filter(card=>(card.ownerUid??holder)===player.uid)),...(activePlayer(game)===player.uid?game.turn.revealed??[]:[])];
    return { ...player, score: owned.reduce((sum, card) => sum + (definition(card.cardId).vp ?? 0), 0), turns: game.turn.turns[player.uid] ?? 0,
      territories: ['hamlet', 'polis', 'acropolis'].map(id => ({ id, count: owned.filter(card => card.cardId === id).length })) };
  }).sort((a,b) => b.score-a.score || a.turns-b.turns);
  return rows.map(row => ({ ...row, winner: row.score === rows[0].score && row.turns === rows[0].turns }));
}
function resource(source: string, key: 'actions' | 'coins' | 'buys' | 'worship', amount: number): Effect { return { kind: 'resource', source, resource: key, amount }; }
export function actionEffects(id: string, variant: PlayVariant = 'standard'): Effect[] {
  if (variant === 'base-game' && definition(id).uniqueStartingCard) return [];
  const draw = (amount: number): Effect => ({ kind: 'draw', source: id, amount });
  const add = (key: 'actions' | 'coins' | 'buys' | 'worship', amount: number) => resource(id, key, amount);
  if (definition(id).uniqueStartingCard) return [add('worship', 1), add('actions', 1)];
  switch (id) {
    case 'borrowed-voice': return [{kind:'echo',amount:1,source:id}];
    case 'thunders-answer': return [draw(1),{kind:'echo',amount:1,source:id}];
    case 'chorus-of-olympus': return [add('actions',1),{kind:'echo',amount:2,source:id}];
    case 'ariadnes-thread': return [add('actions',1),{kind:'seek',amount:3,filter:'Treasure',source:id}];
    case 'labyrinth-scout': return [add('actions',1),{kind:'seek',amount:4,filter:'Action',source:id}];
    case 'wayfinder': return [draw(1),add('actions',1),{kind:'seek',amount:3,source:id}];
    case 'rallying-cry': return [draw(1),{kind:'deploy',amount:1,source:id}];
    case 'myrmidon-vanguard': return [add('coins',2),{kind:'deploy',amount:1,source:id}];
    case 'phalanx-advance': return [draw(1),{kind:'deploy',amount:2,source:id}];
    case 'polished-shield': return [draw(1),add('actions',1),{kind:'shield',source:id}];
    case 'gorgons-gaze': return [add('coins',2),{kind:'bind',amount:1,source:id}];
    case 'harpe-bearer': return [draw(2),{kind:'bind',amount:1,source:id}];
    case 'oracles-acolyte': return [draw(1), add('actions', 1)];
    case 'council-of-sages': return [draw(3)];
    case 'sacred-academy': return [draw(2), add('actions', 1)];
    case 'harbor-pilot': return [draw(1), add('actions', 2)];
    case 'sea-trade': return [add('coins', 2), add('buys', 1)];
    case 'merchant-fleet': return [draw(1), add('actions', 1), add('coins', 1), add('buys', 1)];
    case 'seed-keeper': return [{ kind: 'trash', source: id, amount: 2 }];
    case 'harvest-feast': return [draw(2), add('actions', 1), { kind: 'discard', source: id, amount: 1 }];
    case 'sacred-grove': return [add('actions', 1), { kind: 'gain', source: id, limit: 4 }];
    case 'bronze-recruit': return [add('coins', 2)];
    case 'forge-of-heroes': return [{ kind: 'trash', source: id, amount: 1, forge: true }];
    case 'victorious-procession': return [add('coins', 2), add('buys', 1), { kind: 'reveal', source: id }];
    default: throw new Error('This card is not an Action.');
  }
}
/** Explicit opt-in experiment; ordinary games and replay retain the standard rules. */
export type PlayVariant = 'standard' | 'thaleia-draw' | 'leader-buffs' | 'thaleia-buy' | 'thaleia-actions' | 'base-game';
/** Public trigger definition shared by the reducer and simulation observations. */
export function leaderEffects(id: string, variant: PlayVariant = 'standard'): Effect[] {
  if (variant === 'base-game') return [];
  if (id === 'echo') return [{kind:'echo',amount:1,source:id}];
  if (id === 'theseus') return [{kind:'seek',amount:2,filter:'Action',source:id}];
  if (id === 'achilles') return [{kind:'deploy',amount:1,source:id}];
  if (id === 'perseus') return [{kind:'bind',amount:2,source:id}];
  if (id === 'thaleia') return [resource(id, 'actions', variant === 'thaleia-actions' ? 2 : 1),
    ...(variant === 'thaleia-buy' ? [resource(id, 'buys', 1)] : []),
    ...(variant === 'thaleia-draw' || variant === 'leader-buffs' ? [{ kind: 'draw' as const, source: id, amount: 1 }] : [])];
  if (id === 'nereon') return [resource(id, 'coins', variant === 'leader-buffs' ? 2 : 1)];
  if (id === 'melia') return [{ kind: 'draw', source: id, amount: variant === 'leader-buffs' ? 2 : 1 }, { kind: 'discard', source: id, amount: 1 }];
  if (id === 'doreios') return [{ kind: 'trash', source: id, amount: 1 }];
  return [];
}
export function isExpansionChoice(choice: Choice | null | undefined): boolean {
  return !!choice && ['echo','seek','bind'].includes(choice.kind);
}
/** Selection IDs always identify physical cards, or an explicitly empty opponent deck. */
export function effectOptions(game: SetupState, uid: string, choice = game.turn.choice) {
  if (!choice) return [];
  if (choice.kind === 'seek') return (game.turn.revealed ?? []).filter(card => !choice.filter || definition(card.cardId).type === choice.filter).map(card => ({id:card.id,card,uid}));
  if (choice.kind === 'echo' || choice.kind === 'bind') return game.players.filter(player => player.uid !== uid).flatMap(player => {
    const zones = game.decks[player.uid];
    if (choice.kind === 'echo' && !zones.discard.length && zones.deck.length) return [{id:'deck:'+player.uid,uid:player.uid,card:undefined as CardInstance|undefined}];
    return zones.discard.filter(card => definition(card.cardId).type === (choice.kind === 'bind'?'Territory':'Action')).map(card => ({id:card.id,uid:player.uid,card:card as CardInstance|undefined}));
  });
  return game.decks[uid].hand.filter(card => !choice.filter || definition(card.cardId).type === choice.filter).map(card => ({id:card.id,card,uid}));
}
export function applyPlayCommand(game: SetupState, uid: string, command: ActionCommand, sequence: number, variant: PlayVariant = 'standard'): string {
  if (command.type === 'action/undone') throw new Error('Undo requires the committed command history.');
  if (game.phase !== 'playing' || activePlayer(game) !== uid || game.turn.phase === 'finished') throw new Error('Wait for your turn.');
  if (command.type === 'market/browsed') {
    if (game.turn.choice || !Object.hasOwn(game.supply, command.cardId)) throw new Error('Choose a market pile outside a pending choice.');
    game.turn.marketFocus = {cardId:command.cardId,sequence};
    return `${game.players.find(player=>player.uid===uid)!.name} browsed ${definition(command.cardId).name}.`;
  }
  if (command.type === 'worship/focused') {
    if (game.turn.choice) throw new Error('Finish the current card choice before opening or returning a worship card.');
    if (command.cardId && !game.sharedEvents.includes(command.cardId)) throw new Error('That worship card is not available at this table.');
    if(command.cardId)game.turn.worshipFocus=command.cardId;else delete game.turn.worshipFocus;
    return `${game.players.find(player=>player.uid===uid)!.name} ${command.cardId?'focused on '+definition(command.cardId).god:'returned the worship card'}.`;
  }
  if (command.type === 'choice/staged') {
    const choice=game.turn.choice;
    if(!choice || choice.id!==command.choiceId || !['trash','discard'].includes(choice.kind) || !Number.isInteger(command.count) || command.count<0 || command.count>choice.max) throw new Error('Choose a valid count for the current hand choice.');
    choice.selectedCount=command.count;
    return `${game.players.find(player=>player.uid===uid)!.name} selected ${command.count} cards to ${choice.kind}.`;
  }
  if (command.type === 'choice/browsed') {
    const choice = game.turn.choice;
    if (!choice || choice.id !== command.choiceId ||
      !(choice.kind==='gain' ? eligibleGains(game, choice.limit!, choice.actionOnly).some(card => card.id === command.cardId)
        : choice.kind==='seek' && game.turn.revealed?.some(card=>card.cardId===command.cardId))) throw new Error('Choose an available pile for the current gain.');
    choice.browsedCardId = command.cardId;
    return `${game.players.find(player => player.uid === uid)!.name} browsed ${definition(command.cardId).name}.`;
  }
  delete game.turn.marketFocus;
  const zones = game.decks[uid], name = game.players.find(player => player.uid === uid)!.name;
  const messages: string[] = [];
  const move = (kind: Movement['kind'], source: string, card?: CardInstance, amount?: number) => game.movements.push({ sequence, index: game.movements.length, uid, kind, source, ...(card ? { card: { ...card } } : {}), ...(amount !== undefined ? { amount } : {}) });
  function transfer(kind: Movement['kind'], source: string, card: CardInstance, from: MoveAnchor, to: MoveAnchor) {
    move(kind, source, card); Object.assign(game.movements.at(-1)!, {from,to});
  }
  function playAction(card: CardInstance, source: string, from: MoveAnchor, free = false) {
    const repeat = consumeDeploy();
    if (!free && !repeat) game.resources.actions--;
    zones.play.push(card);
    transfer('play', source, card, from, {zone:'play',uid});
    const effects:Effect[] = Array.from({length:Math.max(1,repeat)},(_,index)=>[...(repeat>1?[{kind:'resolution' as const,source:card.cardId,card:{...card},number:index+1}]:[]),...actionEffects(card.cardId,variant)]).flat();
    const leader = definition(game.leaders[uid]);
    if (variant !== 'base-game' && !game.turn.leaderUsed && leader.god === definition(card.cardId).god) {
      game.turn.leaderUsed = true; effects.push(...leaderEffects(leader.id,variant));
    }
    game.turn.queue.unshift(...effects);
    messages.push('played '+definition(card.cardId).name+(repeat>1?' ×'+repeat:''));
  }
  function consumeDeploy() {
    const repeat = game.turn.deploy?.shift() ?? 0;
    if (!game.turn.deploy?.length) delete game.turn.deploy;
    return repeat;
  }
  function resolveTreasure(card: CardInstance, source: string, from?: MoveAnchor) {
    const repeat = consumeDeploy(), value = ({obol:1,drachma:2,talent:3}[card.cardId] ?? 0);
    zones.play.push(card);
    if (from) transfer('play',source,card,from,{zone:'play',uid});
    else move('play',source,card);
    for(let i=0;i<Math.max(1,repeat);i++) {
      if(repeat>1)move('resolution',source,card,i+1);
      game.resources.coins+=value;
    }
    return {repeat,coins:value*Math.max(1,repeat)};
  }
  function borrow(card: CardInstance, owner: string, source: string) {
    card.ownerUid = owner;
    messages.push(`borrowed ${definition(card.cardId).name} from ${game.players.find(player=>player.uid===owner)!.name}`);
    if (definition(card.cardId).type === 'Action') playAction(card,source,{zone:'discard',uid:owner},true);
    else {
      const {repeat,coins}=resolveTreasure(card,source,{zone:'discard',uid:owner});
      messages.push(`played ${definition(card.cardId).name}${repeat>1?' ×'+repeat:''}, +${coins} ${coins===1?'Coin':'Coins'}; returns to its owner at cleanup`);
    }
  }
  function takeTop(source: string) {
    if (!zones.deck.length && zones.discard.length) {
      const seat = game.players.findIndex(player => player.uid === uid), count = game.turn.shuffles[uid] ?? 0;
      zones.deck = shuffle(zones.discard, `${game.seed}:reshuffle:${seat}:${count}`); zones.discard = []; game.turn.shuffles[uid] = count + 1;
      move('shuffle', source, undefined, zones.deck.length);
    }
    return zones.deck.shift();
  }
  function draw(amount: number, source: string) {
    let drawn = 0;
    for (let i = 0; i < amount; i++) { const card = takeTop(source); if (!card) break; zones.hand.push(card); move('draw', source, card); drawn++; }
    messages.push(`drew ${drawn} ${drawn === 1 ? 'card' : 'cards'}`);
  }
  function gain(id: string, source: string, topdeck = false) {
    const card = definition(id), remaining = game.supply[id];
    if (!remaining) throw new Error('That supply pile is empty.');
    const copy = card.supply[game.playerCount] - remaining + 1;
    const instance = { id: `supply-${id}-${copy}`, cardId: id, copy };
    game.supply[id]--;
    if (topdeck) zones.deck.unshift(instance); else zones.discard.push(instance);
    move(topdeck ? 'topdeck' : 'gain', source, instance); messages.push(`gained ${card.name} ${topdeck ? 'onto the deck' : 'to discard'}`);
  }
  function resolve() {
    while (game.turn.queue.length && !game.turn.choice) {
      const effect = game.turn.queue.shift()!;
      if (definition(effect.source).type === 'Leader') { move('leader', effect.source); messages.push(`${definition(effect.source).name.split(',')[0]}’s blessing`); }
      if (effect.kind === 'resource') { game.resources[effect.resource] += effect.amount; messages.push(`+${effect.amount} ${effect.resource === 'worship' ? 'Worship' : effect.resource}`); }
      else if (effect.kind === 'resolution') {move('resolution',effect.source,effect.card,effect.number);}
      else if (effect.kind === 'deploy') {
        // Each grant applies to a separate future card, in the order earned.
        (game.turn.deploy ??= []).push(effect.amount);
        messages.push('Deploy '+effect.amount);
      }
      else if (effect.kind === 'echo' || effect.kind === 'bind') {
        if(effect.amount>1)game.turn.queue.unshift({...effect,amount:effect.amount-1});
        const choice:Choice={id:`${sequence}:${game.movements.length}:${game.turn.queue.length}:${effect.kind}`,kind:effect.kind,source:effect.source,min:0,max:1};
        if(effectOptions(game,uid,choice).length)game.turn.choice=choice;
        else {
          const opponents=game.players.filter(player=>player.uid!==uid);
          const single=opponents.length===1?opponents[0]:undefined;
          const notice=effect.kind==='echo'
            ? single && game.decks[single.uid].discard.length
              ? `${single.name}’s discard has no Actions. It is not empty, so you cannot reveal from their deck.`
              : 'No Action to borrow. A deck reveal requires an empty opponent discard and a card left in that deck.'
            : 'No Territory in an opponent’s discard to topdeck.';
          messages.push(notice);
          move('notice',effect.source);
          game.movements.at(-1)!.notice=notice;
        }
      }
      else if (effect.kind === 'seek') {
        const revealed:CardInstance[]=[];
        const batch=`${sequence}:${game.movements.length}:seek-reveal`;
        for(let i=0;i<effect.amount;i++){const card=takeTop(effect.source);if(!card)break;revealed.push(card);move('reveal',effect.source,card);game.movements.at(-1)!.batch=batch;}
        game.turn.revealed=revealed;
        if(revealed.length)game.turn.choice={id:`${sequence}:${game.movements.length}:seek`,kind:'seek',source:effect.source,min:0,max:1,...(effect.filter?{filter:effect.filter}:{})};
      }
      else if (effect.kind === 'shield') {
        if(zones.hand.some(card=>definition(card.cardId).type==='Territory'))game.turn.choice={id:`${sequence}:${game.movements.length}:shield`,kind:'discard',source:effect.source,min:0,max:1,filter:'Territory',shield:true};
      }
      else if (effect.kind === 'draw') draw(effect.amount, effect.source);
      else if (effect.kind === 'reveal') {
        const card = takeTop(effect.source);
        if (!card) { messages.push('no card to reveal'); continue; }
        move('reveal', effect.source, card);
        if (definition(card.cardId).type === 'Territory') { zones.discard.push(card); game.resources.coins += 2; move('discard', effect.source, card); messages.push(`revealed ${definition(card.cardId).name} to discard, +2 coins`); }
        else { zones.deck.unshift(card); move('topdeck', effect.source, card); messages.push(`revealed ${definition(card.cardId).name} and returned it to the deck`); }
      } else if (effect.kind === 'gain') {
        if (effect.cardId) {
          if (game.supply[effect.cardId]) gain(effect.cardId, effect.source, effect.topdeck);
          else messages.push(`${definition(effect.cardId).name} pile is empty`);
          continue;
        }
        if (!eligibleGains(game, effect.limit, effect.actionOnly).length) { messages.push('no eligible card to gain'); continue; }
        game.turn.choice = { id: `${sequence}:${game.turn.queue.length}:gain`, kind: 'gain', source: effect.source, min: effect.optional ? 0 : 1, max: 1, limit: effect.limit, ...(effect.actionOnly ? { actionOnly: true } : {}), ...(effect.topdeck ? { topdeck: true } : {}) };
      } else if (effect.kind === 'trash' || effect.kind === 'discard') {
        const max = Math.min(effect.amount, zones.hand.length);
        if (!max) {
          messages.push(`no cards to ${effect.kind}`);
          if (effect.offering === 'sum') game.turn.queue.unshift({ kind: 'gain', source: effect.source, limit: 0, optional: true });
          continue;
        }
        game.turn.choice = { id: `${sequence}:${game.turn.queue.length}:${effect.kind}`, kind: effect.kind, source: effect.source, min: effect.kind === 'discard' ? max : 0, max, ...(effect.forge ? { forge: true } : {}), ...(effect.offering ? { offering: effect.offering } : {}) };
      }
    }
  }
  if (command.type !== 'choice/resolved' && game.turn.choice) throw new Error('Finish the current choice first.');
  switch (command.type) {
    case 'action/played': {
      if (!canPlayAction(game, uid, command.instanceId)) throw new Error('Choose an Action in your hand while you have an Action remaining.');
      const index = zones.hand.findIndex(card => card.id === command.instanceId), card = zones.hand.splice(index, 1)[0];
      playAction(card,card.cardId,{zone:'hand',uid});
      resolve(); break;
    }
    case 'god/worshipped': {
      if (variant === 'base-game') throw new Error('Worship is disabled in the base-game trial.');
      const reason = worshipReason(game, uid, command.cardId);
      if (reason) throw new Error(reason);
      const event = definition(command.cardId), devotion = devotionCards(game, uid, event.id).length;
      game.resources.worship--; game.resources.coins -= event.cost!;
      move('worship', event.id, undefined, devotion);
      messages.push(`worshipped ${event.god} · ${devotion >= 2 ? 'Favored' : 'Standard'}`);
      game.turn.queue = worshipEffects(event.id, devotion >= 2); resolve(); break;
    }
    case 'choice/resolved': {
      const choice = game.turn.choice;
      if (!choice || command.choiceId !== choice.id || !Array.isArray(command.targets) || command.targets.some(id => typeof id !== 'string') || new Set(command.targets).size !== command.targets.length || command.targets.length < choice.min || command.targets.length > choice.max) throw new Error('Choose the required cards for this effect.');
      if (isExpansionChoice(choice)) {
        const options=effectOptions(game,uid,choice);
        if(command.targets.some(id=>!options.some(option=>option.id===id)))throw new Error('Choose an eligible public card.');
        const selected=options.find(option=>option.id===command.targets[0]);
        if(choice.kind==='seek'){
          for(const card of game.turn.revealed??[]){
            const keep=card.id===selected?.id;
            (keep?zones.hand:zones.discard).push(card);
            transfer(keep?'draw':'discard',choice.source,card,{zone:'reveal',uid},{zone:keep?'hand':'discard',uid});
            if(!keep)game.movements.at(-1)!.batch=choice.id+':discard';
          }
          delete game.turn.revealed;
        }else if(selected){
          const opponent=game.decks[selected.uid];
          if(choice.kind==='bind'){
            const card=opponent.discard.splice(opponent.discard.findIndex(card=>card.id===selected.id),1)[0];
            opponent.deck.unshift(card);
            transfer('topdeck',choice.source,card,{zone:'discard',uid:selected.uid},{zone:'deck',uid:selected.uid});
            if(choice.source==='stillness-of-the-underworld'){
              const coins=definition(card.cardId).vp??0;game.resources.coins+=coins;
              messages.push(`+${coins} ${coins===1?'Coin':'Coins'} from binding ${definition(card.cardId).name}`);
            }
          }else{
            let card=selected.card;
            if(!card){
              card=opponent.deck.shift()!;
              messages.push(`${definition(choice.source).name}: empty discard — revealed ${definition(card.cardId).name} from ${game.players.find(player=>player.uid===selected.uid)!.name}’s deck`);
              opponent.discard.push(card);
              transfer('reveal',choice.source,card,{zone:'deck',uid:selected.uid},{zone:'reveal',uid});
              transfer('discard',choice.source,card,{zone:'reveal',uid},{zone:'discard',uid:selected.uid});
            }
            if(['Action','Treasure'].includes(definition(card.cardId).type)){
              opponent.discard.splice(opponent.discard.findIndex(item=>item.id===card!.id),1);
              borrow(card,selected.uid,choice.source);
            }else messages.push(`${definition(card.cardId).name} is a Territory: no effect; left in its owner’s discard`);
          }
        } else messages.push(`declined ${choice.kind==='echo'?'Echo':'Bind'} from ${definition(choice.source).name}`);
      } else if (choice.kind === 'gain') {
        if (command.targets.length && !eligibleGains(game, choice.limit!, choice.actionOnly).some(card => card.id === command.targets[0])) throw new Error('Choose an available card within the cost limit.');
        if (command.targets.length) gain(command.targets[0], choice.source, choice.topdeck);
        else messages.push('chose not to gain');
      } else {
        if (command.targets.some(id => !effectOptions(game,uid,choice).some(option => option.id === id))) throw new Error('Choose cards from your hand.');
        const chosen = command.targets.map(id => zones.hand.find(card => card.id === id)!);
        zones.hand = zones.hand.filter(card => !command.targets.includes(card.id));
        for (const card of chosen) { (choice.kind === 'trash' ? game.trash : zones.discard).push(card); move(choice.kind as 'trash'|'discard', choice.source, card); }
        messages.push(chosen.length ? `${choice.kind === 'trash' ? 'trashed' : 'discarded'} ${chosen.map(card => definition(card.cardId).name).join(', ')}` : 'trashed no cards');
        if (choice.shield && chosen.length) game.turn.queue.unshift({kind:'draw',amount:1,source:choice.source});
        if (choice.offering === 'sum') game.turn.queue.unshift({ kind: 'gain', source: choice.source, limit: chosen.reduce((sum, card) => sum + definition(card.cardId).cost!, 0), optional: true });
        else if (choice.offering && chosen.length) game.turn.queue.unshift({ kind: 'gain', source: choice.source, limit: definition(chosen[0].cardId).cost! + choice.offering });
        if (choice.forge && chosen.length) game.turn.queue.unshift({ kind: 'gain', source: choice.source, limit: definition(chosen[0].cardId).cost! + 2 });
      }
      game.turn.choice = null; resolve(); break;
    }
    // Phase changes, payment and cleanup are ordinary replayable commands.
    case 'territory/deployed': {
      if (!canDeployTerritory(game, uid, command.instanceId)) throw new Error('Deploy a Territory from your hand with a pending Deploy grant.');
      const card = zones.hand.splice(zones.hand.findIndex(card => card.id === command.instanceId), 1)[0];
      const repeat = consumeDeploy();
      zones.play.push(card);
      transfer('play', card.cardId, card, {zone:'hand',uid}, {zone:'play',uid});
      for (let i=0;i<repeat;i++) game.turn.queue.push(...(repeat>1?[{kind:'resolution' as const,source:card.cardId,card:{...card},number:i+1}]:[]), {kind:'draw',amount:1,source:card.cardId});
      messages.push(`deployed ${definition(card.cardId).name}${repeat>1?' ×'+repeat:''}`);
      resolve(); break;
    }
    case 'phase/advanced': {
      if (command.automatic !== undefined && typeof command.automatic !== 'boolean') throw new Error('Invalid automatic transition.');
      if (command.automatic && (game.turn.phase !== 'actions' || zones.hand.some(card => canPlayAction(game, uid, card.id) || canDeployCard(game, uid, card.id)))) throw new Error('Automatic Treasure mode requires no playable Actions or Deploy targets.');
      if (game.turn.phase === 'buys') throw new Error('You are already in the Buy phase.');
      game.turn.phase = game.turn.phase === 'actions' ? 'treasures' : 'buys'; messages.push(`entered the ${game.turn.phase === 'treasures' ? 'Treasure' : 'Buy'} phase`); break;
    }
    case 'treasures/played': {
      const treasures = zones.hand.filter(card => definition(card.cardId).type === 'Treasure');
      if (!treasurePhase(game) || !treasures.length) throw new Error('There are no Treasures to play.');
      for (const card of treasures) {
        zones.hand.splice(zones.hand.findIndex(item => item.id === card.id), 1);
        const {repeat,coins}=resolveTreasure(card,card.cardId);
        if(!repeat && game.turn.phase!=='buys')game.turn.phase='treasures';
        messages.push(`played ${definition(card.cardId).name}${repeat>1?' ×'+repeat:''}, +${coins} coins`);
      }
      break;
    }
    case 'treasure/played': {
      const index = zones.hand.findIndex(card => card.id === command.instanceId);
      if (!treasurePhase(game) || index < 0 || definition(zones.hand[index].cardId).type !== 'Treasure') throw new Error('Play a Treasure from your hand in the Treasure phase.');
      const card = zones.hand.splice(index, 1)[0], {repeat,coins}=resolveTreasure(card,card.cardId);
      if(!repeat && game.turn.phase!=='buys')game.turn.phase = 'treasures';
      messages.push(`played ${definition(card.cardId).name}${repeat>1?' ×'+repeat:''}, +${coins} coins`); break;
    }
    case 'card/bought': {
      const card = definition(command.cardId);
      if (card.cost === null || purchaseReason(game, uid, card.id)) throw new Error('That purchase is not available.');
      // Purchase and phase transition are one replayable command, including retry recovery.
      game.turn.phase = 'buys';
      game.resources.buys--; game.resources.coins -= card.cost; gain(card.id, card.id); break;
    }
    case 'turn/ended': {
      delete game.turn.worshipFocus;
      if (!['treasures', 'buys'].includes(game.turn.phase)) throw new Error('Finish the Action phase first.');
      delete game.turn.deploy;
      for(const card of zones.play.filter(card=>card.ownerUid)){
        const owner=card.ownerUid!; delete card.ownerUid;
        game.decks[owner].discard.push(card);
        transfer('discard',card.cardId,card,{zone:'play',uid},{zone:'discard',uid:owner});
        zones.play=zones.play.filter(item=>item.id!==card.id);
      }
      zones.discard.push(...zones.hand, ...zones.play); zones.hand = []; zones.play = []; draw(5, game.leaders[uid]);
      game.turn.turns[uid] = (game.turn.turns[uid] ?? 0) + 1;
      game.resources = { actions: 1, coins: 0, buys: 1, worship: variant === 'base-game' ? 0 : 1 }; game.turn.leaderUsed = false;
      const triggered = game.supply.acropolis === 0 || Object.values(game.supply).filter(count => count === 0).length >= 3;
      if (game.turn.equalTurns && triggered && !game.turn.finalRound) { game.turn.finalRound = true; game.turn.endTriggeredBy = uid; }
      if ((triggered || game.turn.finalRound) && (!game.turn.equalTurns || game.turn.index === game.turnOrder.length - 1)) {game.turn.phase = 'finished';game.resources={actions:0,coins:0,buys:0,worship:0};}
      else { game.turn.index = (game.turn.index + 1) % game.turnOrder.length; game.turn.number++; game.turn.phase = 'actions'; }
      messages.push('ended the turn'); break;
    }
    default: throw new Error('Unknown play command.');
  }
  return `${name} ${messages.join('; ')}.`;
}
