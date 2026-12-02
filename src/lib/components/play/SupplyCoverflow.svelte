<script lang="ts">
  import { onMount, onDestroy, tick, untrack } from 'svelte';
  import DialogFrame from '../DialogFrame.svelte';
  import CardFace from '../CardFace.svelte';
  import GameButton from '../GameButton.svelte';
  import { type SetupState } from '$lib/game/setup';
  import { activePlayer, definition, purchaseReason, canPlayAction } from '$lib/game/actions';
  import type { GameCommand } from '$lib/backend/setup-repository';
  import { cardGesture } from './card-gesture';
  import { coverflowLayout } from './coverflow-layout';
  import { marketGridLayout } from './market-grid-layout';
  import { motionDuration } from './motion';
  let {marketLayout=$bindable('coverflow'),game,uid,ready,visible,inspect,onDialog,command,sharedCardWidth,selection,followAffordable=true,motionRate=1,rotation=0,warnOnActions=true,sharedBrowsing=false}:{marketLayout?:'coverflow'|'grid';sharedBrowsing?:boolean;rotation?:number;warnOnActions?:boolean;selection?:{options:{id:string;cardId:string;copy:number}[];selected:string[];choose:(id:string)=>void;kind:string;choiceId:string;browsedCardId?:string;readOnly?:boolean};followAffordable?:boolean;motionRate?:number;game:SetupState;sharedCardWidth?:number;uid:string;ready:boolean;visible:boolean;inspect:(id:string)=>void;onDialog:(open:boolean)=>void;command:(command:GameCommand)=>Promise<void>}=$props();
  const piles=$derived(selection ? selection.options : Object.entries(game.supply).map(([id,count])=>({id,count,cardId:id,copy:1})).sort((a,b)=>(definition(a.id).cost??0)-(definition(b.id).cost??0)||a.id.localeCompare(b.id)));
  const viewingUid=$derived(sharedBrowsing?activePlayer(game):uid);
  const observer=$derived(sharedBrowsing&&viewingUid!==uid);
  const affordable=$derived(selection ? (selection.kind==='gain' ? piles.length-1 : 0) : piles.findLastIndex(pile=>!purchaseReason(game,viewingUid,pile.id)));
  let target=$state(untrack(()=>Math.max(0,affordable))),position=$state(untrack(()=>target));
  let viewportWidth=$state(1200);
  let width=$state(600),height=$state(200),reduced=$state(true),dragged=false,dragging=$state(false);
  const cardWidth=$derived(sharedCardWidth??Math.max(28,Math.min((height-2)/1.4,(width-24)/2.4)));
  // Keep room for both folded stacks; use surplus width for up to five flat cards.
  const grid=$derived(marketGridLayout(piles.length,width,height,viewportWidth<700?cardWidth:0));
  const faceCapacity=$derived(Math.max(1,Math.min(5,Math.floor((width-16-cardWidth*2.6)/(cardWidth*1.055)))));
  // At the cheapest end, keep the affordable card on the right edge rather
  // than filling the row with more expensive cards the player cannot buy.
  const faces=$derived(Math.min(faceCapacity,Math.max(1,Math.floor(target)+1)));
  const layout=$derived(coverflowLayout(piles.length,position,width,cardWidth,faces));
  function faceUp(index:number){return index>=Math.round(target)-faces+1&&index<=Math.round(target);}
  const centered=$derived(piles[Math.round(target)]);
  const playable=$derived(game.decks[uid].hand.filter(card=>canPlayAction(game,uid,card.id)));
  let notice=$state(''),pending=$state(''),warning=$state<HTMLDialogElement>();
  const reason=$derived(selection ? `Choose cards to ${selection.kind}` : notice||(centered ? purchaseReason(game,uid,centered.id) : '')||(affordable>=0?`Affordable through ${definition(piles[affordable].id).name}`:''));
  const moving=$derived(marketLayout==='coverflow' && (position!==target || dragging));
  let focusSettled=$state<(()=>void)>();
  // Scripted gains wait for the same speed-controlled glide as ordinary browsing.
  export async function centerPile(cardId:string){
    const index=piles.findIndex(pile=>pile.id===cardId);if(index<0)return;
    if(marketLayout==='grid'){target=index;position=index;followed={key:optionKey,affordable};await tick();return;}
    focusSettled?.();
    // This public gain owns the destination, including affordability changes
    // deferred until its flight lands. Do not replay that older auto-focus afterward.
    followed={key:optionKey,affordable};
    await new Promise<void>(resolve=>{focusSettled=resolve;target=index;});
    await tick();
  }
  $effect(()=>{if(focusSettled && position===target&&!dragging)untrack(()=>{const resolve=focusSettled;focusSettled=undefined;resolve?.();});});
  onDestroy(()=>focusSettled?.());
  const optionKey=$derived(selection ? selection.choiceId+':'+selection.options.map(card=>card.id).join(',') : 'supply');
  let followed=untrack(()=>({key:optionKey,affordable}));
  $effect(()=>{
    const key=optionKey;
    if(!selection && !followAffordable)return;
    // Completion releases a pending affordability change; it must not reset a
    // manually browsed card after a command that leaves affordability unchanged.
    if(key!==followed.key || affordable!==followed.affordable){
      target=Math.max(0,affordable>=0?affordable:untrack(()=>Math.min(piles.length-1,target)));notice='';
    }
    followed={key,affordable};
  });
  $effect(()=>{
    const end=target, snap=reduced||!visible||marketLayout==='grid';
    if(dragging)return;
    if(snap){position=end;return;}
    let previous=performance.now(),elapsed=0;
    const from=untrack(()=>position);
    let frame=0;
    // Keep the prototype's exponential ease, but finish in one glide at the shared preview speed.
    // A fractional tail must not leave purchases busy on a slower renderer.
    function animate(now:number){elapsed+=(now-previous)*untrack(()=>motionRate);previous=now;const progress=Math.min(1,elapsed/motionDuration(520));position=progress===1?end:from+(end-from)*(1-Math.exp(-5*progress))/(1-Math.exp(-5));if(position!==end)frame=requestAnimationFrame(animate);}
    frame=requestAnimationFrame(animate);return()=>cancelAnimationFrame(frame);
  });
  onMount(()=>{const viewport=()=>viewportWidth=window.innerWidth;viewport();window.addEventListener('resize',viewport);const media=matchMedia('(prefers-reduced-motion: reduce)'),update=()=>{reduced=media.matches;};update();media.addEventListener('change',update);return()=>{media.removeEventListener('change',update);window.removeEventListener('resize',viewport);};});
  let queuedBrowse=$state<{choiceId?:string;cardId:string}>(), sendingBrowse=$state(false);
  // Commit discrete navigation destinations, never per-frame animation positions.
  // Coalesce rapid gestures while a command is in flight; send the final intent once ready.
  $effect(()=>{
    const next=queuedBrowse;
    if(!next || sendingBrowse || !ready)return;
    queuedBrowse=undefined;
    if(observer || selection?.readOnly || selection?.choiceId!==next.choiceId)return;
    sendingBrowse=true;
    void command(next.choiceId?{type:'choice/browsed',choiceId:next.choiceId,cardId:next.cardId}:{type:'market/browsed',cardId:next.cardId}).finally(()=>{sendingBrowse=false;});
  });
  $effect(()=>{
    const focus=sharedBrowsing?game.turn.marketFocus:undefined;
    const id=selection?.browsedCardId??focus?.cardId;
    if(!id || sendingBrowse || queuedBrowse)return;
    const index=piles.findIndex(pile=>pile.id===id);
    if(index>=0)target=index;
  });
  function move(index:number){
    if(selection?.readOnly||focusSettled)return;
    target=Math.max(0,Math.min(piles.length-1,index));notice='';
    const cardId=piles[Math.round(target)]?.id;
    if(selection?.kind==='gain' && cardId && (sendingBrowse || queuedBrowse || cardId!==(selection.browsedCardId ?? piles.at(-1)?.id)))queuedBrowse={choiceId:selection.choiceId,cardId};
    else if(sharedBrowsing&&!observer&&!selection&&cardId)queuedBrowse={cardId};
  }
  async function buy(id:string){
    if(!ready || selection?.readOnly || sendingBrowse || queuedBrowse)return;
    if(selection){selection.choose(id);return;}
    const blocked=purchaseReason(game,uid,id);if(blocked){notice=blocked;return;}
    if(warnOnActions&&playable.length){pending=id;onDialog(true);await tick();warning!.showModal();return;}
    await command({type:'card/bought',cardId:id});
  }
  function dismiss(){warning?.close();pending='';onDialog(false);}
  async function confirm(){const id=pending;dismiss();if(ready&&!purchaseReason(game,uid,id))await command({type:'card/bought',cardId:id});}
  function activate(index:number){
    if(dragged || selection?.readOnly)return;
    const right=Math.round(target),left=right-faces+1;
    if(index<left){move(index+faces-1);return;}
    if(index>right){move(index);return;}
    if(!moving)void buy(piles[index].id);
  }
  function gridKey(event:KeyboardEvent,index:number) {
    const steps:Record<string,number>={ArrowLeft:-1,ArrowRight:1,ArrowUp:-grid.columns,ArrowDown:grid.columns,Home:-index,End:piles.length-1-index};
    if(steps[event.key]===undefined)return;
    event.preventDefault();
    const buttons=(event.currentTarget as HTMLElement).closest('.market-grid')!.querySelectorAll<HTMLButtonElement>('.buy-card');
    buttons[Math.max(0,Math.min(piles.length-1,index+steps[event.key]))]?.focus();
  }
  function pointerAxis(event:PointerEvent){const angle=rotation*Math.PI/180;return event.clientX*Math.cos(angle)+event.clientY*Math.sin(angle);}
  let pointer:number|undefined,startX=0,startPosition=0,lastWheel=0;
  function down(event:PointerEvent){if(event.button!==0 || selection?.readOnly || focusSettled)return;pointer=event.pointerId;startX=pointerAxis(event);startPosition=position;dragged=false;((event.target as HTMLElement).closest('button')??event.currentTarget as HTMLElement).setPointerCapture(event.pointerId);}
  function drag(event:PointerEvent){if(event.pointerId!==pointer)return;const delta=pointerAxis(event)-startX;if(Math.abs(delta)>10)dragged=true;if(dragged){dragging=true;position=Math.max(0,Math.min(piles.length-1,startPosition-delta/(cardWidth*1.055)));target=position;}}
  function up(event:PointerEvent){if(event.pointerId!==pointer)return;pointer=undefined;const wasDragging=dragging;dragging=false;if(wasDragging)move(Math.round(position));}
  function wheel(event:WheelEvent){event.preventDefault();if(Math.abs(event.deltaX)+Math.abs(event.deltaY)<4||performance.now()-lastWheel<110)return;lastWheel=performance.now();move(Math.round(target)+Math.sign(event.deltaX||event.deltaY));}
  function key(event:KeyboardEvent){dragged=false;if(!['ArrowLeft','ArrowRight','Home','End'].includes(event.key))return;event.preventDefault();move(event.key==='Home'?0:event.key==='End'?piles.length-1:Math.round(target)+(event.key==='ArrowRight'?1:-1));}
</script>
<section class="supply-coverflow" class:moving class:grid-mode={marketLayout==='grid'} aria-label="Supply" aria-busy={moving || sendingBrowse || !!queuedBrowse} data-layout={marketLayout} data-face-up-count={marketLayout==='grid'?piles.length:faces} bind:clientWidth={width} bind:clientHeight={height} style={`--card-width:${cardWidth}px;--grid-card-width:${grid.cardWidth}px;--preview-card-width:${Math.max(cardWidth,grid.cardWidth)}px;--grid-columns:${grid.columns};--grid-rows:${grid.rows};--preview-duration:${motionDuration(240)}ms`}>
  {#if marketLayout==='grid'}
    <section class="market-grid" aria-label="Supply piles" data-rows={grid.rows}>
      {#each piles as pile,index (pile.id)}
        <div class="grid-slot">
          <div class="grid-reveal">
            <div data-motion-angle={rotation} data-motion-zone="supply" data-motion-pile={pile.id} class="supply-face" class:unavailable={!selection && !!purchaseReason(game,viewingUid,pile.id)} class:selected={selection?.selected.includes(pile.id)}>
              <CardFace card={definition(pile.cardId)} copy={pile.copy} players={game.playerCount}/>
              {#if selection?.selected.includes(pile.id)}<span class="selection-badge" aria-hidden="true">✓ Selected</span>{/if}
            </div>
            {#if !selection || selection.kind==='gain'}<span class="pile-count" id={`pile-count-${pile.id}`} aria-label={`${definition(pile.id).name}: ${game.supply[pile.id]} remaining`}>{game.supply[pile.id]}</span>{/if}
            <button class="buy-card" aria-describedby={!selection || selection.kind==='gain' ? `supply-help pile-count-${pile.id}` : 'supply-help'} data-supply-id={pile.id} data-centered={index===Math.round(target)} data-face-up="true" data-public-zone="supply" data-public-card={pile.id} aria-label={`${selection?'Select':'Buy'} ${definition(pile.cardId).name}`} aria-disabled={!ready||selection?.readOnly||(!selection && !!purchaseReason(game,viewingUid,pile.id))} aria-pressed={selection ? selection.selected.includes(pile.id) : undefined} onkeydown={event=>gridKey(event,index)} onfocus={()=>notice=selection?'':purchaseReason(game,viewingUid,pile.id)} use:cardGesture={{activate:()=>{void buy(pile.id);},inspect:()=>inspect(pile.cardId)}}></button>
          </div>
        </div>
      {/each}
    </section>
  {:else}
  <section class="coverflow" aria-label="Supply piles" onwheel={wheel} onpointerdown={down} onpointermove={drag} onpointerup={up} onpointercancel={up}>
    {#each piles as pile,index (pile.id)}
      <div data-motion-angle={rotation} data-motion-zone="supply" data-motion-pile={pile.id} class="supply-face" class:unavailable={!selection && !!purchaseReason(game,viewingUid,pile.id)} class:selected={selection?.selected.includes(pile.id)} style:transform={layout[index].transform} style:z-index={layout[index].z}><CardFace card={definition(pile.cardId)} copy={pile.copy} players={game.playerCount}/>{#if !selection || selection.kind==='gain'}<span class="pile-count" id={`pile-count-${pile.id}`} aria-label={`${definition(pile.id).name}: ${game.supply[pile.id]} remaining`}>{game.supply[pile.id]}</span>{/if}{#if selection?.selected.includes(pile.id)}<span class="selection-badge" aria-hidden="true">✓ Selected</span>{/if}</div>
      <button class="buy-card" aria-describedby={!selection || selection.kind==='gain' ? `supply-help pile-count-${pile.id}` : 'supply-help'} data-supply-id={pile.id} data-centered={index===Math.round(target)} data-face-up={faceUp(index)} data-public-zone="supply" data-public-card={pile.id} aria-label={`${faceUp(index)?selection?'Select':'Buy':'Center'} ${definition(pile.cardId).name}`} aria-disabled={faceUp(index)&&(!ready||selection?.readOnly||(!selection && !!purchaseReason(game,viewingUid,pile.id)))} style:left={`${layout[index].hitLeft}px`} style:width={`${layout[index].hitWidth}px`} style:z-index={1100+index} onkeydown={key} aria-pressed={selection ? selection.selected.includes(pile.id) : undefined} onfocus={()=>notice=selection ? '' : purchaseReason(game,viewingUid,pile.id)} use:cardGesture={{activate:()=>activate(index),inspect:()=>inspect(pile.cardId)}}></button>
    {/each}
  </section>
  {/if}
  <span id="supply-help" class="sr-only">{marketLayout==='grid'?'Hover or focus a card to reveal its full face. Tap a card to':'Scroll or drag to browse. Tap a stacked card to bring it forward; tap a face-up card to'} {selection ? 'select it' : 'buy' }. Right-click, hold, or press Shift+F10 to inspect.</span>
  <p class="reason sr-only" aria-live="polite">{reason}</p>
</section>
<dialog bind:this={warning} class="warning framed-dialog" aria-label="Skip playable Actions?" oncancel={event=>{event.preventDefault();dismiss();}} data-e2e-layout>
  <DialogFrame/><h2>Skip playable Actions?</h2><p>You can still play {playable.map(card=>definition(card.cardId).name).join(', ')}.</p><GameButton primary onclick={confirm} disabled={!ready}>Buy {pending?definition(pending).name:''} now</GameButton><GameButton onclick={dismiss}>Keep playing</GameButton>
</dialog>
<style>
  .supply-coverflow{width:100%;height:100%;position:relative;color:#f4dfb2;isolation:isolate;}
  .coverflow{position:absolute;inset:0;perspective:1400px;touch-action:pan-y;user-select:none;}
  .supply-face{position:absolute;top:0;left:calc(50% - var(--card-width)/2);width:var(--card-width);pointer-events:none;backface-visibility:hidden;}
  /* Release the transform hint at rest so faces rasterize at their final perspective. */
  .supply-coverflow.moving .supply-face{will-change:transform;}
  .pile-count{position:absolute;left:3%;bottom:3%;z-index:5;min-width:1.65em;height:1.65em;padding:0 .25em;display:grid;place-items:center;border:1px solid #d8b772;border-radius:50%;background:#071321f2;color:#ffedbd;font-size:clamp(11px,calc(var(--card-width)*.12),30px);font-weight:700;line-height:1;box-shadow:0 1px 3px #0009;}
  .selection-badge{position:absolute;right:3%;bottom:3%;z-index:5;padding:.3em .45em;border:1px solid #ffdf87;border-radius:6px;background:#173b29;color:#fff1bd;font-size:clamp(11px,calc(var(--card-width)*.075),22px);font-weight:700;line-height:1.2;white-space:nowrap;}
  /* Flat cards retain depth; stacked faces do not need separate blur passes. */
  .supply-face:not(:has(+ .buy-card[data-face-up=true])) :global(.card){filter:none;}
  /* Dim the artwork without revealing the table or cards behind it. */
  .unavailable :global(.card){filter:brightness(.65) saturate(.55)!important;}
  .selected{filter:drop-shadow(0 0 8px #ffdc84);}
  .buy-card{position:absolute;top:calc(var(--card-width)*.18);height:calc(var(--card-width)*1.02);border:0;padding:0;background:none;cursor:pointer;min-width:0;}
  .supply-coverflow:has(.buy-card:hover) .buy-card:focus-visible{outline:none;}
  .buy-card:focus-visible{outline:2px solid #ffdc84;outline-offset:0;}
  .supply-face:has(+ .buy-card[data-face-up=true]:hover),.supply-coverflow:not(:has(.buy-card:hover)) .supply-face:has(+ .buy-card:focus-visible){filter:drop-shadow(0 0 5px #e6bd6a);}

  .market-grid{position:absolute;inset:0;display:grid;grid-template-columns:repeat(var(--grid-columns),var(--grid-card-width));grid-template-rows:repeat(var(--grid-rows),minmax(0,1fr));gap:4px 3px;justify-content:center;align-items:start;padding:2px;}
  .grid-slot{position:relative;width:var(--grid-card-width);height:calc(var(--grid-card-width)*.7);min-width:0;z-index:1;}
  .grid-reveal{position:absolute;top:0;left:50%;width:var(--grid-card-width);height:calc(var(--grid-card-width)*.7);overflow:hidden;transform:translateX(-50%);transform-origin:50% 0;transition:height var(--preview-duration) cubic-bezier(.2,.8,.2,1),width var(--preview-duration) cubic-bezier(.2,.8,.2,1);}
  .grid-slot:hover,.market-grid:not(:has(.grid-slot:hover)) .grid-slot:focus-within{z-index:2000;}
  .grid-slot:hover .grid-reveal,.market-grid:not(:has(.grid-slot:hover)) .grid-slot:focus-within .grid-reveal{width:var(--preview-card-width);height:calc(var(--preview-card-width)*1.4);filter:drop-shadow(0 8px 12px #000b);}
  .market-grid .supply-face{left:0;top:0;width:100%;}
  .market-grid .buy-card{inset:0;width:100%;height:100%;}
  .market-grid .pile-count{pointer-events:none;font-size:clamp(8px,calc(var(--grid-card-width)*.12),20px);}
  .market-grid .selection-badge{top:3%;bottom:auto;}
  .market-grid .buy-card:focus-visible{outline-offset:-3px;}
  @media(prefers-reduced-motion:reduce){.grid-reveal{transition:none;}}
  .warning{width:min(520px,92vw);max-height:94svh;border:0;background:#071321;color:#f4dfb2;text-align:center;padding:55px 38px 40px;--control-height:48px;--control-font:22px;}.warning h2{font:600 28px 'Cormorant Garamond',serif;margin:0 0 18px;}.warning p{margin:20px 0;}.warning :global(button){margin-top:10px;}dialog::backdrop{background:#020811bb;}
</style>
