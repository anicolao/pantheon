<script lang="ts">
  import { onMount } from 'svelte';
  import { ANIMATION_SPEEDS } from './motion';
  let { marketLayout = $bindable('coverflow'), motionRate = $bindable(1) }: {
    marketLayout?: 'coverflow' | 'grid'; motionRate?: number;
  } = $props();
  const id = $props.id();
  let panel = $state<HTMLDivElement>(), open = $state(false);
  function toggle(event: MouseEvent) {
    if (!panel) return;
    if (panel.matches(':popover-open')) { panel.hidePopover(); return; }
    panel.showPopover();
    const anchor = (event.currentTarget as HTMLElement).getBoundingClientRect();
    const bounds = panel.getBoundingClientRect();
    panel.style.left = `${Math.max(8, Math.min(anchor.left, innerWidth - bounds.width - 8))}px`;
    panel.style.top = `${Math.max(8, Math.min(anchor.bottom + 8, innerHeight - bounds.height - 8))}px`;
  }
  function save() {
    try {
      localStorage.setItem('pantheon-market-layout-v1', marketLayout);
      localStorage.setItem('pantheon-animation-speed-v1', String(motionRate));
    } catch { /* Preferences remain usable when browser storage is unavailable. */ }
  }
  onMount(() => {
    const params = new URLSearchParams(location.search);
    try {
      const layout = localStorage.getItem('pantheon-market-layout-v1');
      if (!params.has('market') && (layout === 'grid' || layout === 'coverflow')) marketLayout = layout;
      const speed = Number(localStorage.getItem('pantheon-animation-speed-v1'));
      if (!params.has('speed') && ANIMATION_SPEEDS.some(option => option.value === speed)) motionRate = speed;
    } catch { /* Keep the supplied preferences. */ }
  });
</script>

<button class="settings-gear" type="button" aria-label="Game settings" aria-haspopup="dialog" aria-expanded={open} aria-controls={id} onclick={toggle} title="Game settings"><span aria-hidden="true">⚙</span></button>
<div bind:this={panel} id={id} class="settings-panel" popover="auto" role="dialog" aria-label="Game settings" ontoggle={()=>open=panel?.matches(':popover-open')??false}>
  <div class="settings-heading"><strong>Game settings</strong><button type="button" aria-label="Close game settings" onclick={()=>panel?.hidePopover()}>×</button></div>
  <label>Market layout<select aria-label="Market layout" value={marketLayout} onchange={event=>{marketLayout=event.currentTarget.value as 'coverflow'|'grid';save();}}><option value="coverflow">Coverflow</option><option value="grid">Grid</option></select></label>
  <label>Animation speed<select aria-label="Animation speed" value={motionRate} onchange={event=>{motionRate=Number(event.currentTarget.value);save();}}>
    {#if !ANIMATION_SPEEDS.some(option=>option.value===motionRate)}<option value={motionRate}>{motionRate}×</option>{/if}
    {#each ANIMATION_SPEEDS as option}<option value={option.value}>{option.label} · {option.value}×</option>{/each}
  </select></label>
</div>

<style>
  .settings-gear{display:inline-grid;place-items:center;flex-shrink:0;width:32px;height:32px;min-height:0;padding:0;border:1px solid #ae91516b;border-radius:50%;background:#071522e8;color:#ecd5a1;font:22px/1 sans-serif;cursor:pointer;}
  .settings-gear:hover,.settings-gear[aria-expanded=true]{border-color:#ddbd79;background:#203641;}
  .settings-panel{position:fixed;inset:auto;margin:0;width:260px;max-width:calc(100vw - 16px);box-sizing:border-box;padding:14px;border:1px solid #ae9156;border-radius:10px;background:#081523fa;color:#f5e3bd;box-shadow:0 8px 30px #0009;font:14px/1.4 'Atkinson Hyperlegible',sans-serif;}
  .settings-panel::backdrop{background:transparent;}
  .settings-heading{display:flex;align-items:center;justify-content:space-between;margin-bottom:10px;}
  .settings-heading button{width:28px;height:28px;padding:0;border:0;border-radius:4px;background:transparent;color:inherit;font:22px/1 sans-serif;cursor:pointer;}
  label{display:grid;gap:5px;margin-top:12px;color:#ddd5bd;}
  select{width:100%;min-height:38px;padding:7px 9px;border:1px solid #a98e5677;border-radius:5px;background:#173043;color:#f5e3bd;font:inherit;cursor:pointer;}
  @media(max-width:600px){.settings-gear{width:28px;height:28px;font-size:19px;}}
</style>
