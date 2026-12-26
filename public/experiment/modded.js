(() => {
  'use strict';

  // Keep the downloaded client intact. Only its local API requests use the adapter.
  const telegram = window.Telegram;
  const build = new URL(document.currentScript.src).searchParams.get('v');
  const isGuest = !telegram?.WebApp?.initData;
  const guestMarker = 'bg-local-guest';
  if (isGuest) {
    window.Telegram = {...telegram, WebApp: {initData: guestMarker}};
    document.addEventListener('DOMContentLoaded', () => { window.Telegram = telegram; }, {once: true});
  }

  // Read the same keys as the existing sandbox client and embedded admin.
  let session = sessionStorage.getItem('bg_play_session');
  if (!/^[0-9a-f]{32}$/.test(session || '')) {
    const bytes = crypto.getRandomValues(new Uint8Array(16));
    session = Array.from(bytes, byte => byte.toString(16).padStart(2, '0')).join('');
    sessionStorage.setItem('bg_play_session', session);
  }
  window.playSession = session;
  function readModdedSettings() {
    try { return JSON.parse(localStorage.getItem('bg_prefs') || '{}') || {}; }
    catch { return {}; }
  }

  let account = null;
  const nativeFetch = window.fetch.bind(window);
  const upgradeInputs = new Map();
  let upgradeRules;

  function upgradeInputCache(headers) {
    const scope = headers.has('X-Custom-Content');
    if (!upgradeInputs.has(scope)) upgradeInputs.set(scope, {});
    return upgradeInputs.get(scope);
  }

  function roundedChance(chance) {
    // Match Python's rounding for binary-exact halfway values such as 11.125.
    if (chance % .25 === .125) return Math.round(chance * 50) / 50;
    return Number(chance.toFixed(2)) || chance;
  }

  function localUpgradeTargets(cache, body) {
    if (!upgradeRules || !cache.inventory || !cache.shop ||
        performance.now() - cache.shop.loadedAt > 300000 || typeof body !== 'string') return;
    let input;
    try { input = JSON.parse(body); }
    catch { return; }
    const {ids, coins} = input || {};
    const {chanceFactor, minChance, maxChance, maxItems, presets: multipliers} = upgradeRules;
    if (!Array.isArray(ids) || !ids.length || ids.length > maxItems || coins || new Set(ids).size !== ids.length) return;
    const stake = ids.map(id => cache.inventory.get(id));
    if (stake.some(item => !item)) return;
    const inputValue = stake.reduce((total, item) => total + item.price, 0);
    const excludedIds = new Set(stake.filter(item => !item.mutation || item.baseName).map(item => item.id));
    const excludedPrices = new Set(stake.map(item => item.price.toFixed(2)));
    const targets = [];
    for (const item of cache.shop.items) {
      if (excludedIds.has(item.id) || excludedPrices.has(item.price.toFixed(2))) continue;
      const chance = inputValue / item.price * chanceFactor;
      if (chance >= minChance && chance <= maxChance) targets.push({...item, chance: roundedChance(chance)});
    }
    const presets = multipliers.map(({label, mult}) => {
      const desired = Math.min(maxChance, chanceFactor / mult);
      let target = null;
      let distance = Infinity;
      for (const item of targets) {
        const next = Math.abs(item.chance - desired);
        if (next < distance) {
          target = item;
          distance = next;
        }
      }
      return {label, target, chance: target?.chance || 0};
    });
    return {inputValue, targets, presets};
  }

  async function cacheUpgradeInput(response, path, cache) {
    if (!response.ok) return response;
    const data = await response.clone().json().catch(() => null);
    if (path === '/api/config' && Number.isFinite(data?.upgrade?.chanceFactor)) upgradeRules = data.upgrade;
    if (path === '/api/inventory' && Array.isArray(data)) {
      cache.inventory = new Map(data.filter(row => row.status === 'owned' && !row.test).map(row => [row.id, row.item]));
    }
    if (path === '/api/shop' && data?.enabled && Array.isArray(data.items)) {
      cache.shop = {items: data.items, loadedAt: performance.now()};
    }
    return response;
  }

  function fetchModded(input, init) {
    const url = new URL(input instanceof Request ? input.url : input, location.href);
    if (url.origin !== location.origin || !url.pathname.startsWith('/api/')) {
      return nativeFetch(input, init);
    }
    const headers = new Headers(init?.headers || (input instanceof Request ? input.headers : undefined));
    if (headers.get('authorization') === 'tma ' + guestMarker) headers.delete('authorization');
    headers.set('X-BG-Frontend', 'original');
    headers.set('X-BG-Experiment', '1');
    headers.set('X-Play-Session', session);
    if (readModdedSettings().customContent === true) headers.set('X-Custom-Content', '1');
    const cache = upgradeInputCache(headers);
    if (url.pathname === '/api/upgrade/targets' && /^#\/upgrade(?:\?|$)/.test(location.hash)) {
      if ((!cache.shop || performance.now() - cache.shop.loadedAt > 60000) && !cache.shopRefresh) {
        fetchModded('/api/shop', {headers}).catch(() => {});
      }
      const result = localUpgradeTargets(cache, init?.body);
      if (result) {
        // Avoid a second render frame while the upstream client resolves the preview.
        const response = Response.json(result);
        response.json = async () => result;
        return Promise.resolve(response);
      }
    }
    if (url.pathname === '/api/shop') {
      cache.shopRefresh ??= nativeFetch(input, {...init, headers})
        .then(value => cacheUpgradeInput(value, url.pathname, cache))
        .finally(() => { cache.shopRefresh = null; });
      return cache.shopRefresh.then(value => value.clone());
    }
    const response = nativeFetch(input, {...init, headers});
    if (url.pathname === '/api/config' || url.pathname === '/api/inventory') {
      return response.then(value => cacheUpgradeInput(value, url.pathname, cache));
    }
    if (url.pathname === '/api/me') {
      response.then(value => value.ok ? value.clone().json() : null).then(user => {
        account = user;
        addMenuItems(document.querySelector('.menu'));
        if (user?.id?.startsWith('tg:')) startModdedPresence();
      }).catch(() => {});
    }
    if (url.pathname === '/api/ping') {
      response.then(value => value.ok ? value.clone().json() : null)
        .then(status => announceUpdate(status?.build)).catch(() => {});
    }
    if (/^\/api\/cases\/\d+\/open$/.test(url.pathname)) {
      holdCaseReels();
      return response.then(async value => {
        const result = value.ok ? await value.clone().json().catch(() => null) : null;
        if (result) {
          warmRoundArtwork(result);
          if (hasCinematicDrop(result) && Math.random() < .30) {
            await showCaseCinematic();
          }
        }
        return value;
      });
    }
    if (/^\/api\/(test\/open\/\d+|mystery)$/.test(url.pathname)) {
      if (url.pathname !== '/api/mystery') holdCaseReels();
      response.then(value => value.ok ? value.clone().json() : null).then(result => {
        if (result) warmRoundArtwork(result);
      }).catch(() => {});
    }
    if (url.pathname === '/api/tower/pick' && typeof init?.body === 'string') {
      return response.then(value => addTowerPickResult(value, init.body));
    }
    return response;
  }
  window.fetch = fetchModded;

  async function addTowerPickResult(response, body) {
    if (!response.ok) return response;
    const result = await response.clone().json();
    if (typeof result.egg === 'boolean' || !result.game) return response;
    const {floor, nest} = JSON.parse(body);
    const game = result.game;
    result.egg = game.picks?.[floor] === nest && game.floor > floor;
    const headers = new Headers(response.headers);
    headers.delete('content-length');
    headers.delete('content-encoding');
    return new Response(JSON.stringify(result), {status: response.status, statusText: response.statusText, headers});
  }

  function warmRoundArtwork(result) {
    const prizes = [result.item, ...(result.drops || []).map(drop => drop.item)];
    const urls = new Set();
    for (const item of prizes) {
      if (!item?.image) continue;
      urls.add(item.image);
      urls.add(item.image.replace(/^\/img\/brainrots\/(?!s\/)/, '/img/brainrots/s/'));
    }
    for (const src of result.shuffle || []) {
      if (typeof src === 'string') urls.add(src.replace(/^\/img\/brainrots\/(?!s\/)/, '/img/brainrots/s/'));
    }
    for (const src of urls) {
      const image = new Image();
      image.src = src;
      image.decode().catch(() => {});
    }
  }

  document.documentElement.classList.add('modded-menu-enabled');

  const buttonMotion = document.createElement('style');
  buttonMotion.textContent = `
    .modded-menu-enabled :is(.btn, .menu-btn, .plus, #avatar, .case-card, .menu-me,
      button.item, .item[role="button"], .ref-code-big, .promo-code, .trade-nick,
      .uc-chips button, .ton-copy):active { transform: none; }
    @media (hover: hover) and (pointer: fine) {
      .modded-menu-enabled .case-card:hover:active { transform: translateY(-4px); }
      .modded-menu-enabled :is(.btn, .chip, .x, .icon-btn, .menu-btn, .menu-item, .plus, .topnav a):where(:not(:disabled, [aria-disabled="true"])) {
        transition: filter 150ms ease, border-color 150ms ease;
      }
      .modded-menu-enabled :is(.btn, .chip, .x, .icon-btn, .menu-btn, .menu-item, .plus, .topnav a):where(:not(:disabled, [aria-disabled="true"])):hover {
        filter: brightness(1.1);
      }
      .modded-menu-enabled :is(.btn.ghost, .chip, .x, .icon-btn, .menu-btn):where(:not(.on, :disabled, [aria-disabled="true"])):hover {
        border-color: color-mix(in srgb, var(--crystal, #34e08a) 42%, var(--ridge, #243129));
      }
    }
    @media (prefers-reduced-motion: no-preference) {
      html:not(.lite) :is(.menu, .sheet) {
        transition: transform 265ms cubic-bezier(.22,1,.36,1), opacity 190ms ease;
        opacity: 0;
      }
      html:not(.lite) :is(.menu.show, .sheet.show) { opacity: 1; }
      @supports (transition-behavior: allow-discrete) {
        .modded-admin-dialog {
          opacity: 0;
          transform: translateY(8px);
          transition: opacity 220ms ease, transform 220ms ease,
            display 220ms allow-discrete, overlay 220ms allow-discrete;
        }
        .modded-admin-dialog[open] { opacity: 1; transform: none; transition: none; }
      }
    }
    .case-card.modded-card-light::before {
      content: '';
      position: absolute;
      z-index: 1;
      inset: 0;
      pointer-events: none;
      opacity: 0;
      transition: opacity 180ms ease;
      background: radial-gradient(130px circle at var(--light-x, 50%) var(--light-y, 50%),
        color-mix(in srgb, var(--crystal) 18%, transparent), transparent 100%);
    }
    .case-card.modded-card-light[data-lit]::before { opacity: 1; }
    .case-card.modded-card-light > img {
      translate: var(--art-x, 0px) var(--art-y, 0px);
      transition: translate 160ms ease-out;
    }
    .modded-spark {
      position: fixed;
      z-index: 71;
      width: 4px;
      height: 4px;
      margin: -2px 0 0 -2px;
      border-radius: 50%;
      background: var(--crystal-hi, #8ef5c0);
      box-shadow: 0 0 7px var(--crystal, #34e08a);
      pointer-events: none;
    }
    #balance, #pct, #mults small { font-variant-numeric: tabular-nums; }
    #balance[data-modded-count] { position: relative; color: transparent; }
    #balance[data-modded-count]::after {
      content: attr(data-modded-count);
      position: absolute;
      inset: 0;
      color: var(--text, #e6efe9);
      white-space: nowrap;
      pointer-events: none;
    }
    html.modded-changing-view {
      --modded-page-in: 24px;
      --modded-page-out: -16px;
    }
    html.modded-changing-view.modded-backward {
      --modded-page-in: -24px;
      --modded-page-out: 16px;
    }
    html.modded-changing-view :is(#view, #modded-mode-shell):not([hidden]) { view-transition-name: modded-grader-view; }
    html.modded-changing-view #view[data-page="upgrade"] { clip-path: inset(0); }
    #view[data-page="upgrade"] .ring-wrap:not([data-modded-wings="ready"]) > .gw { visibility: hidden; }
    html.modded-changing-view::view-transition { pointer-events: none; }
    ::view-transition-old(root), ::view-transition-new(root) { animation: none; mix-blend-mode: normal; }
    ::view-transition-old(root) { opacity: 0; }
    ::view-transition-group(modded-grader-view) { animation-duration: 320ms; }
    ::view-transition-old(modded-grader-view) { animation: modded-screen-out 225ms ease-out both; }
    ::view-transition-new(modded-grader-view) { animation: modded-screen-in 320ms cubic-bezier(.22,1,.36,1) both; }
    @keyframes modded-screen-out { to { opacity: 0; translate: var(--modded-page-out) 0; } }
    @keyframes modded-screen-in { from { opacity: .35; translate: var(--modded-page-in) 0; } }
    #cases .case-card:focus-visible { outline: 2px solid var(--crystal); outline-offset: 2px; }
    .modded-case-cinematic {
      position: fixed;
      inset: 0;
      z-index: 65;
      display: grid;
      place-items: center;
      overflow: hidden;
      isolation: isolate;
      background: #080a09;
      opacity: 0;
      pointer-events: none;
      transition: opacity 380ms ease;
    }
    .modded-case-cinematic.is-playing { opacity: 1; pointer-events: auto; }
    .modded-case-cinematic video {
      position: absolute;
      inset: 0;
      width: 100%;
      height: 100%;
      object-fit: cover;
      transition: filter 360ms ease, transform 360ms ease;
    }
    .modded-case-cinematic.is-frozen video {
      filter: blur(16px) brightness(.48);
      transform: scale(1.05);
    }
    .modded-cinematic-reels {
      position: relative;
      width: min(940px, calc(100% - 32px));
      max-height: 100%;
      display: grid;
      justify-items: center;
      overflow: auto;
      overscroll-behavior: contain;
      padding-block: 16px;
      visibility: hidden;
    }
    .modded-cinematic-reels.is-spinning { visibility: visible; }
    .modded-cinematic-reels > #strips { width: 100%; min-width: 0; }
    .modded-cinematic-reels button {
      margin-top: 14px;
      opacity: .9;
    }
    .modded-cinematic-reels button[hidden] { display: none; }
    body.modded-case-video .cbf { visibility: hidden; }
    .modded-case-scene { position: relative; display: flow-root; }
    .modded-case-scene #strips { display: flow-root; }
    .modded-case-scene[data-resizing] { overflow: hidden; overflow: clip; }
    .modded-case-scene > .modded-reel-ghost {
      position: absolute;
      inset: 0;
      z-index: 2;
      display: flow-root;
      pointer-events: none;
    }
    .modded-case-scene > #caseArt {
      position: absolute;
      z-index: 3;
      top: var(--modded-cover-y, 82px);
      left: 50%;
      transform: translate(-50%, -50%);
      width: min(64%, var(--modded-cover-size, 200px));
      opacity: 1;
      transition: opacity 260ms ease, scale 300ms cubic-bezier(.22,1,.36,1), top 260ms ease;
      pointer-events: none;
    }
    .modded-case-scene > #caseArt img { width: 100%; display: block; aspect-ratio: 16 / 11; object-fit: cover; }
    .modded-case-scene > #caseArt:is(.opening, .burst) img { animation: none; }
    .modded-case-scene > #caseArt .ch-flash { opacity: 0; animation: none; }
    :is(#strips, .modded-reel-ghost) > .roulette.v2::before,
    :is(#strips, .modded-reel-ghost) > .roulette.v2::after {
      inset: 0;
      width: auto;
      background: linear-gradient(90deg, color-mix(in srgb, var(--stone) 70%, transparent), transparent 19% 81%, color-mix(in srgb, var(--stone) 70%, transparent));
    }
    :is(#strips, .modded-reel-ghost) > .roulette.v2::after {
      background: linear-gradient(90deg, color-mix(in srgb, var(--stone) 35%, transparent), transparent 25% 75%, color-mix(in srgb, var(--stone) 35%, transparent));
    }
    .modded-case-scene > #strips > .roulette.v2:first-child .strip { transition: opacity 260ms ease !important; }
    .modded-case-scene:not([data-phase="spin"]):not([data-phase="result"]) > #strips > .roulette:first-child .strip { opacity: .48; }
    .modded-case-scene[data-phase="opening"] > #caseArt { scale: 1.05; }
    .modded-case-scene:is([data-phase="spin"], [data-phase="result"]) > #caseArt { opacity: 0; scale: .88; }
    .modded-case-scene:has(> .cbf) > #caseArt { opacity: 0; transition: none; }
    .modded-case-scene > .cbf {
      position: absolute;
      inset: var(--modded-reel-top) auto auto var(--modded-reel-left);
      z-index: 20;
      width: var(--modded-reel-width);
      height: var(--modded-reel-height);
      border-radius: var(--modded-reel-radius);
      --s: var(--modded-cover-size);
    }
    .modded-case-scene > .cbf .cbf-bg {
      background: color-mix(in srgb, var(--stone) 65%, transparent);
    }
    .modded-case-scene > .cbf.wn .cbf-rays {
      background: repeating-conic-gradient(from 0deg, #a0dcff45 0 4deg, transparent 4deg 15deg);
    }
    .modded-case-scene .cbf-case {
      top: 50%;
      mix-blend-mode: lighten;
      animation-name: modded-case-charge;
    }
    #caseArt, .result-card .rc-back { mix-blend-mode: lighten; }
    .result-card .rc-back { background: color-mix(in srgb, var(--stone) 65%, transparent); }
    #caseArt::before { display: none; }
    #view[data-page="case"] .r-intro { background: var(--stone); }
    .modded-case-scene .cbf-rays,
    .modded-case-scene .cbf-beam { display: none; }
    .modded-case-scene > .cbf .cbf-flash {
      background: radial-gradient(ellipse at 50% 56%, #b5ddff78, #60b7ec33 30%, transparent 68%);
    }
    .modded-case-scene > .cbf .cbf-crack {
      left: 18%;
      right: 18%;
      box-shadow: none;
      background: radial-gradient(closest-side, #e0f2ffbd, #96c5ee45 60%, transparent);
    }
    .modded-case-scene .cbf-parts i.f { width: 15px; height: 15px; filter: none; }
    .modded-case-scene .cbf-parts i { --d: clamp(38px, 10vw, 78px) !important; }
    @keyframes modded-case-charge {
      0%, 15% { transform: none; }
      32% { transform: translateY(-3%) rotate(-2deg) scale(1.025); }
      46% { transform: translateY(-5%) rotate(3deg) scale(1.055); }
      58%, 100% { transform: translateY(-4%) scale(1.07); }
    }
    #countSeg { position: relative; isolation: isolate; }
    #countSeg::before {
      content: '';
      position: absolute;
      z-index: -1;
      pointer-events: none;
      inset: 4px auto 4px 4px;
      width: calc((100% - 16px) / 3);
      border-radius: 9px;
      background: var(--crystal-dim);
      box-shadow: inset 0 0 0 1px #34e08a73;
      translate: calc(var(--modded-count-index, 0) * (100% + 4px)) 0;
      transition: translate 245ms cubic-bezier(.22,1,.36,1);
    }
    #countSeg:has([data-n="3"].on) { --modded-count-index: 1; }
    #countSeg:has([data-n="5"].on) { --modded-count-index: 2; }
    #countSeg button.on { background: transparent; box-shadow: none; }
    html.lite #countSeg::before, html.lite .modded-case-scene > #caseArt { transition: none; }
    @media (prefers-reduced-motion: reduce) {
      #countSeg::before, .modded-case-scene > #caseArt { transition: none; }
    }
    .modded-case-scene .roulette.v2 .strip { transition: opacity 240ms ease !important; }
    #view[data-page="upgrade"] #slotIn .imgs { max-width: 100%; }
    #view[data-page="upgrade"] #slotIn .imgs { flex-wrap: nowrap; }
    #view[data-page="upgrade"] #slotIn .imgs:not(.one) img { flex: 0 1 auto; min-width: 0; }
    #view[data-page="upgrade"] #slotIn .imgs { min-height: 64px; align-items: center; width: 100%; }
    #arc[data-modded-retained] {
      stroke-dasharray: var(--modded-prior-dash);
      stroke: var(--modded-prior-stroke) !important;
    }
    #arc { transition: stroke-dasharray 205ms ease, stroke 160ms ease; }
    .ring-wrap:is(.gold-mode, .g-hit, .g-up, .g-lose) #arc { transition: none; }
    #rc:is(.lost, [data-modded-settling]) {
      border-color: var(--ember);
      background: radial-gradient(circle at 50% 32%, #302129, #111b22 77%);
    }
    #rc { transition: border-color 200ms ease; }
    .ring-wrap.u-lose { animation: none; }
    .ring-wrap.u-lose::after {
      animation: modded-loss 620ms ease-out both;
      background: radial-gradient(circle, transparent 56%, #ff5d5d27 66%, transparent 73%);
    }
    @keyframes modded-loss { 0%, 100% { opacity: 0; } 28% { opacity: 1; } }
    #mults[data-modded-retained] .chip:disabled { opacity: 1; }
    #go[data-modded-retained]:disabled {
      background: var(--modded-go-background);
      color: var(--modded-go-color);
      box-shadow: var(--modded-go-shadow);
    }
    #view[data-page="upgrade"] .up-wrap:has(#upCoins) #slotIn {
      transition: padding-bottom 210ms ease, border-color 180ms ease;
    }
    #view[data-page="upgrade"] .slot { min-width: 0; }
    img:is([src*="/img/brainrots/"], [src*="/session-img/"], [src$="/custom/horseman.webp"]) {
      --modded-glow-color: var(--pet-glow, var(--rar, #8ea7a3));
    }
    html:not(.lite) img:is([src*="/img/brainrots/"], [src*="/session-img/"], [src$="/custom/horseman.webp"]):not(#mysImg),
    html:not(.lite) .mys-stage:not(.charging, .shuffling, .revealed) #mysImg {
      filter: drop-shadow(0 1px 6px color-mix(in srgb, var(--modded-glow-color) 58%, transparent));
    }
    html:not(.lite) .mys-stage.revealed #mysImg {
      filter: drop-shadow(0 1px 12px color-mix(in srgb, var(--modded-glow-color) 68%, transparent));
    }
    html:not(.lite) .item.dim:has(.mys-why) img:is([src*="/img/brainrots/"], [src*="/session-img/"], [src$="/custom/horseman.webp"]) {
      filter: grayscale(.7) brightness(.7) drop-shadow(0 1px 5px var(--modded-glow-color));
    }
    @media (min-width: 900px) {
      #view[data-page="upgrade"] #slotIn .imgs { min-height: 170px; }
    }
    #view[data-page="mystery"] .mys-capbox { min-width: 0; }
    #view[data-page="mystery"] .mys-cap { min-height: 52px; justify-content: center; }
    #view[data-page="mystery"] .mys-range { min-height: 42px; align-content: center; }
    #view[data-page="mystery"] .mys-cap b { max-width: 100%; overflow-wrap: anywhere; }
    #view[data-page="mystery"] .mys-img { aspect-ratio: 1; }
    #view[data-page="mystery"] .mys-slot { min-width: 0; }
    #view[data-page="mystery"] .mys-slot img { max-width: 100%; }
    #view[data-page="mystery"] .mys-right { min-height: 176px; }
    #cdSlot { width: min(154px, 100%); min-width: 0; max-width: 100%; overflow: hidden; }
    #cdSlot .cd-slot-imgs { width: 100%; min-width: 0; align-items: center; gap: 2px; }
    #cdSlot .cd-slot-imgs img { flex: 0 1 32px; min-width: 0; max-width: 32px; height: 34px; margin: 0; }
    #cdSlot .cd-slot-sum { flex: none; max-width: 100%; }
    @media (max-width: 899px) {
      #cdSlot { width: min(210px, 100%); min-height: 62px; flex-direction: row; flex-wrap: wrap; row-gap: 1px; }
      #cdSlot .cd-slot-imgs { flex: 1 1 100%; }
    }
    .toast { touch-action: pan-y; }
    .toast.show[data-modded-drag] { translate: var(--toast-x, 0px) 0; transition: none; cursor: grabbing; }
    @media (prefers-reduced-motion: no-preference) {
      html:not(.lite) :is(.free-box, .promo-card, #cdSlot, #cdRes, #mysAfter > *, .shop-cart, .mode-strip):not(.hidden) {
        transition: opacity 200ms ease, translate 220ms cubic-bezier(.22,1,.36,1);
        opacity: 1;
        translate: 0 0;
      }
      @starting-style {
        html:not(.lite) :is(.free-box, .promo-card, #cdSlot, #cdRes, #mysAfter > *, .shop-cart, .mode-strip):not(.hidden) {
          opacity: 0;
          translate: 0 7px;
        }
      }
    }
    @media (prefers-reduced-motion: reduce) {
      #arc, #view[data-page="upgrade"] .up-wrap:has(#upCoins) #slotIn { transition: none; }
      .ring-wrap.u-lose::after { animation: none; }
    }
  `;
  document.head.append(buttonMotion);

  const reduceButtonMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const finePointer = matchMedia('(hover: hover) and (pointer: fine)');
  const motionEase = 'cubic-bezier(.22,1,.36,1)';
  const pressable = 'button, [role="button"], .topnav a, a:is(.btn, .case-card, .menu-item, .menu-me, .link-btn, .back, #avatar)';
  const buttonPresses = new WeakMap();
  let pressedButton = null;
  let sparkCount = 0;

  function motionOff() {
    return reduceButtonMotion.matches || document.hidden || document.documentElement.classList.contains('lite');
  }

  function sparkAt(x, y, count) {
    if (motionOff()) return;
    const group = document.createDocumentFragment();
    for (let index = 0; index < count && sparkCount < 28; index++) {
      const spark = document.createElement('i');
      spark.className = 'modded-spark';
      spark.setAttribute('aria-hidden', 'true');
      spark.style.left = x + 'px';
      spark.style.top = y + 'px';
      group.append(spark);
      sparkCount++;
      const angle = (Math.random() * .85 - .925) * Math.PI;
      const distance = 15 + Math.random() * 24;
      const finish = `translate(${Math.cos(angle) * distance}px, ${Math.sin(angle) * distance}px)`;
      const animation = spark.animate([
        {transform: 'translate(0, 0) scale(.7)', opacity: .9},
        {transform: finish + ' scale(.15)', opacity: 0},
      ], {duration: 300 + Math.random() * 130, easing: motionEase});
      animation.onfinish = () => {
        spark.remove();
        sparkCount--;
      };
    }
    document.body.append(group);
  }

  let litCard;
  let lightRect;
  let lightFrame;
  let lightPoint;
  function lightCard(card, rect, x, y) {
    if (!rect.width || !rect.height) return;
    const horizontal = Math.min(1, Math.max(0, (x - rect.left) / rect.width));
    const vertical = Math.min(1, Math.max(0, (y - rect.top) / rect.height));
    card.classList.add('modded-card-light');
    card.dataset.lit = '';
    card.style.setProperty('--light-x', horizontal * 100 + '%');
    card.style.setProperty('--light-y', vertical * 100 + '%');
    card.style.setProperty('--art-x', (horizontal - .5) * 10 + 'px');
    card.style.setProperty('--art-y', (vertical - .5) * 8 + 'px');
  }

  function clearCardLight(card) {
    delete card.dataset.lit;
    card.style.removeProperty('--art-x');
    card.style.removeProperty('--art-y');
  }

  document.addEventListener('pointerover', event => {
    if (event.pointerType === 'touch' || !finePointer.matches || motionOff()) return;
    const card = event.target.closest('.case-card');
    if (!card || card === litCard) return;
    if (litCard) clearCardLight(litCard);
    litCard = card;
    lightRect = card.getBoundingClientRect();
    lightCard(card, lightRect, event.clientX, event.clientY);
  }, {passive: true});
  document.addEventListener('pointermove', event => {
    if (!litCard || motionOff()) return;
    lightPoint = [event.clientX, event.clientY];
    if (lightFrame) return;
    lightFrame = requestAnimationFrame(() => {
      lightFrame = 0;
      if (litCard?.isConnected) lightCard(litCard, lightRect, ...lightPoint);
    });
  }, {passive: true});
  document.addEventListener('pointerout', event => {
    if (!litCard || !litCard.contains(event.target) || litCard.contains(event.relatedTarget)) return;
    clearCardLight(litCard);
    litCard = null;
  }, {passive: true});
  window.addEventListener('scroll', () => {
    if (litCard) lightRect = litCard.getBoundingClientRect();
  }, {passive: true, capture: true});

  function buttonFrame(button) {
    const {scale, translate, filter} = getComputedStyle(button);
    return {scale, translate, filter};
  }

  function followPresetButton(press) {
    const group = press.button.closest('#mults');
    const preset = press.button.dataset.p;
    if (!group || !preset) return;

    // The upgrader replaces the multiplier row when the selected target changes.
    const observer = new MutationObserver(() => {
      const {button, animation} = press;
      if (button.parentElement === group) return;
      const replacement = group.querySelector(`button[data-p="${CSS.escape(preset)}"]`);
      if (!replacement || buttonPresses.has(replacement)) return;
      buttonPresses.delete(button);
      buttonPresses.set(replacement, press);
      press.button = replacement;
      animation.effect.target = replacement;
    });
    observer.observe(group, {childList: true});
    press.observer = observer;
  }

  function finishButtonPress(press) {
    press.observer?.disconnect();
    if (buttonPresses.get(press.button) === press) buttonPresses.delete(press.button);
  }

  function pressButton(event) {
    if (!event.isPrimary || event.button !== 0 || pressedButton || reduceButtonMotion.matches) return;
    const button = event.target instanceof Element && event.target.closest(pressable);
    if (!button?.animate || button.closest(':disabled, [aria-disabled="true"], [inert]')) return;
    sparkAt(event.clientX, event.clientY, button.matches('#open, #go, .case-card') ? 7 : 4);
    if (event.pointerType === 'touch' && button.matches('.case-card') && !motionOff()) {
      lightCard(button, button.getBoundingClientRect(), event.clientX, event.clientY);
      setTimeout(() => clearCardLight(button), 220);
    }

    const width = button.offsetWidth;
    const from = buttonFrame(button);
    const previous = buttonPresses.get(button);
    if (previous) {
      finishButtonPress(previous);
      previous.animation.cancel();
    }
    const baseFilter = previous ? getComputedStyle(button).filter : from.filter;
    const darkened = baseFilter === 'none' ? 'brightness(.89)' : `${baseFilter} brightness(.89)`;
    const down = {
      scale: width <= 56 ? .93 : width >= 240 ? .96 : .945,
      translate: width >= 240 ? '0 3px' : '0 2px',
      filter: darkened,
    };
    const animation = button.animate([from, down], {
      duration: 72, easing: 'cubic-bezier(.18,.72,.26,1)', fill: 'forwards',
    });
    pressedButton = {button, animation, pointerId: event.pointerId};
    buttonPresses.set(button, pressedButton);
    followPresetButton(pressedButton);
  }

  function releaseButton(event) {
    if (!pressedButton || ('pointerId' in event && event.pointerId !== pressedButton.pointerId)) return;
    const press = pressedButton;
    pressedButton = null;
    const released = event.type === 'pointerup';

    function rebound() {
      const {button, animation} = press;
      if (buttonPresses.get(button) !== press) return;
      if (!button.isConnected || reduceButtonMotion.matches) {
        finishButtonPress(press);
        animation.cancel();
        return;
      }
      const from = buttonFrame(button);
      animation.cancel();
      const rest = buttonFrame(button);
      const keyframes = released ? [
        {...from, easing: 'cubic-bezier(.18,.75,.28,1)'},
        {...rest, scale: 1.014, translate: '0 -1px', offset: .62, easing: 'ease-out'},
        rest,
      ] : [{...from, easing: 'ease-out'}, rest];
      press.animation = button.animate(keyframes, {duration: released ? 200 : 130});
      press.animation.onfinish = () => finishButtonPress(press);
    }

    if (released) press.animation.finished.then(rebound, () => finishButtonPress(press));
    else rebound();
  }

  document.addEventListener('pointerdown', pressButton, {capture: true, passive: true});
  for (const event of ['pointerup', 'pointercancel', 'dragstart']) {
    window.addEventListener(event, releaseButton, {capture: true, passive: true});
  }
  window.addEventListener('blur', releaseButton);

  const modes = document.createElement('dialog');
  modes.className = 'modded-admin-dialog modded-modes-dialog';
  modes.innerHTML = `<header><h2>Режимы мода</h2><button class="icon-btn" type="button" aria-label="Закрыть">×</button></header>
    <div class="modded-mode-list">
      <div class="set-row modded-custom-row">
        <b>Кастомный контент</b>
        <button type="button" class="sw" role="switch" aria-label="Кастомный контент" data-custom-toggle><i></i></button>
      </div>
      <a class="btn ghost" href="#/mod/crash" data-custom-mode>Краш</a>
      <a class="btn ghost" href="#/mod/square" data-custom-mode>Квадратный апгрейдер</a>
      <a class="btn ghost" href="#/mod/pass">Grader Pass</a>
    </div>`;
  document.body.append(modes);
  const customContent = modes.querySelector('[data-custom-toggle]');
  function syncModes() {
    const enabled = readModdedSettings().customContent === true;
    customContent.classList.toggle('on', enabled);
    customContent.setAttribute('aria-checked', String(enabled));
    modes.querySelectorAll('[data-custom-mode]').forEach(link => { link.hidden = !enabled; });
  }
  function openModes() {
    if (document.body.classList.contains('locked')) return;
    syncModes();
    modes.showModal();
  }
  customContent.addEventListener('click', () => {
    try {
      const settings = readModdedSettings();
      localStorage.setItem('bg_prefs', JSON.stringify({...settings, customContent: settings.customContent !== true}));
    } catch {}
    syncModes();
  });
  modes.querySelector('button').addEventListener('click', () => modes.close());
  modes.addEventListener('click', event => {
    const link = event.target.closest('a[href^="#/mod/"]');
    if (!link) return;
    modes.close();
    if (link.hash === location.hash) showMode();
  });

  function announceUpdate(nextBuild) {
    if (!build || !nextBuild || nextBuild === build || document.hidden ||
        document.body.classList.contains('locked') || document.querySelector('dialog[open], .sheet.show, .menu.show')) return;
    const notice = document.createElement('dialog');
    notice.className = 'modded-admin-dialog modded-modes-dialog';
    notice.innerHTML = `<header><h2>Вышло обновление</h2></header>
      <div class="modded-mode-list">
        <p>Перезагрузи страницу, чтобы открыть новую версию.</p>
        <button type="button" class="btn">Обновить</button>
      </div>`;
    notice.addEventListener('cancel', event => event.preventDefault());
    notice.querySelector('button').addEventListener('click', () => {
      const url = new URL(location.href);
      url.searchParams.set('r', nextBuild);
      location.replace(url.href);
    });
    document.body.append(notice);
    notice.showModal();
  }

  const admin = document.createElement('dialog');
  admin.className = 'modded-admin-dialog';
  admin.innerHTML = `<header><h2>Админка</h2><button class="icon-btn" type="button" aria-label="Закрыть админку">×</button></header>
    <iframe title="Управление моддедом"></iframe>`;
  document.body.append(admin);
  const frame = admin.querySelector('iframe');
  let balanceChanged = false;
  function openAdmin() {
    if (admin.open || document.body.classList.contains('locked')) return;
    if (!frame.hasAttribute('src')) frame.src = '/admin?embed=1';
    else frame.contentWindow?.postMessage({type:'bg-admin-open'}, location.origin);
    admin.showModal();
  }
  admin.querySelector('button').addEventListener('click', () => admin.close());
  admin.addEventListener('close', () => {
    upgradeInputs.clear();
    // Refresh the original client's in-memory balance as well as the header.
    if (balanceChanged) location.reload();
  });
  window.addEventListener('message', event => {
    if (event.origin !== location.origin || event.source !== frame.contentWindow) return;
    if (event.data?.type === 'bg-admin-close' && admin.open) admin.close();
    if (event.data?.type === 'bg-admin-refresh') balanceChanged = true;
    if (event.data?.type === 'bg-admin-balance' && Number.isFinite(event.data.balance)) {
      balanceChanged = true;
      balance.textContent = event.data.balance.toLocaleString('ru-RU');
    }
  });

  document.addEventListener('click', event => {
    if (event.target.closest('#topup, #menuTopup')) {
      event.preventDefault();
      event.stopImmediatePropagation();
      event.target.closest('.menu')?.querySelector('#menuX')?.click();
      openAdmin();
    }
  }, true);

  function addMenuItems(menu) {
    const list = menu?.querySelector('.menu-list');
    if (!list) return;

    list.querySelector('[data-modded-menu]')?.remove();
    const group = document.createElement('div');
    group.dataset.moddedMenu = '';
    group.innerHTML = `<div class="menu-sep"></div>
      ${account?.isAdmin && readModdedSettings().showAdmin !== false ? '<button type="button" class="menu-item" data-admin>Админка</button>' : ''}
      ${account?.isOwner && readModdedSettings().showOwnerAdmin !== false ? '<a class="menu-item" href="#/mod/owner">Овнерка</a>' : ''}
      <button type="button" class="menu-item" data-modes>Режимы мода</button>`;
    group.addEventListener('click', event => {
      const control = event.target.closest('button, a');
      if (!control) return;
      menu.querySelector('#menuX')?.click();
      if (control.matches('a')) {
        if (control.hash === location.hash) showMode();
      } else if (control.hasAttribute('data-admin')) openAdmin();
      else openModes();
    });
    list.append(group);
  }

  const view = document.querySelector('#view');
  let caseScene;
  let caseStateObserver;
  let caseResizeObserver;
  let reelResize;
  let openingReels;
  const cinematicRarities = new Set(['legendary', 'og']);
  const chestOpenTime = 8.4;
  // The saved client delays its transform while it stages the standard case intro.
  const caseIntroSeconds = {normal: 1.18, lite: .64};

  function hasCinematicDrop({casePrice, drops}) {
    if (!Number.isFinite(casePrice)) return false;
    const threshold = Math.round(casePrice * 100) * 5;
    return drops?.some(({item}) => cinematicRarities.has(item?.rarity) &&
      Math.round(item.price * 100) * 4 > threshold);
  }

  function showCaseCinematic() {
    const strips = view.querySelector('#strips');
    const open = view.querySelector('#open');
    if (!strips?.parentNode || !open || !document.body.classList.contains('locked')) return;

    const layer = document.createElement('div');
    layer.className = 'modded-case-cinematic';
    const video = document.createElement('video');
    video.src = '/experiment/griffin-case.mp4?v=' + encodeURIComponent(build || '');
    video.playsInline = true;
    video.preload = 'auto';
    const settings = readModdedSettings();
    const hasIntro = strips.querySelector('.roulette.v2') && !settings.fast;
    const lite = document.documentElement.classList.contains('lite') || reduceButtonMotion.matches;
    const intro = hasIntro ? caseIntroSeconds[lite ? 'lite' : 'normal'] : 0;
    const prepareAt = chestOpenTime - intro - .05;
    video.muted = settings.sound === false;
    video.volume = Math.max(0, Math.min(1, (Number(settings.volume ?? 100) || 0) / 100));
    video.setAttribute('aria-hidden', 'true');
    layer.append(video);
    document.body.append(layer);

    return new Promise(resolve => {
      let frame;
      let spinFrame;
      let deadline;
      let placeholder;
      let reels;
      let skip;
      let frozen = false;
      let spinning = false;
      let closed = false;
      const lifetime = new AbortController();
      const {signal} = lifetime;

      function close() {
        if (closed) return;
        closed = true;
        lifetime.abort();
        observer.disconnect();
        clearTimeout(deadline);
        if (frame !== undefined) {
          if (video.cancelVideoFrameCallback) video.cancelVideoFrameCallback(frame);
          else cancelAnimationFrame(frame);
        }
        cancelAnimationFrame(spinFrame);
        video.pause();
        if (placeholder?.isConnected) placeholder.replaceWith(strips);
        document.body.classList.remove('modded-case-video');
        if (layer.classList.contains('is-playing')) {
          layer.classList.remove('is-playing');
          setTimeout(() => layer.remove(), 400);
        } else {
          layer.remove();
        }
        resolve();
      }

      const observer = new MutationObserver(() => {
        if (!document.body.classList.contains('locked') || !open.isConnected) close();
        else if (skip) {
          skip.hidden = !open.classList.contains('skip');
          skip.disabled = open.disabled;
        }
      });
      observer.observe(document.body, {attributes: true, attributeFilter: ['class']});
      observer.observe(open, {attributes: true, attributeFilter: ['class', 'disabled']});
      window.addEventListener('pagehide', close, {once: true, signal});

      function reveal() {
        if (!frozen || !spinning) return;
        layer.classList.add('is-frozen');
        reels.classList.add('is-spinning');
      }

      function prepareReels() {
        if (closed || reels) return;
        if (!strips.isConnected) return close();

        placeholder = document.createElement('div');
        placeholder.style.height = strips.getBoundingClientRect().height + 'px';
        strips.before(placeholder);

        reels = document.createElement('div');
        reels.className = 'modded-cinematic-reels';
        skip = document.createElement('button');
        skip.type = 'button';
        skip.className = 'btn ghost';
        skip.textContent = 'Пропустить';
        skip.hidden = true;
        skip.addEventListener('click', () => open.click(), {signal});
        reels.append(strips, skip);
        layer.append(reels);
        document.body.classList.add('modded-case-video');

        function revealOnSpin() {
          const strip = strips.querySelector('.strip');
          spinning = strip?.getAnimations().some(animation =>
            animation.playState === 'running' && animation.currentTime > 0 &&
            Number.isFinite(animation.effect?.getTiming().iterations) &&
            animation.effect.getKeyframes().some(keyframe => keyframe.transform));
          if (spinning) reveal();
          else spinFrame = requestAnimationFrame(revealOnSpin);
        }

        spinFrame = requestAnimationFrame(revealOnSpin);
        resolve();
      }

      function freeze() {
        if (closed || frozen) return;
        frozen = true;
        clearTimeout(deadline);
        video.pause();
        prepareReels();
        reveal();
      }

      function atVideoFrame(position) {
        if (position >= prepareAt) prepareReels();
        if (position >= chestOpenTime) freeze();
        else nextFrame();
      }

      function nextFrame() {
        if (closed || frozen) return;
        if (video.requestVideoFrameCallback) {
          frame = video.requestVideoFrameCallback((_, metadata) => atVideoFrame(metadata.mediaTime));
        } else {
          frame = requestAnimationFrame(() => atVideoFrame(video.currentTime));
        }
      }

      deadline = setTimeout(close, 2200);
      video.addEventListener('playing', () => {
        layer.classList.add('is-playing');
        clearTimeout(deadline);
        deadline = setTimeout(close, 12000);
        nextFrame();
      }, {once: true, signal});
      video.addEventListener('ended', freeze, {once: true, signal});
      video.addEventListener('error', close, {once: true, signal});
      video.play().catch(() => {
        if (closed || video.muted) return close();
        video.muted = true;
        video.play().catch(close);
      });
    });
  }

  function syncCaseCover() {
    const firstReel = caseScene?.querySelector('#strips .roulette');
    if (!firstReel) return;
    const coverSize = Math.min(224, firstReel.offsetHeight * 1.6, caseScene.clientWidth * .64);
    caseScene.style.setProperty('--modded-cover-y', firstReel.offsetTop + firstReel.offsetHeight / 2 + 'px');
    caseScene.style.setProperty('--modded-cover-size', coverSize + 'px');
    caseScene.style.setProperty('--modded-reel-top', firstReel.offsetTop + 'px');
    caseScene.style.setProperty('--modded-reel-left', firstReel.offsetLeft + 'px');
    caseScene.style.setProperty('--modded-reel-width', firstReel.offsetWidth + 'px');
    caseScene.style.setProperty('--modded-reel-height', firstReel.offsetHeight + 'px');
    caseScene.style.setProperty('--modded-reel-radius', getComputedStyle(firstReel).borderRadius);
  }

  function syncCasePhase() {
    if (!caseScene?.isConnected) return;
    const locked = document.body.classList.contains('locked');
    const spinning = view.querySelector('#open.skip');
    const result = caseScene.querySelector('.r-card.win');
    const phase = locked ? (spinning ? 'spin' : 'opening') : result ? 'result' : 'idle';
    if (caseScene.dataset.phase !== phase) caseScene.dataset.phase = phase;
    if (openingReels?.isConnected && phase !== 'opening') {
      const ghost = openingReels;
      openingReels = null;
      ghost.animate([{opacity: 1}, {opacity: 0}], {duration: 235, easing: motionEase}).finished
        .then(() => ghost.remove(), () => ghost.remove());
    }
  }

  function installCaseScene() {
    if (caseScene?.isConnected) return;
    caseStateObserver?.disconnect();
    caseResizeObserver?.disconnect();
    caseScene = null;
    if (view.dataset.page !== 'case' || motionOff()) return;
    const strips = view.querySelector('#strips');
    const art = view.querySelector('#caseArt');
    const open = view.querySelector('#open');
    if (!strips?.firstElementChild || !art || !open) return;
    caseScene = document.createElement('div');
    caseScene.className = 'modded-case-scene';
    strips.before(caseScene);
    caseScene.append(strips, art);
    syncCaseCover();
    syncCasePhase();
    caseStateObserver = new MutationObserver(syncCasePhase);
    caseStateObserver.observe(open, {attributes: true, attributeFilter: ['class']});
    caseStateObserver.observe(document.body, {attributes: true, attributeFilter: ['class']});
    caseResizeObserver = window.ResizeObserver ? new ResizeObserver(syncCaseCover) : null;
    caseResizeObserver?.observe(strips);
  }

  function snapshotReels(strips) {
    const ghost = document.createElement('div');
    ghost.className = 'modded-reel-ghost';
    ghost.setAttribute('aria-hidden', 'true');
    for (const reel of strips.children) {
      const strip = reel.querySelector('.strip');
      const width = strip?.firstElementChild?.offsetWidth;
      if (!width) continue;
      const oldReel = reel.cloneNode(false);
      const oldStrip = strip.cloneNode(false);
      const style = getComputedStyle(strip);
      const position = new DOMMatrixReadOnly(style.transform === 'none' ? undefined : style.transform).m41;
      const step = width + (parseFloat(style.columnGap) || 0);
      const first = Math.max(0, Math.floor(-position / step) - 1);
      const last = first + Math.ceil(reel.clientWidth / step) + 3;
      oldStrip.style.transform = `translateX(${position + first * step}px)`;
      oldStrip.style.opacity = style.opacity;
      for (let index = first; index < Math.min(last, strip.children.length); index++) {
        oldStrip.append(strip.children[index].cloneNode(true));
      }
      const marker = reel.querySelector('.marker');
      if (marker) oldReel.append(marker.cloneNode(true));
      oldReel.append(oldStrip);
      ghost.append(oldReel);
    }
    return ghost;
  }

  function holdCaseReels() {
    if (!caseScene?.isConnected || motionOff()) return;
    caseScene.querySelector('.modded-reel-ghost')?.remove();
    openingReels?.remove();
    openingReels = snapshotReels(caseScene.querySelector('#strips'));
    caseScene.append(openingReels);
  }

  document.addEventListener('click', event => {
    const count = event.target.closest('#countSeg button[data-n]');
    if (!count || !caseScene?.isConnected || motionOff() || count.disabled) return;
    if (count.classList.contains('on')) {
      event.stopImmediatePropagation();
      return;
    }
    const scene = caseScene;
    const strips = scene.querySelector('#strips');
    const from = scene.getBoundingClientRect().height;
    const ghost = snapshotReels(strips);
    reelResize?.cancel();
    scene.querySelector('.modded-reel-ghost')?.remove();
    // The downloaded client replaces the rails synchronously in its click handler.
    requestAnimationFrame(() => {
      if (!scene.isConnected || !count.classList.contains('on')) return;
      scene.append(ghost);
      scene.dataset.resizing = '';
      syncCaseCover();
      syncCasePhase();
      const to = strips.getBoundingClientRect().height;
      const height = scene.animate([{height: from + 'px'}, {height: to + 'px'}], {
        duration: 310, easing: motionEase,
      });
      reelResize = height;
      ghost.animate([{opacity: 1}, {opacity: 0}], {duration: 195, easing: 'ease-out'}).onfinish = () => ghost.remove();
      height.onfinish = () => {
        if (reelResize !== height) return;
        delete scene.dataset.resizing;
        reelResize = null;
      };
    });
  }, true);

  let viewTransition;
  let changingRoute = false;
  let routeVersionForMotion = 0;
  let pageArrival = Promise.resolve();
  let wingTexture;
  let catalogReturn;

  const caseRoute = /^#\/case\/\d+$/;
  const isHome = hash => !hash || hash === '#/';

  view.addEventListener('click', event => {
    const card = event.target.closest('#cases .case-card[href]');
    if (!card || !isHome(location.hash) || !caseRoute.test(card.hash) ||
        event.defaultPrevented || event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    catalogReturn = {
      hash: card.hash,
      offset: card.getBoundingClientRect().top,
      partnerScroll: card.closest('#pcRow')?.scrollLeft,
      focus: event.detail === 0,
    };
  }, true);

  function restoreCatalogPosition(previous) {
    if (!previous || !isHome(location.hash)) return;
    const card = view.querySelector(`#cases .case-card[href="${previous.hash}"]`);
    if (!card || card.hidden) return;
    const row = card.closest('#pcRow');
    if (row && previous.partnerScroll != null) row.scrollTo({left: previous.partnerScroll, behavior: 'instant'});
    window.scrollBy({top: card.getBoundingClientRect().top - previous.offset, behavior: 'instant'});
    if (previous.focus) card.focus({preventScroll: true});
  }

  function loadWingTexture() {
    if (!wingTexture) {
      const image = new Image();
      image.fetchPriority = 'low';
      image.src = '/img/up-wing.webp';
      wingTexture = image.decode().catch(() => {});
    }
    return wingTexture;
  }

  function installUpgradeWings() {
    if (view.dataset.page !== 'upgrade') return;
    const ring = view.querySelector('.ring-wrap');
    if (!ring || ring.hasAttribute('data-modded-wings')) return;
    ring.dataset.moddedWings = 'loading';
    Promise.all([pageArrival, loadWingTexture()]).then(() => {
      if (!ring.isConnected || view.dataset.page !== 'upgrade') return;
      ring.dataset.moddedWings = 'ready';
      if (motionOff()) return;
      for (const wing of ring.querySelectorAll(':scope > .gw')) {
        const opacity = getComputedStyle(wing).opacity;
        const left = wing.classList.contains('l');
        wing.animate([
          {opacity: 0, rotate: left ? '-7deg' : '7deg', translate: left ? '8px 5px' : '-8px 5px'},
          {opacity, rotate: '0deg', translate: '0 0'},
        ], {duration: 285, easing: motionEase});
      }
    });
  }

  new MutationObserver(() => {
    installCaseScene();
    installUpgradeWings();
  }).observe(view, {childList: true});
  if (window.requestIdleCallback) requestIdleCallback(loadWingTexture, {timeout: 1800});

  function visiblePage() {
    return modeShell.hidden ? view : modeView;
  }

  function waitForView() {
    const loading = () => visiblePage().querySelector(':scope > .skeleton, #cases .skeleton');
    if (!loading()) return Promise.resolve();
    return new Promise(resolve => {
      let timer;
      const finish = () => {
        clearTimeout(timer);
        observer.disconnect();
        resolve();
      };
      const observer = new MutationObserver(() => { if (!loading()) finish(); });
      observer.observe(view, {childList: true, subtree: true});
      observer.observe(modeView, {childList: true, subtree: true});
      timer = setTimeout(finish, 180);
    });
  }

  async function waitForCaseCards() {
    const firstCards = [...view.querySelectorAll('#cases .case-card > img')].slice(0, 6);
    if (firstCards.every(image => image.complete)) return;
    let timer;
    await Promise.race([
      Promise.all(firstCards.map(image => image.decode().catch(() => {}))),
      new Promise(resolve => { timer = setTimeout(resolve, 120); }),
    ]);
    clearTimeout(timer);
  }

  function transitionView(event) {
    if (changingRoute || !event.isTrusted || document.body.classList.contains('locked')) return;
    const from = new URL(event.oldURL).hash;
    const to = new URL(event.newURL).hash || '#/';
    if (from === to || location.hash && location.hash !== to) return;
    const version = ++routeVersionForMotion;
    const root = document.documentElement;
    const backward = to === '#/';
    const returnCase = backward && caseRoute.test(from);
    const previous = returnCase && catalogReturn?.hash === from ? catalogReturn : null;
    if (!isHome(from) || catalogReturn?.hash !== to) catalogReturn = null;
    viewTransition?.skipTransition();
    if (reduceButtonMotion.matches || document.hidden) {
      if (previous) setTimeout(async () => {
        await waitForView();
        if (version === routeVersionForMotion) restoreCatalogPosition(previous);
      }, 0);
      return;
    }
    function finish() {
      if (version !== routeVersionForMotion) return;
      root.classList.remove('modded-changing-view', 'modded-backward');
      viewTransition = null;
      if (returnCase && !motionOff()) {
        view.querySelector(`.case-card[href="${from}"]`)?.animate([
          {scale: 1}, {scale: 1.025, offset: .45}, {scale: 1},
        ], {duration: 260, easing: motionEase});
      }
    }
    function playEntry() {
      root.classList.remove('modded-changing-view', 'modded-backward');
      viewTransition = null;
      pageArrival = new Promise(resolve => {
        requestAnimationFrame(async () => {
          try {
            await waitForView();
            if (version !== routeVersionForMotion) return;
            restoreCatalogPosition(previous);
            if (backward && !root.classList.contains('lite')) await waitForCaseCards();
            if (version !== routeVersionForMotion) return;
            const entry = visiblePage().animate([
              {opacity: .46, translate: backward ? '-16px 0' : '16px 0'},
              {opacity: 1, translate: '0 0'},
            ], {duration: 270, easing: motionEase});
            await entry.finished.catch(() => {});
            finish();
          } finally {
            resolve();
          }
        });
      });
    }
    if (!document.startViewTransition || root.classList.contains('lite') ||
        document.querySelector('dialog[open], .menu, .sheet')) {
      playEntry();
      return;
    }
    root.classList.add('modded-changing-view');
    root.classList.toggle('modded-backward', backward);
    try {
      viewTransition = document.startViewTransition(async () => {
        if (version !== routeVersionForMotion) return;
        changingRoute = true;
        try {
          window.dispatchEvent(new HashChangeEvent('hashchange', {oldURL: event.oldURL, newURL: event.newURL}));
        } finally {
          changingRoute = false;
        }
        await waitForView();
        if (version !== routeVersionForMotion) return;
        restoreCatalogPosition(previous);
        if (backward) await waitForCaseCards();
      });
    } catch {
      playEntry();
      return;
    }
    event.stopImmediatePropagation();
    viewTransition.ready.catch(() => {});
    pageArrival = viewTransition.finished.then(finish, finish);
  }
  window.addEventListener('hashchange', transitionView, true);

  const smoothLists = '#cases, #upList, #upMine, #mysList, #mysPool, #cdInv';
  const upgradeSlots = '#slotIn, #slotOut';
  const staticPanels = '#topDropMain, #lbTop, #mysSlot, #mysCap, #mysRange, #cdSlot, ' + upgradeSlots;
  const stableCards = '.case-card[href], .item[data-id]';
  const softLabels = '#pct, #rlbl, #open, #upRightHint, #upMineN';
  const listPositions = new WeakMap();
  const labelText = new WeakMap();
  const upgradeIconMotions = new WeakMap();
  const upgradeIconSlots = new Set();
  let upgradeIconFrame;
  let upgradeIconVersion = 0;

  function riseIn(element, delay = 0) {
    return element.animate([{opacity: .64, translate: '0 3px'}, {opacity: 1, translate: '0 0'}], {
      duration: 180, delay, easing: motionEase, fill: 'backwards',
    });
  }

  function nudgeUpgradeValue(element) {
    return element.animate([{translate: '0 3px'}, {translate: '0 0'}], {duration: 180, easing: motionEase});
  }

  function slotImageKey(children) {
    const images = children.find(child => child instanceof Element && child.matches('.imgs'));
    return images ? [...images.querySelectorAll('img')].map(image => image.getAttribute('src')).join('\n') : '';
  }

  function bounceUpgradeIcons(slots) {
    if (view.dataset.page !== 'upgrade' || view.hidden || motionOff() ||
        document.body.classList.contains('locked')) return;
    const version = ++upgradeIconVersion;
    const images = [...slots].flatMap(slot => [...slot.querySelectorAll('.imgs img')]);
    function bounce() {
      if (version !== upgradeIconVersion || motionOff() || document.body.classList.contains('locked')) return;
      for (const image of images) {
        if (!image.isConnected || !image.naturalWidth) continue;
        const previous = upgradeIconMotions.get(image);
        if (previous?.playState === 'running') continue;
        upgradeIconMotions.set(image, nudgeUpgradeValue(image));
      }
    }
    if (images.every(image => image.complete)) bounce();
    else Promise.all(images.map(image => image.decode().catch(() => {}))).then(bounce);
  }

  function scheduleUpgradeIcons(slots) {
    for (const slot of slots) upgradeIconSlots.add(slot);
    if (upgradeIconFrame) return;
    upgradeIconFrame = requestAnimationFrame(() => {
      upgradeIconFrame = null;
      bounceUpgradeIcons(upgradeIconSlots);
      upgradeIconSlots.clear();
    });
  }

  function cardKey(card) {
    return card.getAttribute('href') || card.dataset.id;
  }

  function snapshotCards(list) {
    const positions = new Map();
    for (const card of list.querySelectorAll(stableCards)) {
      const rect = card.getBoundingClientRect();
      if (rect.height && rect.bottom > 0 && rect.top < innerHeight && rect.right > 0 && rect.left < innerWidth) {
        positions.set(cardKey(card), {card, rect});
        if (positions.size === 12) break;
      }
    }
    return positions;
  }

  function captureContent(event) {
    if (motionOff() || !view.contains(event.target)) return;
    view.querySelectorAll(smoothLists).forEach(list => listPositions.set(list, snapshotCards(list)));
    view.querySelectorAll(softLabels).forEach(label => labelText.set(label, label.textContent));
    const arc = view.querySelector('#arc');
    if (arc && !arc.hasAttribute('data-modded-retained')) {
      const {strokeDasharray, stroke} = getComputedStyle(arc);
      arc.style.setProperty('--modded-prior-dash', strokeDasharray);
      arc.style.setProperty('--modded-prior-stroke', stroke);
    }
    const go = view.querySelector('#go');
    if (go && !go.disabled) {
      const {background, color, boxShadow} = getComputedStyle(go);
      go.style.setProperty('--modded-go-background', background);
      go.style.setProperty('--modded-go-color', color);
      go.style.setProperty('--modded-go-shadow', boxShadow);
    }
  }
  document.addEventListener('click', captureContent, true);
  document.addEventListener('input', captureContent, true);

  function animateList(list) {
    const before = listPositions.get(list);
    if (!before || motionOff()) return;
    const after = snapshotCards(list);
    listPositions.set(list, after);
    for (const [key, {card, rect}] of after) {
      const old = before.get(key)?.rect;
      if (!old) {
        card.animate([{opacity: .6, translate: '0 4px'}, {opacity: 1, translate: '0 0'}], {duration: 190, easing: motionEase});
        continue;
      }
      const x = old.left - rect.left;
      const y = old.top - rect.top;
      if (Math.abs(x) + Math.abs(y) < 2) continue;
      card.animate([{translate: x + 'px ' + y + 'px'}, {translate: '0 0'}], {duration: 250, easing: motionEase});
    }
  }

  function keepImages(previous, current) {
    const key = image => {
      const src = image.getAttribute('src');
      return current.matches(upgradeSlots) ? src?.replace('/img/brainrots/s/', '/img/brainrots/') : src;
    };
    const images = new Map();
    for (const node of previous) {
      if (!(node instanceof Element)) continue;
      const children = node.matches('img') ? [node] : node.querySelectorAll('img');
      for (const image of children) {
        if (!image.complete || !image.naturalWidth) continue;
        const src = key(image);
        const entries = images.get(src) || [];
        entries.push(image);
        images.set(src, entries);
      }
    }
    if (!images.size) return;
    for (const image of current.querySelectorAll('img')) {
      const entries = images.get(key(image));
      const index = entries?.findIndex(old => {
        if (image.isEqualNode(old)) return true;
        const attributes = ['alt', 'class', 'loading', 'decoding', 'width', 'height', 'srcset'];
        return !image.hasAttribute('style') && (!old.style.length ||
          old.style.length === 1 && old.style.getPropertyValue('--pet-glow')) &&
          attributes.every(name => image.getAttribute(name) === old.getAttribute(name));
      }) ?? -1;
      if (index < 0) continue;
      const [old] = entries.splice(index, 1);
      if (image !== old) image.replaceWith(old);
    }
  }

  function softenLabel(label) {
    const text = label.textContent;
    const previous = labelText.get(label);
    if (label.matches('#pct, #rlbl') && previous &&
        (!text || view.querySelector('#slotOut[data-modded-retained]'))) {
      if (!text && previous === 'Проигрыш') view.querySelector('#rc').dataset.moddedSettling = '';
      if (previous !== text) label.textContent = previous;
      return;
    }
    if (label.id === 'rlbl' && text && text !== 'Проигрыш') view.querySelector('#rc')?.removeAttribute('data-modded-settling');
    labelText.set(label, text);
    if (!previous || previous === text || motionOff() || label.closest('.hidden, [hidden]')) return;
    const elements = label.id === 'open' ? label.querySelectorAll(':scope > span') : [label];
    for (const element of elements) {
      if (label.id === 'pct' && label.closest('.ring-center').querySelector('#rlbl').textContent === 'шанс') {
        nudgeUpgradeValue(element);
      } else if (label.id !== 'pct') riseIn(element);
    }
    return true;
  }

  function preserveUpgradeTarget(slot, before, after) {
    if (slot.id !== 'slotOut') return;
    const arc = view.querySelector('#arc');
    const go = view.querySelector('#go');
    if (slot.textContent.includes('подбираю') && before.some(node => node instanceof Element && node.matches('.imgs'))) {
      slot.dataset.moddedRetained = '';
      if (arc?.style.getPropertyValue('--modded-prior-dash')) arc.dataset.moddedRetained = '';
      if (go?.style.getPropertyValue('--modded-go-background')) go.dataset.moddedRetained = '';
      slot.classList.add('full');
      slot.replaceChildren(...before);
    } else if (slot.hasAttribute('data-modded-retained') && after.length) {
      delete slot.dataset.moddedRetained;
      arc?.removeAttribute('data-modded-retained');
      go?.removeAttribute('data-modded-retained');
    }
  }

  const appearedCards = new WeakSet();
  function revealArtwork(image, duration = 210) {
    if (!image || motionOff()) return;
    const ready = image.animate([
      {opacity: 0, translate: '0 5px', scale: .95},
      {opacity: 1, translate: '0 0', scale: 1},
    ], {duration, fill: 'backwards', easing: motionEase});
    ready.pause();
    ready.currentTime = 0;
    image.decode().catch(() => {}).then(() => {
      if (image.isConnected) ready.play();
      else ready.cancel();
    });
  }

  function revealResultSheet(sheet) {
    const result = sheet.querySelector('.result-row');
    if (!result) return;
    result.querySelectorAll('.result-card > img').forEach(image => revealArtwork(image, 280));
  }

  const petImages = 'img:is([src*="/img/brainrots/"], [src*="/session-img/"], [src$="/custom/horseman.webp"])';
  let petPalette;
  const petColors = new Map();
  const colorSample = document.createElement('canvas');
  colorSample.width = colorSample.height = 16;
  const colorContext = colorSample.getContext('2d', {willReadFrequently: true});
  const colorQueue = new Set();
  let colorWork;

  function samplePetColor(image) {
    const source = image.currentSrc || image.src;
    const url = new URL(source, location.origin);
    const catalogColor = url.pathname.startsWith('/img/brainrots/') && petPalette?.[url.pathname.split('/').pop()];
    if (catalogColor) {
      image.style.setProperty('--pet-glow', catalogColor);
      return;
    }
    if (url.origin !== location.origin || !colorContext) return;
    const key = url.pathname.replace('/brainrots/s/', '/brainrots/') + url.search;
    if (!petColors.has(key)) {
      let color;
      try {
        colorContext.clearRect(0, 0, 16, 16);
        colorContext.drawImage(image, 0, 0, 16, 16);
        const pixels = colorContext.getImageData(0, 0, 16, 16).data;
        const colors = new Map();
        for (let i = 0; i < pixels.length; i += 4) {
          const r = pixels[i], g = pixels[i + 1], b = pixels[i + 2];
          const high = Math.max(r, g, b), low = Math.min(r, g, b), chroma = high - low;
          if (pixels[i + 3] < 160 || high < 28) continue;
          const hue = !chroma ? 0 : high === r ? (g - b) / chroma + 6 : high === g ? (b - r) / chroma + 2 : (r - g) / chroma + 4;
          const bucket = chroma < 20 ? -1 : Math.round(hue * 2) % 12;
          const weight = chroma < 20 ? .22 : .4 + chroma / 100;
          const total = colors.get(bucket) || [0, 0, 0, 0];
          total[0] += weight;
          total[1] += r * weight;
          total[2] += g * weight;
          total[3] += b * weight;
          colors.set(bucket, total);
        }
        const best = [...colors.values()].sort((a, b) => b[0] - a[0])[0];
        if (best) {
          const rgb = best.slice(1).map(value => value / best[0]);
          const brighten = Math.max(1, 195 / Math.max(...rgb));
          color = `rgb(${rgb.map(value => Math.min(255, Math.round(value * brighten))).join(' ')})`;
        }
      } catch {}
      if (petColors.size >= 640) petColors.delete(petColors.keys().next().value);
      petColors.set(key, color);
    }
    const color = petColors.get(key);
    if (color) image.style.setProperty('--pet-glow', color);
  }

  function schedulePetColor(image) {
    colorQueue.add(image);
    if (colorWork) return;
    function flushColors() {
      colorWork = 0;
      let remaining = 8;
      for (const queued of colorQueue) {
        colorQueue.delete(queued);
        if (queued.isConnected && queued.complete && queued.naturalWidth) samplePetColor(queued);
        if (--remaining === 0) break;
      }
      if (colorQueue.size) colorWork = requestAnimationFrame(flushColors);
    }
    colorWork = requestAnimationFrame(flushColors);
  }

  const petObserver = new IntersectionObserver(entries => {
    for (const {target, isIntersecting} of entries) {
      if (!target.isConnected || isIntersecting) petObserver.unobserve(target);
      if (isIntersecting && target.complete && target.naturalWidth) schedulePetColor(target);
    }
  }, {rootMargin: '80px'});

  nativeFetch('/experiment/pet-palette.json?v=' + encodeURIComponent(build || '')).then(response => response.ok ? response.json() : null)
    .then(palette => {
      if (!palette) return;
      petPalette = palette;
      document.querySelectorAll(petImages).forEach(image => petObserver.observe(image));
    }).catch(() => {});

  function observePetImages(node) {
    if (!(node instanceof Element)) return;
    if (node.matches(petImages)) petObserver.observe(node);
    else node.querySelectorAll(petImages).forEach(image => petObserver.observe(image));
  }
  document.addEventListener('load', event => {
    if (event.target instanceof HTMLImageElement && event.target.matches(petImages)) {
      petObserver.observe(event.target);
    }
  }, true);

  const mysteryArtObserver = new MutationObserver(records => {
    const image = records[0]?.target;
    if (!image?.isConnected || !image.getAttribute('src') ||
        image.closest('.mys-stage.shuffling, .mys-stage.charging')) return;
    revealArtwork(image);
  });
  new MutationObserver(() => {
    mysteryArtObserver.disconnect();
    const image = view.querySelector('#mysImg');
    if (image) mysteryArtObserver.observe(image, {attributes: true, attributeFilter: ['src']});
  }).observe(view, {childList: true});

  const disclosureMotion = new WeakMap();
  function animateDisclosure(event) {
    const summary = event.target.closest('details > summary');
    if (!summary || event.target.closest('a, button, input') || motionOff()) return;
    const details = summary.parentElement;
    event.preventDefault();
    const previous = disclosureMotion.get(details);
    const opening = previous ? !previous.opening : !details.open;
    const from = details.getBoundingClientRect().height;
    previous?.animation.cancel();
    details.open = true;
    const to = opening ? details.getBoundingClientRect().height :
      summary.getBoundingClientRect().height + details.offsetHeight - details.clientHeight;
    const animation = details.animate([
      {height: from + 'px', overflow: 'hidden'},
      {height: to + 'px', overflow: 'hidden'},
    ], {duration: 235, easing: motionEase});
    disclosureMotion.set(details, {opening, animation});
    animation.onfinish = () => {
      details.open = opening;
      disclosureMotion.delete(details);
    };
  }
  document.addEventListener('click', animateDisclosure);
  frame.addEventListener('load', () => frame.contentDocument?.addEventListener('click', animateDisclosure));

  const toasts = document.querySelector('#toasts');
  let toastDrag;
  let ignoredToast;
  let ignoreToastClickUntil = 0;
  toasts.addEventListener('pointerdown', event => {
    const toast = event.target.closest('.toast.show');
    if (!toast || !event.isPrimary || event.button !== 0) return;
    toastDrag = {toast, id: event.pointerId, x: event.clientX, y: event.clientY,
      dx: 0, lastX: event.clientX, lastAt: event.timeStamp, speed: 0, moved: false};
    toast.setPointerCapture(event.pointerId);
  });
  toasts.addEventListener('pointermove', event => {
    const drag = toastDrag;
    if (!drag || event.pointerId !== drag.id) return;
    const offset = event.clientX - drag.x;
    const vertical = Math.abs(event.clientY - drag.y);
    drag.moved ||= Math.max(Math.abs(offset), vertical) > 6;
    drag.speed = (event.clientX - drag.lastX) / Math.max(1, event.timeStamp - drag.lastAt);
    drag.lastX = event.clientX;
    drag.lastAt = event.timeStamp;
    if (!drag.toast.hasAttribute('data-modded-drag') && (offset < 6 || vertical > offset)) return;
    drag.dx = Math.max(0, offset);
    drag.toast.dataset.moddedDrag = '';
    drag.toast.style.setProperty('--toast-x', drag.dx + 'px');
    if (drag.expiry) return;
    drag.expiry = new MutationObserver(() => {
      if (drag.toast.classList.contains('show')) return;
      drag.toast.classList.add('show');
      finishToastDrag({type: 'expire', pointerId: drag.id, timeStamp: performance.now()});
    });
    drag.expiry.observe(drag.toast, {attributes: true, attributeFilter: ['class']});
  });
  function finishToastDrag(event) {
    const drag = toastDrag;
    if (!drag || event.pointerId !== drag.id) return;
    toastDrag = null;
    const {toast, dx} = drag;
    drag.expiry?.disconnect();
    if (drag.moved) {
      ignoredToast = toast;
      ignoreToastClickUntil = performance.now() + 350;
    }
    if (!toast.hasAttribute('data-modded-drag')) return;
    const left = toast.getBoundingClientRect().left;
    delete toast.dataset.moddedDrag;
    toast.style.removeProperty('--toast-x');
    const speed = event.timeStamp - drag.lastAt < 100 ? drag.speed : 0;
    const dismiss = event.type === 'expire' || event.type === 'pointerup' && (dx > 56 || dx > 24 && speed > .55);
    const end = dismiss ? dx + Math.max(16, innerWidth - left + 16) : 0;
    const duration = dismiss ? Math.min(270, Math.max(120, (end - dx) / Math.max(.85, speed))) : 185;
    const animation = toast.animate([
      {translate: dx + 'px 0', opacity: 1},
      {translate: end + 'px 0', opacity: dismiss ? .15 : 1},
    ], {duration: reduceButtonMotion.matches ? 1 : duration, easing: motionEase, fill: 'forwards'});
    animation.onfinish = () => {
      if (dismiss) toast.remove();
      animation.cancel();
    };
  }
  toasts.addEventListener('pointerup', finishToastDrag);
  toasts.addEventListener('pointercancel', finishToastDrag);
  toasts.addEventListener('lostpointercapture', finishToastDrag);
  toasts.addEventListener('click', event => {
    if (!ignoredToast?.contains(event.target) || performance.now() >= ignoreToastClickUntil) return;
    event.stopImmediatePropagation();
  }, true);

  const entranceObserver = new IntersectionObserver(entries => {
    for (const {target, isIntersecting} of entries) {
      if (!isIntersecting) continue;
      entranceObserver.unobserve(target);
      if (!motionOff() && target.isConnected && !target.getAnimations().length) riseIn(target);
    }
  }, {rootMargin: '16px'});
  const enteringCards = '.case-card, .items > .item, .section-head + .empty, #mysAfter > *, #cdRes:not(.hidden)';
  function observeCards(node, existingKeys) {
    if (!(node instanceof Element)) return;
    const cards = node.matches(enteringCards) ? [node] : node.querySelectorAll(enteringCards);
    for (const card of cards) {
      if (appearedCards.has(card) || existingKeys?.has(cardKey(card))) continue;
      appearedCards.add(card);
      entranceObserver.observe(card);
    }
  }

  // Keep decoded artwork and unchanged, display-only panels through the client's HTML replacements.
  const contentObserver = new MutationObserver(records => {
    const lists = new Set();
    const labels = new Set();
    const changedSlots = new Set();
    let chanceChanged = false;
    let multiplierUpdate;
    for (const record of records) {
      const target = record.target;
      if (!(target instanceof Element) || !target.isConnected) continue;
      if (target.matches(softLabels)) labels.add(target);
      if (target.id === 'mults' && record.addedNodes.length && record.removedNodes.length) multiplierUpdate ??= record;
      if (!target.closest('.strip, .modded-reel-ghost')) record.addedNodes.forEach(observePetImages);
      if (target === view || target === modeView || target.matches(smoothLists)) {
        for (const node of record.removedNodes) {
          if (!(node instanceof Element)) continue;
          if (node.matches(enteringCards)) entranceObserver.unobserve(node);
          node.querySelectorAll(enteringCards).forEach(card => entranceObserver.unobserve(card));
          if (node.matches(petImages)) petObserver.unobserve(node);
          node.querySelectorAll(petImages).forEach(image => petObserver.unobserve(image));
        }
      }
      if (!record.addedNodes.length) continue;
      if (record.removedNodes.length === 0 || target.matches(smoothLists)) {
        const keys = new Set();
        for (const node of record.removedNodes) {
          if (!(node instanceof Element)) continue;
          if (node.matches(stableCards)) keys.add(cardKey(node));
          node.querySelectorAll(stableCards).forEach(card => keys.add(cardKey(card)));
        }
        record.addedNodes.forEach(node => observeCards(node, keys));
      }
      if (!record.removedNodes.length) continue;
      if (target.matches(staticPanels)) {
        const before = [...record.removedNodes];
        const after = [...target.childNodes];
        if (target.matches(upgradeSlots)) {
          preserveUpgradeTarget(target, before, after);
          if (slotImageKey(before) !== slotImageKey([...target.childNodes])) changedSlots.add(target);
        }
        if (before.length === after.length && before.every((node, index) => node.isEqualNode(after[index]))) {
          target.replaceChildren(...before);
        } else {
          keepImages(before, target);
          if (target.matches('#mysCap, #mysRange') && target.textContent.trim() && !motionOff()) riseIn(target);
        }
      }
      if (target.matches(smoothLists)) {
        keepImages(record.removedNodes, target);
        lists.add(target);
      }
    }
    if (multiplierUpdate) {
      const row = multiplierUpdate.target;
      if (view.querySelector('#slotOut[data-modded-retained]')) {
        const buttons = [...multiplierUpdate.removedNodes].filter(node => node instanceof HTMLButtonElement);
        if (buttons.length) {
          buttons.forEach(button => { button.disabled = true; });
          row.dataset.moddedRetained = '';
          row.replaceChildren(...buttons);
        }
      } else {
        delete row.dataset.moddedRetained;
      }
    }
    lists.forEach(animateList);
    for (const label of labels) {
      const changed = softenLabel(label);
      if (changed && label.id === 'pct' && !view.querySelector('#slotOut[data-modded-retained]')) chanceChanged = true;
    }
    contentObserver.takeRecords();
    if (chanceChanged) scheduleUpgradeIcons(view.querySelectorAll(upgradeSlots));
    else if (changedSlots.size) scheduleUpgradeIcons(changedSlots);
  });
  contentObserver.observe(view, {childList: true, subtree: true});
  contentObserver.observe(document.querySelector('#livebar'), {childList: true, subtree: true});

  const modeShell = document.createElement('section');
  modeShell.id = 'modded-mode-shell';
  modeShell.hidden = true;
  modeShell.innerHTML = '<a class="back" href="#/">‹ К кейсам</a><div id="modded-mode-view"></div>';
  view.after(modeShell);
  const modeView = modeShell.querySelector('#modded-mode-view');
  contentObserver.observe(modeView, {childList: true, subtree: true});
  const modeNames = new Set(['mines', 'crash', 'square', 'pass', 'owner']);
  let runtimePromise;
  let presenceStarted = false;
  let routeVersion = 0;
  let currentMode = '';
  let modeBalance;

  function addModeAsset(element, url, attribute) {
    return new Promise((resolve, reject) => {
      element[attribute] = url + '?v=' + encodeURIComponent(build || '');
      element.onload = resolve;
      element.onerror = () => {
        element.remove();
        reject(new Error('Не удалось загрузить режим мода.'));
      };
      document.head.append(element);
    });
  }

  function loadModeRuntime() {
    if (runtimePromise) return runtimePromise;
    const style = document.createElement('link');
    style.rel = 'stylesheet';
    const script = document.createElement('script');
    script.dataset.modeRuntime = '1';
    runtimePromise = Promise.all([
      addModeAsset(style, '/modded-modes.css', 'href'),
      window.BGCreateAudio ? Promise.resolve() : addModeAsset(document.createElement('script'), '/ui-audio.js', 'src'),
    ]).then(() => addModeAsset(script, '/app.js', 'src')).then(() => {
      if (!window.BGModeRuntime) throw new Error('Режимы мода не запустились.');
      return window.BGModeRuntime;
    }).catch(error => {
      style.remove();
      script.remove();
      runtimePromise = null;
      throw error;
    });
    return runtimePromise;
  }

  function startModdedPresence() {
    if (presenceStarted) return;
    presenceStarted = true;
    loadModeRuntime().then(runtime => runtime.startPresence()).catch(() => { presenceStarted = false; });
  }

  function modeError(message) {
    const error = document.createElement('div');
    error.className = 'empty';
    error.textContent = message;
    modeView.replaceChildren(error);
  }

  async function showMode() {
    const version = ++routeVersion;
    if (location.hash === '#/mines') history.replaceState(null, '', '#/mod/mines');
    const mode = location.hash.slice('#/mod/'.length);
    if (!location.hash.startsWith('#/mod/') || !modeNames.has(mode)) {
      if (!currentMode) return;
      const refresh = modeBalance !== balance.textContent;
      currentMode = '';
      window.BGModeRuntime?.close();
      modeShell.hidden = true;
      view.hidden = false;
      modeView.replaceChildren();
      if (refresh) location.reload();
      return;
    }

    if (!currentMode) modeBalance = balance.textContent;
    currentMode = mode;
    window.BGModeRuntime?.close();
    modeShell.hidden = false;
    view.hidden = true;
    modeView.innerHTML = '<div class="skeleton"></div>';
    window.scrollTo(0, 0);
    if (['crash', 'square'].includes(mode) && readModdedSettings().customContent !== true) {
      modeError('Включи кастомный контент в меню «Режимы мода».');
      return;
    }

    try {
      const headers = telegram?.WebApp?.initData ? {Authorization: 'tma ' + telegram.WebApp.initData} : {};
      const [runtime, response] = await Promise.all([loadModeRuntime(), fetchModded('/api/me', {headers})]);
      if (version !== routeVersion) return;
      const me = await response.json();
      if (version !== routeVersion) return;
      if (!response.ok) { modeError(me.message || 'Режим недоступен.'); return; }
      if (mode === 'owner' && (!me.isOwner || readModdedSettings().showOwnerAdmin === false)) {
        modeError('Доступ только владельцу.');
        return;
      }
      if (mode === 'owner') modeView.replaceChildren();
      await runtime.open(mode, me, () => {
        if (location.hash === '#/mod/owner' && version === routeVersion) location.hash = '#/';
      });
    } catch (error) {
      if (version === routeVersion) modeError(error.message);
    }
  }

  window.addEventListener('hashchange', event => {
    if (currentMode && document.body.classList.contains('locked')) {
      history.replaceState(null, '', '#/mod/' + currentMode);
      event.stopImmediatePropagation();
      return;
    }
    if (location.hash === '#/mines' || (location.hash.startsWith('#/mod/') && modeNames.has(location.hash.slice('#/mod/'.length)))) {
      if (document.body.classList.contains('locked') && !currentMode) return;
      event.stopImmediatePropagation();
    }
    showMode();
  }, true);
  document.addEventListener('DOMContentLoaded', showMode, {once: true});

  const balance = document.querySelector('#balance');
  const balanceFormat = new Intl.NumberFormat('ru-RU', {maximumFractionDigits: 2});
  let balanceFrame;
  let displayedBalance;
  let targetBalanceText;

  function animateBalance() {
    const text = balance.textContent.trim();
    if (text === targetBalanceText) return;
    targetBalanceText = text;
    const target = Number(text.replace(/\s/g, '').replace(',', '.'));
    const from = displayedBalance;
    cancelAnimationFrame(balanceFrame);
    delete balance.dataset.moddedCount;
    if (!Number.isFinite(target) || !text) {
      displayedBalance = undefined;
      return;
    }
    if (from === undefined || from === target || motionOff()) {
      displayedBalance = target;
      return;
    }
    if (target > from && !document.body.classList.contains('streamer')) {
      const coin = balance.parentElement.querySelector('.coin')?.getBoundingClientRect();
      if (coin?.width) sparkAt(coin.left + coin.width / 2, coin.top + coin.height / 2, 8);
      balance.parentElement.animate([
        {boxShadow: '0 0 0 1px #34e08a85, 0 0 18px #34e08a44'},
        {boxShadow: '0 0 0 1px transparent, 0 0 18px transparent'},
      ], {duration: 500, easing: motionEase});
    }
    balance.dataset.moddedCount = balanceFormat.format(from);
    const start = performance.now();
    const duration = Math.min(820, 370 + Math.abs(target - from) / 36);
    let lastPaint = start;
    function frame(now) {
      const progress = Math.min(1, (now - start) / duration);
      if (progress === 1 || motionOff()) {
        displayedBalance = target;
        delete balance.dataset.moddedCount;
        return;
      }
      if (now - lastPaint >= 30) {
        lastPaint = now;
        displayedBalance = from + (target - from) * (1 - (1 - progress) ** 3);
        const value = Number.isInteger(from) && Number.isInteger(target) ? Math.round(displayedBalance) : displayedBalance;
        balance.dataset.moddedCount = balanceFormat.format(value);
      }
      balanceFrame = requestAnimationFrame(frame);
    }
    balanceFrame = requestAnimationFrame(frame);
  }
  animateBalance();
  new MutationObserver(animateBalance).observe(balance, {childList: true, characterData: true, subtree: true});

  new MutationObserver(records => {
    for (const record of records) {
      for (const node of record.addedNodes) {
        if (!(node instanceof HTMLElement)) continue;
        observePetImages(node);
        if (node.matches('.menu')) addMenuItems(node);
        if (node.matches('.sheet')) revealResultSheet(node);
        if (node.matches('.cbf') && caseScene?.isConnected && !view.hidden) caseScene.append(node);
      }
    }
  }).observe(document.body, {childList: true});
})();
