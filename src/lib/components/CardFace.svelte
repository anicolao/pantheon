<script lang="ts">
  import { auditCardFit } from '$lib/layout/card-fit';
  import { fitCardTitle } from '$lib/layout/card-title';
  import { base } from '$app/paths';
  import type { Snippet } from 'svelte';
  import { godSymbols, type God, type CardFaceDefinition } from '$lib/game/types';
  import { cardFormat, cardSerial, copyCount, type PlayerCount } from '$lib/game/presentation';
  import ResourceIcon from './ResourceIcon.svelte';
  import VictoryCounter from './play/VictoryCounter.svelte';
  import RuleText from './RuleText.svelte';

  let { card, players = 2, copy = 1, points, rules, symbol, accent }: { card: CardFaceDefinition; players?: PlayerCount; copy?: number; points?: number; rules?: Snippet<[string]>; symbol?: string; accent?: string } = $props();
  const format = $derived(cardFormat(card));
  const total = $derived(copyCount(card, players));
  const serial = $derived(cardSerial(card, copy));
</script>

<article use:auditCardFit class="card" style:--god={accent} data-card-id={card.id} data-format={format} data-god={card.god} data-type={card.type} data-serial={serial} aria-label={`${card.name}, ${card.god} ${card.type}, copy ${copy} of ${total}`}>
  <!-- Layer 0: illustration. Layer 1: separate colored substrates behind tag windows. -->
  <img class="illustration" data-layer="illustration" src={`${base}/assets/cards/${card.art}.webp`} alt={card.artDescription} draggable="false" />
  <div class="title-substrate" aria-hidden="true"></div>
  <div class="tag-substrate god-substrate" aria-hidden="true"></div>
  <div class="tag-substrate type-substrate" aria-hidden="true"></div>
  <!-- Layer 2: opaque sculpted chassis, with genuine alpha windows. -->
  <img class="frame" data-layer="frame" src={`${base}/assets/frames/frame-${format}-legibility-v2.webp`} alt="" aria-hidden="true" draggable="false" />
  <!-- The title sits below the frame and is visible through its title window. -->
  <header class="card-title" data-fit="title"><h3 use:fitCardTitle>{card.name}</h3></header>
  {#if card.cost !== null}
    <div class="cost" data-fit="cost"><ResourceIcon resource="coins" value={card.cost} label={`${card.cost} Coins${card.type === 'Event' ? ' and 1 Worship to worship' : card.uniqueStartingCard ? '; starting card, not for sale' : ' to buy'}`} /></div>
  {/if}
  {#if card.type === 'Leader'}<div class="leader-points" data-fit="points"><VictoryCounter points={points ?? 0} /></div>{/if}
  <div class="tag-label god-label" data-fit="god"><span aria-hidden="true">{symbol ?? godSymbols[card.god as God]}</span> {card.god}</div>
  <div class="tag-label type-label" data-fit="type">{card.type}</div>
  <div class="rules" class:long={Math.max(card.effect.length, card.favored?.length ?? 0) > 120} data-fit="rules">
    {#if card.type === 'Event'}
      <div><h4>Standard</h4>{#if rules}{@render rules(card.effect)}{:else}<RuleText text={card.effect} />{/if}</div>
      <div class="favored"><h4>Favored · 2+ Devotion</h4>{#if rules}{@render rules(card.favored!)}{:else}<RuleText text={card.favored!} />{/if}</div>
    {:else if card.type === 'Leader'}
      <div><h4>Bloodline · once per turn</h4>{#if rules}{@render rules(card.effect)}{:else}<RuleText text={card.effect} />{/if}</div>
    {:else if card.type === 'Territory'}
      <div class="victory-value"><ResourceIcon resource="victory" value={card.vp} /></div>
    {:else}
      {#if rules}{@render rules(card.effect)}{:else}<RuleText text={card.effect} />{/if}
    {/if}
  </div>
  <footer data-fit="footer">
    {#if card.uniqueStartingCard}<span class="starting-only">Starting card</span>{/if}
    <span class="serial">{serial}</span>
    {#if card.type === 'Event'}<span class="worship-cost"><ResourceIcon resource="worship" value="1" /> <span>Worship</span></span>{/if}
    <span class="copy-count" aria-label={`Copy ${copy} of ${total}; includes starting decks`}>{copy}/{total}</span>
  </footer>
</article>

<style>
  .card { --god: #73552d; --type: #704c33; position: relative; container-type: inline-size; isolation: isolate; width: 100%; aspect-ratio: 5 / 7; color: #302a20; text-align: left; filter: drop-shadow(0 6px 10px #0006); }
  [data-god='Zeus']{--god:#536ca0}[data-god='Hermes']{--god:#347e79}[data-god='Nike']{--god:#a76a30}[data-god='Hades']{--god:#76558e}
  [data-god='Athena'] { --god: #424c72; } [data-god='Poseidon'] { --god: #225a65; } [data-god='Demeter'] { --god: #52672e; } [data-god='Ares'] { --god: #893e35; }
  [data-type='Treasure'] { --type: #725819; } [data-type='Territory'] { --type: #2e5c48; } [data-type='Event'] { --type: #574169; } [data-type='Leader'] { --type: #6d3048; }
  .illustration { position: absolute; z-index: 0; left: 6%; top: 18%; width: 88%; height: 31%; object-fit: cover; object-position: center 15%; }
  .tag-substrate { position: absolute; z-index: 1; top: 49%; height: 13%; }
  .god-substrate { left: 9%; width: 40%; background: var(--god); }
  .type-substrate { left: 51%; width: 41%; background: var(--type); }
  .frame { position: absolute; z-index: 2; inset: 0; width: 100%; height: 100%; pointer-events: none; }
  .title-substrate { position: absolute; z-index: 0; left: 7.5%; top: 5%; width: 87%; height: 12.5%; background: #f4e6c9; }
  .card-title { position: absolute; z-index: 1; top: 6.5%; left: 11%; width: 63%; height: 9.5%; display: flex; align-items: center; color: #211b16; }
  h3 { margin: 0; width: 100%; font: 700 calc(7.6cqi * var(--title-fit, 1))/1.02 'Atkinson Hyperlegible', sans-serif; letter-spacing: -0.025em; white-space: nowrap; }
  .cost { position: absolute; z-index: 3; top: 11%; left: 85.8%; display: flex; transform: translate(-50%, -50%); --icon-size: 8cqi; --icon-number-scale: 0.95; }
  .tag-label { position: absolute; z-index: 4; top: 55.2%; height: 10%; transform: translateY(-50%); display: flex; align-items: center; justify-content: center; gap: 1cqi; font-size: 4.4cqi; font-weight: 700; text-transform: uppercase; letter-spacing: 0.04em; color: #fff2d5; }
  .god-label { left: 11%; width: 36%; } .type-label { left: 54%; width: 34%; }
  .god-label > span { font-size: 1.5em; line-height: 1; }
  .rules { position: absolute; z-index: 4; left: 12%; top: 64%; width: 76%; height: 25%; display: flex; flex-direction: column; justify-content: center; gap: 2cqi; font-size: 3.8cqi; line-height: 1.23; }
  .rules.long { font-size: 3.35cqi; --inline-icon-size: 1.3em; }
  h4 { margin: 0 0 0.8cqi; color: var(--god); font: 700 2.3cqi/1.15 'Atkinson Hyperlegible', sans-serif; text-transform: uppercase; letter-spacing: 0.04em; }
  .victory-value { text-align: center; --icon-size: 16cqi; }
  .favored { border-top: 1px solid #a68d5d88; padding-top: 1.5cqi; }
  footer { position: absolute; z-index: 4; left: 15%; top: 91%; width: 70%; height: 3.6%; display: flex; align-items: center; justify-content: space-between; gap: 1cqi; font-size: 2.5cqi; color: #f5e6c3; letter-spacing: 0.03em; }
  .copy-count { font-weight: 700; }
  .worship-cost { display: inline-flex; align-items: center; gap: 0.5cqi; --icon-size: 1.6cqi; }
  [data-format='event'] { aspect-ratio: 7 / 5; }
  [data-format='leader'] { aspect-ratio: 8 / 5; }
  [data-format='event'] .illustration, [data-format='leader'] .illustration { left: 8%; top: 23%; width: 40%; height: 56%; object-position: 23% center; }
  [data-format='leader'] .illustration { left: 7.5%; top: 23%; width: 40.5%; height: 54%; }

  [data-format='event'] .title-substrate { left: 6%; top: 11%; width: 89%; height: 11.5%; }
  [data-format='event'] .card-title { top: 11.2%; left: 8%; width: 75%; height: 10.7%; }

  [data-format='leader'] .title-substrate { left: 5.5%; top: 7%; width: 89%; height: 14%; }
  [data-format='leader'] .card-title { top: 8.5%; left: 8%; width: 73%; height: 10.5%; }
  [data-format='event'] h3 { font-size: calc(7.6cqi / 1.4 * var(--title-fit, 1)); }
  [data-format='leader'] h3 { font-size: calc(4.8cqi * var(--title-fit, 1)); }
  [data-format='event'] .cost { top: 16.5%; left: 90.4%; --icon-size: 4cqi; --icon-number-scale: 1.6; }
  [data-format='event'] .tag-substrate { top: 76.8%; height: 14%; }
  [data-format='leader'] .tag-substrate { top: 77.5%; height: 13%; }
  [data-format='event'] .god-substrate { left: 8.25%; width: 18.5%; }
  [data-format='leader'] .god-substrate { left: 9%; width: 18.5%; }
  [data-format='event'] .type-substrate { left: 28%; width: 19.5%; }
  [data-format='leader'] .type-substrate { left: 28.5%; width: 19%; }
  [data-format='event'] .tag-label, [data-format='leader'] .tag-label { height: 10%; font-size: 3.1cqi; }
  [data-format='event'] .tag-label { top: 83.75%; }
  [data-format='leader'] .tag-label { top: 83.8%; }
  [data-format='event'] .god-label { left: 8.7%; width: 17.5%; }
  [data-format='leader'] .god-label { left: 9.5%; width: 17.5%; }
  [data-format='event'] .type-label, [data-format='leader'] .type-label { left: 30%; width: 16%; }
  [data-format='event'] .rules { --bonus-icon-size: 5cqi; --compact-icon-size: 1.2em; left: 51%; top: 24%; width: 39%; height: 57%; font-size: 2.4cqi; gap: 1.2cqi; --inline-icon-size: 1.25em; }
  [data-format='leader'] .rules { left: 51%; top: 23%; width: 39%; height: 54%; font-size: 2.65cqi; gap: 2cqi; }
  [data-format='event'] .god-label, [data-format='leader'] .god-label { font-size: 2.6cqi; }
  [data-format='event'] .god-label > span, [data-format='leader'] .god-label > span { font-size: 1.15em; }
  [data-format='event'] .rules.long { font-size: 2.25cqi; --inline-icon-size: 1.1em; }
  [data-format='event'] h4, [data-format='leader'] h4 { font-size: 1.85cqi; }
  [data-format='event'] footer, [data-format='leader'] footer { left: 51%; top: 85%; width: 39%; height: 5%; font-size: 1.8cqi; }
  .leader-points { position: absolute; z-index: 4; left: 87%; top: 13.7%; width: 9.5cqi; transform: translate(-50%, -50%); }
  @media print { .card { filter: none; print-color-adjust: exact; } }
</style>
