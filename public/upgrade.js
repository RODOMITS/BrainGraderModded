// Интерфейс апгрейдера. Сервер подтверждает шансы и определяет результат.
// Одна фабрика на экземпляр приложения. Общие функции остаются в замыкании app.js.
export function createUpgrade(env) {
  const {
    $, $$, api, bindSpeedSound, confirmBox, esc, fail, fmt, h, haptic, isLite,
    itemImg, itemImgBig, lockNav, newKey, nm, nmi, nmt, ogFx, ogTag, openDeposit,
    price, setBalance, sfx, sleep, speedSoundHtml, stale, state, tick, toast, view,
    boughtTag, reduced, prefs,
  } = env;

  const up = { selected: [], target: null, preset: 'x2', data: null, tab: 'mine', angle: 0, spinning: false, inv: [], shop: null, q: '', view: 'targets', coins: 0 };
  const upCat = { data: null, at: 0, p: null };
  const R = 110;
  const C = 2 * Math.PI * R;
  // BG с баланса к ставке: только к своим настоящим брейнротам (не тестовым) и если включено в настройках
  const coinsOn = () => !!state.cfg.upgrade.coins && up.selected.length > 0 && up.selected[0] > 0;
  const upCoins = () => (coinsOn() ? up.coins : 0);

  const riskColor = (ch) => (ch >= 45 ? 'var(--crystal)' : ch >= 25 ? 'var(--amber)' : 'var(--ember)');

  async function renderUpgrade(qs) {
    const t = state.render;
    ++targetsSeq;
    clearTimeout(coinsTimer);
    up.coinsPending = false;
    const pre = (qs.get('items') || qs.get('item') || '').split(',').map(Number).filter((x) => Number.isSafeInteger(x) && x !== 0);
    up.spinning = false; // если прошлый апгрейд прервали уходом со страницы — не зависаем
    up.selected = pre.length ? pre.slice(0, state.cfg.upgrade.maxItems) : up.selected;
    up.target = null;
    up.data = null;
    up.shop = null;
    up.q = '';
    up.view = 'targets';
    up.preset = 'x2';
    up.coins = 0;
    up._shown = 0;
    up._sigIn = up._sigOut = '';
    const ticks = Array.from({ length: 24 }, (_, i) => {
      const a = (i * 15 * Math.PI) / 180;
      const r1 = i % 6 === 0 ? 124 : 126;
      return `<line x1="${130 + Math.sin(a) * r1}" y1="${130 - Math.cos(a) * r1}" x2="${130 + Math.sin(a) * 129}" y2="${130 - Math.cos(a) * 129}"/>`;
    }).join('');
    view.innerHTML = `
      <div class="up-wrap" id="upWrap" data-tab="mine">
      <div class="seg up-seg" id="upSeg">
        <button data-t="mine">Мои брейнроты</button>
        <button data-t="right">Брейнроты</button>
      </div>
      <div class="up-col up-mine"><div class="section-head col-head"><h2>Мои брейнроты</h2><span class="muted" id="upMineN"></span></div><div id="upMine"></div></div>
      <div class="up-left">
      <div class="ring-wrap">
        <div class="gw l" aria-hidden="true"></div><div class="gw r" aria-hidden="true"></div>
        <svg viewBox="0 0 260 260" aria-hidden="true">
          <circle class="ring-disc" cx="130" cy="130" r="128"/>
          <g class="ring-ticks">${ticks}</g>
          <circle class="ring-track" cx="130" cy="130" r="${R}"/>
          <circle class="ring-arc" id="arc" cx="130" cy="130" r="${R}" transform="rotate(-90 130 130)" stroke-dasharray="0 ${C / 2} 0 ${C}"/>
        </svg>
        <div class="zone-hot" aria-hidden="true"></div>
        <div class="pointer" id="pointer"><div class="ptr-tail" id="ptrTail"></div></div>
        <div class="ring-center" id="rc"><div class="lbl" id="upBaseChance"></div><div class="pct" id="pct">0%</div><div class="lbl" id="rlbl">шанс</div></div>
        <div class="win-burst" id="winBurst" aria-hidden="true"></div>
      </div>
      <div class="slots">
        <div class="slot" id="slotIn"></div>
        <div class="arrow-between">›</div>
        <div class="slot" id="slotOut"></div>
      </div>
      <div class="up-coins hidden" id="upCoins">
        <span class="uc-lbl">+ BG к ставке</span>
        <span class="uc-in"><input id="ucVal" inputmode="decimal" autocomplete="off" placeholder="0"><i>BG</i></span>
        <span class="uc-chips"><button data-c="10">+10</button><button data-c="50">+50</button><button data-c="100">+100</button><button data-c="500">+500</button><button data-c="0" class="uc-x" aria-label="Убрать BG">✕</button></span>
      </div>
      <div class="mults" id="mults"></div>
      <div class="up-ctrl">${speedSoundHtml()}</div>
      <button class="btn" id="go" disabled>Апгрейд</button>
      </div>
      <div class="up-col up-right"><div class="section-head col-head"><h2>Брейнроты</h2><span class="muted" id="upRightHint"></span></div>
      <div class="seg up-rseg" id="upRSeg"><button data-v="targets">🎯 Цель апгрейда</button><button data-v="shop">🛒 Магазин</button></div>
      <input class="up-search hidden" id="upSearch" placeholder="Поиск брейнрота" autocomplete="off">
      <div id="upList"></div></div>
      </div>`;
    $('#pointer').style.transform = `rotate(${up.angle % 360}deg)`;
    up.angle = up.angle % 360;
    $$('#upSeg button').forEach((b) => (b.onclick = () => { up.tab = b.dataset.t; drawUpList(); }));
    $$('#upRSeg button').forEach((b) => (b.onclick = () => { if (up.spinning) return; up.view = b.dataset.v; drawRight(); }));
    $('#go').onclick = runUpgrade;
    bindCoins();
    bindSpeedSound(view);
    loadUpCatalog();
    // крылья плавно раскрываются при входе на страницу
    if (!reduced) { const rw = $('.ring-wrap'); rw?.classList.add('enter'); setTimeout(() => rw?.classList.remove('enter'), 1100); }
    try {
      up.inv = (await api('/api/inventory')).filter((i) => i.status === 'owned');
    } catch (e) {
      return fail(e);
    }
    if (stale(t)) return;
    up.selected = up.selected.filter((id) => up.inv.some((i) => i.id === id));
    up.tab = up.selected.length ? 'right' : 'mine';
    if (up.selected.length) await loadTargets();
    if (stale(t) || !$('#upSearch')) return;
    $('#upSearch').oninput = (e) => { up.q = e.target.value.trim().toLowerCase(); drawRight(); };
    drawUpgrade();
  }

  // Каталог целей (все брейнроты по цене + комиссия игрока): список целей и шансы считаем прямо на телефоне —
  // та же формула, что на сервере. Сервер следом присылает свой список (он главный), а при апгрейде шанс считает сам.
  function loadUpCatalog(force = false) {
    if (!force && upCat.data && Date.now() - upCat.at < 120_000) return Promise.resolve(upCat.data);
    if (upCat.p) return upCat.p;
    upCat.p = api('/api/upgrade/catalog').then((d) => { upCat.data = d; upCat.at = Date.now(); return d; }, () => upCat.data).finally(() => { upCat.p = null; });
    return upCat.p;
  }
  function upgradeOdds(raw, curve) {
    // Координаты в сотых долях процента. Округление совпадает с точностью интерфейса.
    const x = Math.round(raw * 100);
    const baseChance = x / 100;
    if (!curve) return { baseChance, chance: baseChance };
    let i = 1;
    while (i < curve.length - 1 && x > curve[i][0]) i++;
    const [x0, y0] = curve[i - 1];
    const [x1, y1] = curve[i];
    const y = y0 + Math.round((x - x0) * (y1 - y0) / (x1 - x0));
    return { baseChance, chance: y / 100 };
  }
  function localTargets(cat, inputUnits) {
    const k = inputUnits * (100 - cat.edge);
    const lo = Math.ceil(k / cat.maxChance);
    const hi = Math.floor(k / cat.minChance);
    const rows = [];
    for (const it of cat.items) {
      if (it.u < lo) continue;
      if (it.u > hi || rows.length >= 600) break;
      rows.push(it);
    }
    const out = (it) => ({ id: it.id, name: it.name, image: it.image, price: it.price, rarity: it.rarity, ...upgradeOdds(k / it.u, cat.chanceCurve) });
    const presets = cat.presets.map((p) => {
      const wanted = k / p.chance;
      let best = null;
      for (const r of rows) if (!best || Math.abs(r.u - wanted) < Math.abs(best.u - wanted)) best = r;
      const target = best ? out(best) : null;
      return { label: p.label, baseChance: p.chance, chance: target?.chance ?? upgradeOdds(p.chance, cat.chanceCurve).chance, target };
    });
    return { inputValue: inputUnits / 100, edge: cat.edge, chanceCurve: cat.chanceCurve, minChance: cat.minChance, maxChance: cat.maxChance, targets: rows.map(out), presets, local: true };
  }
  // Ставка в «копейках» по ценам из инвентаря (как на сервере: брейнроты + BG с баланса)
  function upInputUnits() {
    const chosen = up.inv.filter((i) => up.selected.includes(i.id));
    if (chosen.length !== up.selected.length) return 0;
    return chosen.reduce((a, i) => a + Math.round(i.item.price * 100), 0) + Math.round(upCoins() * 100);
  }
  // Выбрать цель в новом списке: та же, что была (если keep), иначе — по кнопке ×2 / ×3 …
  function pickTarget(data, prev, prevPreset) {
    const same = prev && data.targets.find((x) => x.id === prev.id);
    if (same) {
      up.target = same;
      // кнопка ×2 / ×3 … подсвечена, только если она и сейчас указывает на этого же брейнрота
      up.preset = data.presets.some((x) => x.label === prevPreset && x.target?.id === same.id) ? prevPreset : null;
      return;
    }
    const p = data.presets.find((x) => x.label === up.preset && x.target) || data.presets.find((x) => x.target);
    up.preset = p ? p.label : null;
    up.target = p ? p.target : null;
  }

  let targetsSeq = 0;
  // keep — добавили / убрали BG с баланса: цель (брейнрот) остаётся той же, меняется только шанс
  async function loadTargets({ keep = false } = {}) {
    clearTimeout(coinsTimer);
    up.coinsPending = false;
    const my = ++targetsSeq;
    const prev = keep ? up.target : null;
    const prevPreset = up.preset;
    up.data = null;
    up.target = null;
    up.loading = up.selected.length > 0;
    if (!up.selected.length) return;
    // сразу — свой подсчёт по каталогу (тестовые брейнроты — только с сервера)
    const units = up.selected[0] > 0 ? upInputUnits() : 0;
    if (units > 0 && upCat.data) {
      up.data = { ...localTargets(upCat.data, units), coins: upCoins() };
      up.loading = false;
      pickTarget(up.data, prev, prevPreset);
    }
    try {
      const coins = upCoins();
      const data = await api('/api/upgrade/targets', { method: 'POST', body: coins ? { ids: up.selected, coins } : { ids: up.selected } });
      if (my !== targetsSeq) return; // пока ждали, игрок уже выбрал другое — этот ответ устарел
      up.loading = false;
      // цель, которую игрок успел выбрать по быстрому списку, сохраняем
      const keepT = up.data?.local ? up.target : prev;
      const keepP = up.data?.local ? up.preset : prevPreset;
      up.data = data;
      pickTarget(data, keepT, keepP);
    } catch (e) {
      if (my === targetsSeq) up.loading = false;
      fail(e);
    }
  }

  // Шанс в центре круга и зелёная зона меняются плавно (~0,3 с), а не скачком.
  // Пока крутится — ничего не анимируем: круг ведёт сама крутка.
  let chanceTw = null;
  function tweenChance(to, arc) {
    const pct = $('#pct');
    const from = up._shown ?? 0;
    cancelAnimationFrame(chanceTw);
    const put = (v, end) => {
      pct.textContent = `${fmt(end ? to : Math.round(v * 100) / 100)}%`;
      if (!up.spinning) { arc.setAttribute('stroke-dasharray', zoneDash(v)); arc.style.stroke = riskColor(end ? to : v); }
      up._shown = v;
    };
    if (up.spinning || reduced || Math.abs(to - from) < 0.01 || !pct) return put(to, true);
    const t0 = performance.now();
    const D = 320;
    const step = (now) => {
      if (!pct.isConnected) return;
      const k = Math.min(1, (now - t0) / D);
      if (up.spinning) return put(to, true); // начали крутить посреди анимации — сразу точное значение
      put(from + (to - from) * (1 - Math.pow(1 - k, 3)), k >= 1);
      if (k < 1) chanceTw = requestAnimationFrame(step);
    };
    chanceTw = requestAnimationFrame(step);
  }

  function drawUpgrade({ lists = true } = {}) {
    const cfg = state.cfg.upgrade;
    const chance = up.target ? up.target.chance : 0;
    const arc = $('#arc');
    if (!arc) return;
    tweenChance(chance, arc);
    $('#rlbl').textContent = up.target ? 'шанс выигрыша' : 'выбери брейнрота';
    $('#upBaseChance').textContent = up.target?.baseChance == null ? '' : `База ${fmt(up.target.baseChance)}%`;

    const chosen = up.inv.filter((i) => up.selected.includes(i.id));
    const coins = upCoins();
    const sum = chosen.reduce((a, i) => a + i.item.price, 0) + coins;
    const slotIn = $('#slotIn');
    slotIn.classList.toggle('full', chosen.length > 0);
    const sigIn = chosen.map((i) => i.id).join(',');
    const sigOut = up.target ? String(up.target.id) : '';
    const bumpIn = sigIn && sigIn !== up._sigIn;
    const bumpOut = sigOut && sigOut !== up._sigOut;
    up._sigIn = sigIn;
    up._sigOut = sigOut;
    slotIn.innerHTML = chosen.length
      ? `<div class="imgs ${chosen.length === 1 ? 'one' : ''}">${chosen.map((i) => `<img src="${chosen.length === 1 ? itemImgBig(i.item.image) : itemImg(i.item.image)}" alt="">`).join('')}</div>
         <div>${chosen.length === 1 ? nmi(chosen[0].item) : `${chosen.length} брейнрота`}</div>${coins ? `<div class="uc-plus">+ ${fmt(coins)} BG с баланса</div>` : ''}${price(sum)}`
      : `<div class="t">Твоя ставка</div><div class="t">выбери до ${cfg.maxItems} своих брейнротов</div>`;
    const slotOut = $('#slotOut');
    slotOut.classList.toggle('full', !!up.target);
    slotOut.innerHTML = up.target
      ? `<div class="imgs one"><img src="${itemImgBig(up.target.image)}" alt=""></div><div>${nmi(up.target)}</div>${price(up.target.price)}`
      : `<div class="t">Цель</div><div class="t">${up.loading ? 'подбираю…' : chosen.length ? 'нет подходящих целей' : 'появится после выбора ставки'}</div>`;
    // новая ставка / новая цель — иконки подпрыгивают
    if (!reduced) {
      if (bumpIn) $('.imgs', slotIn)?.classList.add('bump');
      if (bumpOut) $('.imgs', slotOut)?.classList.add('bump');
    }

    const presets = up.data?.presets || cfg.presets.map((p) => ({ ...p, target: null }));
    $('#mults').innerHTML = presets
      .map((p) => `<button class="chip ${up.preset === p.label && up.target ? 'on' : ''}" data-p="${p.label}" ${p.target ? '' : 'disabled'}>${p.label} <small>${p.target ? fmt(p.target.chance) + '%' : '—'}</small></button>`)
      .join('');
    $$('#mults .chip').forEach((b) => {
      b.onclick = () => {
        const p = up.data?.presets.find((x) => x.label === b.dataset.p);
        if (!p?.target || up.spinning) return;
        up.preset = p.label;
        up.target = p.target;
        tick();
        drawUpgrade({ lists: false });
      };
    });
    // кнопка — только когда шансы подтвердил сервер (быстрый подсчёт на телефоне — лишь для показа списка)
    $('#go').disabled = !up.target || up.spinning || !!up.data?.local || up.coinsPending;
    drawCoins();
    $$('#upSeg button').forEach((b) => b.classList.toggle('on', b.dataset.t === up.tab));
    if (lists) drawUpList();
    else markRight();
  }

  // Поле «+ BG к ставке»: перерисовывается только видимость/значение, чтобы не сбивать ввод
  function drawCoins() {
    const box = $('#upCoins');
    if (!box) return;
    const on = coinsOn();
    box.classList.toggle('hidden', !on);
    if (!on) return;
    const inp = $('#ucVal', box);
    if (document.activeElement !== inp) inp.value = up.coins ? String(up.coins) : '';
    inp.disabled = up.spinning;
    $$('button', box).forEach((b) => (b.disabled = up.spinning));
    box.classList.toggle('on', up.coins > 0);
  }
  let coinsTimer = 0;
  function setCoins(v, { now = false } = {}) {
    const bal = Math.max(0, Math.floor((state.me?.balance || 0) * 100) / 100);
    let n = Math.round(Math.max(0, Number(v) || 0) * 100) / 100;
    const asked = n;
    if (n > bal) {
      n = bal;
      toast(bal ? `На балансе только ${fmt(bal)} BG` : 'На балансе нет BG', 'err', 2500);
    }
    // Цель уже выбрана — BG только повышают шанс на НЕЁ. Больше максимального шанса добавить нельзя
    const base = up.target && up.data && up.data.targets.find((x) => x.id === up.target.id);
    if (base) {
      const items = up.data.inputValue - (up.data.coins || 0); // стоимость брейнротов в ставке
      const factor = up.data.edge == null
        ? (base.baseChance ?? base.chance) / up.data.inputValue
        : (100 - up.data.edge) / base.price;
      const maxIn = up.data.maxChance / factor;
      const lim = Math.max(0, Math.floor((maxIn - items) * 100 + 1e-8) / 100);
      if (n > lim) {
        n = lim;
        toast(`Больше не добавить: шанс на ${nm(up.target)} уже максимальный — ${fmt(upgradeOdds(up.data.maxChance, up.data.chanceCurve).chance)}%`, 'err', 3000);
      }
      if (n < asked && $('#ucVal')) $('#ucVal').value = n ? String(n) : ''; // урезали — сразу видно, сколько добавлено
      // сразу показываем примерный шанс, точный придёт с сервера
      const raw = up.data.edge == null ? factor * (items + n)
        : Math.round((items + n) * 100) * (100 - up.data.edge) / Math.round(base.price * 100);
      up.target = { ...base, ...upgradeOdds(raw, up.data.chanceCurve) };
    }
    if (n === up.coins) { drawUpgrade({ lists: false }); return drawCoins(); }
    up.coins = n;
    up.coinsPending = true;
    ++targetsSeq; // ответ для предыдущей суммы больше не подходит
    drawUpgrade({ lists: false });
    clearTimeout(coinsTimer);
    // шансы пересчитываем, когда перестал вводить
    coinsTimer = setTimeout(async () => {
      if (!$('#upCoins') || up.spinning) return;
      await loadTargets({ keep: true });
      drawUpgrade();
    }, now ? 0 : 450);
  }
  function bindCoins() {
    const box = $('#upCoins');
    if (!box) return;
    const inp = $('#ucVal', box);
    inp.oninput = () => {
      inp.value = inp.value.replace(',', '.').replace(/[^0-9.]/g, '').replace(/(\..*)\./g, '$1').replace(/(\.\d{2})\d+/, '$1');
      setCoins(inp.value);
    };
    inp.onblur = () => drawCoins();
    $('.uc-chips', box).onclick = (e) => {
      const b = e.target.closest('button[data-c]');
      if (!b || up.spinning) return;
      tick();
      const c = Number(b.dataset.c);
      setCoins(c ? up.coins + c : 0, { now: true });
    };
  }

  function drawUpList() {
    $$('#upSeg button').forEach((b) => b.classList.toggle('on', b.dataset.t === up.tab));
    const w = $('#upWrap');
    if (w) w.dataset.tab = up.tab;
    drawMine();
    drawRight();
  }

  // Слева (на телефоне — вкладка): свои брейнроты — выбрать ставку.
  // Список рисуется один раз на инвентарь; при выборе меняются только отметки (раньше перерисовывалось всё — отсюда лаги)
  function drawMine() {
    const box = $('#upMine');
    if (!box) return;
    const max = state.cfg.upgrade.maxItems;
    $('#upMineN').textContent = up.inv.length ? `${up.inv.length} шт.` : '';
    if (!up.inv.length) {
      box.innerHTML = '<div class="empty">Пока нечего апгрейдить. Открой кейс или купи брейнрота справа<a class="btn" href="#/">К кейсам</a></div>';
      box.dataset.sig = '';
      return;
    }
    const sig = up.inv.map((i) => i.id).join(',');
    if (box.dataset.sig !== sig) {
      box.dataset.sig = sig;
      box.innerHTML = `<div class="items">${up.inv
        .map((i) => `<button class="item rar-${esc(i.item.rarity)}" data-id="${i.id}">${ogTag(i.item)}${boughtTag(i)}<img loading="lazy" decoding="async" src="${itemImg(i.item.image)}" alt=""><div class="n">${esc(nm(i.item))}</div>${price(i.item.price)}</button>`)
        .join('')}</div>`;
      box.onclick = async (ev) => {
        const b = ev.target.closest('.item[data-id]');
        if (!b || up.spinning) return;
        const id = Number(b.dataset.id);
        // тестовые и настоящие не смешиваем: выбрал другой вид — ставка начинается заново
        if (up.selected.length && (up.selected[0] < 0) !== (id < 0)) up.selected = [];
        if (up.selected.includes(id)) up.selected = up.selected.filter((x) => x !== id);
        else if (up.selected.length < state.cfg.upgrade.maxItems) up.selected.push(id);
        else return toast(`Можно поставить до ${state.cfg.upgrade.maxItems} брейнротов`, 'err', 3000);
        tick();
        markMine();
        const pending = loadTargets();
        drawUpgrade({ lists: !!up.data }); // ставка в слоте и цели (по каталогу) видны сразу, сервер подтвердит следом
        await pending;
        drawUpgrade();
      };
    }
    markMine(max);
  }
  function markMine(max = state.cfg.upgrade.maxItems) {
    const box = $('#upMine');
    if (!box) return;
    const full = up.selected.length >= max;
    for (const b of box.querySelectorAll('.item[data-id]')) {
      const sel = up.selected.includes(Number(b.dataset.id));
      b.classList.toggle('sel', sel);
      b.classList.toggle('dim', full && !sel);
    }
  }

  // Справа (на телефоне — вкладка «Брейнроты»): без ставки — магазин (купить за баланс), со ставкой — цели апгрейда.
  // Перерисовываем, только если поменялся сам список; выбор цели — просто отметка
  async function drawRight() {
    const box = $('#upList');
    if (!box) return;
    const search = $('#upSearch');
    const qy = up.q;
    const match = (it) => !qy || `${it.name} ${nmt(it)}`.toLowerCase().includes(qy);
    const paint = (sig, html, bind) => {
      if (box.dataset.sig === sig) return false;
      box.dataset.sig = sig;
      box.innerHTML = html;
      box.onclick = bind || null;
      return true;
    };
    const shopView = !up.selected.length || up.view === 'shop';
    $$('#upRSeg button').forEach((b) => {
      b.classList.toggle('on', (b.dataset.v === 'shop') === shopView);
      b.disabled = b.dataset.v === 'targets' && !up.selected.length;
    });
    if (shopView) {
      $('#upRightHint').textContent = 'купить за баланс';
      search.classList.remove('hidden');
      if (!up.shop) {
        paint('loading', '<div class="skeleton" style="height:160px"></div>');
        try { up.shop = await api('/api/shop'); } catch (e) { box.innerHTML = ''; box.dataset.sig = ''; return fail(e); }
        if (up.selected.length || !$('#upList')) return drawRight();
      }
      if (!up.shop.enabled) return void paint('shop-off', '<div class="empty">Выбери своего брейнрота слева — здесь появятся цели для апгрейда</div>');
      const list = up.shop.items.filter(match);
      // корзина: нажал на брейнрота — +1, «−» — убрать одного; купить всё разом кнопкой внизу
      up.cart = up.cart || new Map();
      const cartSig = [...up.cart].map(([k, v]) => `${k}:${v}`).join(',');
      paint(`shop|${qy}|${cartSig}`, `<div class="shop-warn">⚠️ <b>Брейнротов из магазина нельзя вывести.</b> Купленного можно поставить в апгрейд, сыграть в мистери или продать за ту же цену. А то, что выиграешь в апгрейде, выводится как обычно.</div>
        <div class="items">${list
          .map((it) => { const n = up.cart.get(it.id) || 0; return `<button class="item rar-${esc(it.rarity)} ${n ? 'in-cart' : ''}" data-id="${it.id}">${ogTag(it)}${n ? `<i class="cart-n">×${n}</i><i class="cart-minus" data-minus="${it.id}" role="button" aria-label="Убрать одного">−</i>` : ''}<img loading="lazy" decoding="async" src="${itemImg(it.image)}" alt=""><div class="n">${esc(nm(it))}</div>${price(it.price)}<small class="buy-lbl">${n ? '+ ещё' : '+ В корзину'}</small></button>`; })
          .join('') || '<div class="empty">Ничего не нашлось</div>'}</div>`, (ev) => {
        const m = ev.target.closest('[data-minus]');
        if (m) {
          const id = Number(m.dataset.minus);
          const n = (up.cart.get(id) || 0) - 1;
          if (n > 0) up.cart.set(id, n); else up.cart.delete(id);
          return drawRight();
        }
        const b = ev.target.closest('.item[data-id]');
        if (!b || up.spinning) return;
        const id = Number(b.dataset.id);
        const total = [...up.cart.values()].reduce((a, x) => a + x, 0);
        if (total >= 50) return toast('За раз — до 50 брейнротов', 'err');
        up.cart.set(id, (up.cart.get(id) || 0) + 1);
        haptic('light');
        drawRight();
      });
      drawCart();
      return;
    }
    $('#upRightHint').textContent = 'цель апгрейда';
    $('#shopCart')?.remove();
    if (!up.data) {
      // шансы ещё грузятся — оставляем прежний список, только без отметки
      $$('.item.sel', box).forEach((x) => x.classList.remove('sel'));
      return;
    }
    if (!up.data.targets?.length) {
      search.classList.add('hidden');
      paint('none', `<div class="empty">Нет подходящих брейнротов. Измени ставку</div>`);
      return;
    }
    search.classList.remove('hidden');
    const targets = up.data.targets.filter(match);
    paint(`t|${up.data.inputValue}|${qy}|${targets.map((it) => it.id + '/' + it.chance).join(',')}`, `<div class="items">${targets
      .map((it) => `<button class="item rar-${esc(it.rarity)}" data-id="${it.id}">${ogTag(it)}<img loading="lazy" decoding="async" src="${itemImg(it.image)}" alt=""><div class="n">${esc(nm(it))}</div>${price(it.price)}<small class="muted">${fmt(it.chance)}%</small></button>`)
      .join('') || '<div class="empty">Ничего не нашлось</div>'}</div>`, (ev) => {
      const b = ev.target.closest('.item[data-id]');
      if (!b || up.spinning || !up.data) return;
      up.target = up.data.targets.find((x) => x.id === Number(b.dataset.id));
      up.preset = up.data.presets.find((p) => p.target?.id === up.target.id)?.label || null;
      tick();
      drawUpgrade({ lists: false });
      markRight();
    });
    markRight();
  }
  function markRight() {
    const box = $('#upList');
    if (!box) return;
    const id = up.target?.id;
    for (const b of box.querySelectorAll('.item[data-id]')) b.classList.toggle('sel', Number(b.dataset.id) === id);
  }

  // Полоска корзины магазина: сколько выбрано, на сколько, «Очистить» и «Купить»
  function drawCart() {
    const box = $('#upList');
    if (!box) return;
    let bar = $('#shopCart');
    const cart = up.cart || new Map();
    const items = [...cart].map(([id, n]) => ({ it: up.shop?.items.find((x) => x.id === id), n })).filter((x) => x.it);
    if (!items.length) return void bar?.remove();
    const cnt = items.reduce((a, x) => a + x.n, 0);
    const sum = items.reduce((a, x) => a + x.n * x.it.price, 0);
    if (!bar) {
      bar = h('<div class="shop-cart" id="shopCart"></div>');
      box.after(bar);
    }
    bar.innerHTML = `<span class="grow">🛒 <b>${cnt}</b> шт. · ${price(sum)}</span><button class="link-btn" id="cartClear">Очистить</button><button class="btn small" id="cartBuy">Купить</button>`;
    $('#cartClear', bar).onclick = () => { up.cart.clear(); drawRight(); };
    $('#cartBuy', bar).onclick = () => buyCart(items, cnt, sum);
  }

  async function buyCart(items, cnt, sum) {
    if (up.spinning || up.buying) return;
    if ((state.me?.balance ?? 0) < sum) {
      toast('Недостаточно BG на балансе', 'err');
      return openDeposit();
    }
    const lines = items.map((x) => `• ${nmt(x.it)}${x.n > 1 ? ` ×${x.n}` : ''} — ${fmt(x.it.price * x.n)} BG`).join('\n');
    const ok = await confirmBox(`Купить ${cnt} шт. за ${fmt(sum)} BG?\n\n${lines}\n\nКупленных брейнротов вывести нельзя — их можно поставить в апгрейд, сыграть в мистери или продать за ту же цену.`, { ok: 'Купить' });
    if (!ok) return;
    up.buying = true;
    try {
      const r = await api('/api/shop/buy', { method: 'POST', body: { items: items.map((x) => ({ itemId: x.it.id, qty: x.n })), key: newKey() } });
      setBalance(r.balance);
      haptic('success');
      up.cart.clear();
      $('#shopCart')?.remove();
      const max = state.cfg.upgrade.maxItems;
      const room = Math.max(0, max - up.selected.length);
      up.inv = (await api('/api/inventory')).filter((i) => i.status === 'owned');
      r.bought.slice(0, room).forEach((b) => up.selected.push(b.inventoryId));
      toast(`Куплено ${r.bought.length} шт. — в инвентаре${room ? `, ${Math.min(room, r.bought.length)} выбрано для апгрейда` : ''}`);
      up.view = 'targets';
      await loadTargets();
      drawUpgrade();
    } catch (e) {
      fail(e);
    } finally {
      up.buying = false;
    }
  }



  // Зона выигрыша — внизу круга: дуга из «chance» процентов с серединой на 6 часах.
  // Число с сервера (0–100) ложится на круг так: начало зоны + roll × 3,6°.
  const zoneStart = (pct) => 180 - pct * 1.8; // градусы от 12 часов по часовой
  const zoneDash = (pct) => `0 ${(C * zoneStart(pct)) / 360} ${(C * pct) / 100} ${C}`;
  const ptrAngle = (pct, roll) => zoneStart(pct) + roll * 3.6;
  // Крутка: сразу быстро, дальше долгое плавное торможение; в самом конце стрелка чуть «проезжает» вперёд
  // и мягко возвращается на число с сервера. Откат всегда меньше расстояния до края зоны — стрелка
  // никогда не пересекает границу, результат на экране = результат на сервере.
  const ease = (x) => 1 - Math.pow(1 - x, 3);
  const SPIN_MAIN = 0.87; // доля времени на основной прокрут, остальное — возврат «на место»
  const smooth = (u) => u * u * (3 - 2 * u);
  // доля пути (0…1+o) в момент x (0…1); o — «проезд» в долях всего пути
  const spinCurve = (x, o) => (!o ? ease(x) : x <= SPIN_MAIN ? (1 + o) * ease(x / SPIN_MAIN) : 1 + o - o * smooth((x - SPIN_MAIN) / (1 - SPIN_MAIN)));
  const SPIN_OVERSHOOT = false; // «проезд» вперёд и откат назад в конце — выключен по просьбе владельца
  const UP_LIN = (() => { try { return CSS.supports('animation-timing-function', 'linear(0, 1)'); } catch { return false; } })();
  const SPIN_PTS = 120;
  // насколько стрелка «проезжает» вперёд, градусы: до 5°, но не дальше половины пути до ближайшего края зоны
  function overshootDeg(toAngle, zone) {
    if (!zone) return 0;
    const size = zone.pct * 3.6;
    const fa = ((toAngle % 360) + 360) % 360;
    const rel = (fa - zoneStart(zone.pct) + 720) % 360;
    const fwd = rel < size ? size - rel : 360 - rel;
    return Math.max(0, Math.min(5, fwd * 0.45));
  }

  // Разгон стрелки сразу по нажатию, пока ждём ответ сервера: за 0,3 с до скорости v (°/мс), дальше равномерно.
  // handoff() отдаёт угол и время кадра — основная крутка продолжает с той же скорости без рывка.
  function preRoll(v) {
    const ptr = $('#pointer');
    if (!ptr) return null;
    const T = 300;
    const L = 30000;
    const from = up.angle;
    const aT = from + (v * T) / 2;
    ptr.style.transition = 'none';
    const anim = ptr.animate([
      { transform: `rotate(${from}deg)`, offset: 0, easing: 'cubic-bezier(0.3333, 0, 0.6667, 0.3333)' },
      { transform: `rotate(${aT}deg)`, offset: T / L, easing: 'linear' },
      { transform: `rotate(${aT + v * (L - T)}deg)` },
    ], { duration: L, fill: 'forwards' });
    const at = (t) => (t < T ? from + (v * t * t) / (2 * T) : aT + v * (t - T));
    return {
      stop() { anim.cancel(); ptr.style.transform = `rotate(${up.angle}deg)`; },
      async handoff() {
        await anim.ready;
        let t = anim.currentTime || 0;
        if (t < T) { await sleep(T - t + 20); }
        // в кадре: угол разгона в этот момент — начало основной крутки
        await new Promise((res) => requestAnimationFrame(res));
        const time = document.timeline.currentTime;
        t = time - anim.startTime;
        const angle = at(t);
        return { angle, v, time, cancel: () => { ptr.style.transform = `rotate(${angle}deg)`; anim.cancel(); } };
      },
    };
  }

  // Стрелка крутится через Web Animations (на видеокарте — не дёргается, даже если телефон занят).
  // В кадре JS только читает угол: яркость хвоста, подсветка зоны, «сердцебиение» на финише.
  function spinPointer(toAngle, dur, zone, opt = {}) {
    const ptr = $('#pointer');
    const tail = $('#ptrTail');
    const wrap = $('.ring-wrap');
    const from = up.angle;
    return new Promise((res) => {
      if (!ptr) return res();
      ptr.style.transition = 'none';
      const total = toAngle - from;
      const osDeg = !SPIN_OVERSHOOT || reduced || total <= 0 ? 0 : overshootDeg(toAngle, zone);
      const o = total > 0 ? osDeg / total : 0;
      // одна и та же кривая и для стрелки, и для расчёта моментов щелчков
      const pts = Array.from({ length: SPIN_PTS + 1 }, (_, i) => spinCurve(i / SPIN_PTS, o));
      const curve = UP_LIN
        ? (x) => { const k = Math.min(SPIN_PTS - 1, Math.floor(x * SPIN_PTS)); return pts[k] + (pts[k + 1] - pts[k]) * (x * SPIN_PTS - k); }
        : (x) => spinCurve(x, o);
      const anim = UP_LIN
        ? ptr.animate([{ transform: `rotate(${from}deg)` }, { transform: `rotate(${toAngle}deg)` }], { duration: dur, easing: `linear(${pts.map((v) => v.toFixed(6)).join(', ')})`, fill: 'forwards' })
        : !osDeg
        ? ptr.animate([{ transform: `rotate(${from}deg)` }, { transform: `rotate(${toAngle}deg)` }], { duration: dur, easing: 'cubic-bezier(0.33, 1, 0.68, 1)', fill: 'forwards' })
        : ptr.animate([
            { transform: `rotate(${from}deg)`, easing: 'cubic-bezier(0.08, 0.7, 0.16, 1)' },
            { transform: `rotate(${toAngle + osDeg}deg)`, offset: SPIN_MAIN, easing: 'ease-in-out' },
            { transform: `rotate(${toAngle}deg)` },
          ], { duration: dur, fill: 'forwards' });
      // продолжение разгона: стартуем с того же кадра, где был разгон, и только потом убираем его
      if (opt.startTime != null) { try { anim.startTime = opt.startTime; } catch {} }
      opt.before?.();
      // звук: щелчок на каждом делении (15°) ровно в момент прохода стрелки (и туда, и обратно на откате).
      // На большой скорости — тише и через одно, к концу — громче и реже.
      const times = [];
      const strengths = [];
      if (total > 0) {
        const N = 8000;
        let prevA = from;
        let prevT = -1;
        for (let i = 1; i <= N; i++) {
          const a = from + total * curve(i / N);
          const b0 = Math.floor(prevA / 15), b1 = Math.floor(a / 15);
          if (b0 !== b1) {
            const line = (a > prevA ? b1 : b0) * 15;
            const t = ((i - 1 + (line - prevA) / (a - prevA)) / N) * dur / 1000;
            const gap = t - prevT;
            if (gap >= 0.03) {
              prevT = t;
              strengths.push(Math.max(0.3, Math.min(1, (gap - 0.015) / 0.12)));
              times.push(t);
            }
          }
          prevA = a;
        }
      }
      const ticks = sfx.spinTicks(times, strengths, { whoosh: false, lockAt: osDeg > 0.3 ? SPIN_MAIN * dur / 1000 : null });
      const zs = zone ? zoneStart(zone.pct) : 0;
      const zsize = zone ? zone.pct * 3.6 : 0;
      let prevA = from;
      let prevT = performance.now();
      let tailOp = -1;
      let hot = false;
      let tense = false;
      let over = false;
      const setCls = (c, on) => wrap && wrap.classList.toggle(c, on);
      const frame = (now) => {
        if (over || !ptr.isConnected) { if (!over) ticks.stop(); return; }
        const pr = anim.effect.getComputedTiming().progress;
        const a = pr == null ? toAngle : from + total * curve(pr);
        const speed = Math.abs(a - prevA) / Math.max(1, now - prevT); // градусов за мс
        const light = isLite() || document.body.classList.contains('streamer');
        if (tail && !isLite()) {
          const op = Math.round(Math.min(1, speed / 1.1) * 20) / 20;
          if (op !== tailOp) { tailOp = op; tail.style.opacity = op; }
        }
        // зона светится, когда стрелка медленно идёт по ней (на скорости не мигаем)
        if (zone && !light) {
          const inZone = (((a - zs) % 360) + 360) % 360 < zsize;
          const h = speed < 0.45 && inZone;
          if (h !== hot) { hot = h; setCls('hot', h); }
        }
        // последние секунды: центр круга «бьётся», как сердце
        const t2 = !light && speed < 0.12 && pr != null && pr > 0.4;
        if (t2 !== tense) { tense = t2; setCls('tense', t2); }
        prevA = a;
        prevT = now;
        requestAnimationFrame(frame);
      };
      requestAnimationFrame(frame);
      const done = () => {
        over = true;
        setCls('hot', false);
        setCls('tense', false);
        if (tail) tail.style.opacity = 0;
      };
      anim.finished.then(() => {
        done();
        ptr.style.transform = `rotate(${toAngle}deg)`;
        anim.cancel();
        up.angle = toAngle;
        res();
      }, () => { done(); ticks.stop(); res(); });
    });
  }
  // Финал обычного апгрейда: вспышка, стрелка «защёлкивается», при победе — зелёные искры
  function upFlash(won) {
    const wrap = $('.ring-wrap');
    if (!wrap) return;
    wrap.classList.remove('u-win', 'u-lose');
    void wrap.offsetWidth;
    wrap.classList.add(won ? 'u-win' : 'u-lose');
    const burst = $('#winBurst');
    if (burst && won && !reduced) {
      const n = 22;
      burst.innerHTML = Array.from({ length: n }, (_, i) => {
        const ang = (i / n) * 360 + Math.random() * 12;
        const dist = 110 + Math.random() * 80;
        return `<i style="--a:${ang}deg;--d:${dist}px;--s:${0.5 + Math.random() * 0.8};animation-delay:${Math.random() * 100}ms"></i>`;
      }).join('');
    }
  }
  const spinTo = (angle, turns) => up.angle - (up.angle % 360) + 360 * turns + angle;

  function setCenter(big, small, cls = '') {
    const rc = $('#rc');
    if (!rc) return;
    $('#upBaseChance').textContent = '';
    rc.className = 'ring-center ' + cls;
    $('#pct').textContent = big;
    $('#rlbl').textContent = small;
  }
  async function runUpgrade() {
    if (!up.target || up.spinning || up.data?.local || up.coinsPending) return;
    const t = state.render;
    up.spinning = true;
    drawUpgrade();
    const wrap = $('.ring-wrap');
    const arc = $('#arc');
    wrap.classList.remove('u-win', 'u-lose');
    lockNav(true);
    const fast = prefs.fast;
    // стрелка начинает разгоняться сразу по нажатию — не ждём ответа сервера
    // 03.12.2026: стрелка медленнее — разгон до 0,6°/мс (было 0,8), основной прокрут ~10,5 с (было ~9 с)
    const pre = reduced ? null : preRoll(fast ? 0.9 : 0.6);
    let r;
    try {
      const coins = upCoins();
      r = await api('/api/upgrade', { method: 'POST', body: { ids: up.selected, targetId: up.target.id, key: newKey(), ...(coins ? { coins } : {}) } });
    } catch (e) {
      pre?.stop();
      lockNav(false);
      up.spinning = false;
      drawUpgrade();
      return fail(e);
    }
    if (stale(t) || !$('#upBaseChance')) {
      pre?.stop();
      lockNav(false);
      up.spinning = false;
      up.coins = 0;
      up.selected = (r.inventoryIds || (r.inventoryId ? [r.inventoryId] : [])).slice(0, state.cfg.upgrade.maxItems);
      return;
    }
    $('#upBaseChance').textContent = r.baseChance == null ? '' : `База ${fmt(r.baseChance)}%`;
    arc.setAttribute('stroke-dasharray', zoneDash(r.chance));
    arc.style.stroke = riskColor(r.chance);
    $('#pct').textContent = `${fmt(r.chance)}%`;
    if (r.coins && r.balance != null) setBalance(r.balance);
    const won = (r.inventoryIds || []).length ? r.inventoryIds : r.inventoryId ? [r.inventoryId] : [];
    try {
      sfx.start();
      if (pre) {
        // продолжаем с той же скорости: длина пути подобрана так, чтобы попасть точно в число с сервера
        const h = await pre.handoff();
        const D = fast ? 3000 : 10500;
        let total = (h.v * D) / 3;
        total += ((((ptrAngle(r.chance, r.roll) - (h.angle + total)) % 360) + 540) % 360) - 180;
        if (total < 360) total += 360;
        up.angle = h.angle;
        await spinPointer(h.angle + total, (3 * total) / h.v, { pct: r.chance }, { startTime: h.time, before: h.cancel });
      } else {
        await spinPointer(spinTo(ptrAngle(r.chance, r.roll), 1), 700, { pct: r.chance });
      }
      if (stale(t)) return;

      setCenter(`${fmt(r.chance)}%`, r.won ? 'Победа' : 'Проигрыш', r.won ? 'won' : 'lost');
      upFlash(r.won);
      if (r.won && r.target?.rarity === 'og') ogFx.boom(wrap);
      else if (r.won) sfx.upWin();
      else sfx.upLose();
      haptic(r.won ? 'success' : 'error');
      if (r.won) toast(`Апгрейд удался! ${nmt(r.target)} уже в инвентаре`);
      await sleep(fast ? 1100 : 2200);
      lockNav(false);
      if (stale(t)) return;
      wrap.classList.remove('u-win', 'u-lose');
      setCenter('', '');
      up.selected = won.slice(0, state.cfg.upgrade.maxItems);
      up.coins = 0;
      up.spinning = false;
      try {
        up.inv = (await api('/api/inventory')).filter((i) => i.status === 'owned');
      } catch {}
      if (stale(t)) return;
      up.tab = up.selected.length ? 'right' : 'mine';
      await loadTargets();
      if (!stale(t)) drawUpgrade();
    } finally {
      lockNav(false);
      // Ушли со страницы — следующий экран апгрейда начнёт с чистого листа
      if (stale(t)) {
        up.spinning = false;
        up.coins = 0;
        up.selected = won.slice(0, state.cfg.upgrade.maxItems);
      }
    }
  }

  return { renderUpgrade };
}
