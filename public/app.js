// Brainrot Grader — Mini App. Без сборки и библиотек: один файл, работает в Telegram.
(() => {
  'use strict';

  const TG = window.Telegram && window.Telegram.WebApp;
  const DEV_ID = new URLSearchParams(location.search).get('dev'); // только для локальной разработки
  const modeRuntime = document.currentScript?.dataset.modeRuntime === '1';
  const view = document.getElementById(modeRuntime ? 'modded-mode-view' : 'view');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

  const state = { me: null, cfg: null, cases: null, timers: [], render: 0, busy: false };

  // ---------- Мелкие помощники ----------
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const h = (html) => {
    const t = document.createElement('template');
    t.innerHTML = html.trim();
    return t.content.firstElementChild;
  };
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const fmt = (n) => Number(n || 0).toLocaleString('ru-RU', { maximumFractionDigits: 2 });
  const COIN = '<img class="coin" src="/img/coin.webp" alt="BG">';
  // Грифоны на заставках: в Хэллоуин-оформлении — праздничные, выключили оформление — снова обычные
  const MASCOT = { gwLeft: '/img/giveaway-griffin.webp', gwRight: '/img/giveaway-griffin.webp', luck: '/img/sticker-luck.webp', pause: '/img/sticker-bg.webp' };
  const MASCOT_HW = { gwLeft: '/img/hw/griffin-witch.webp', gwRight: '/img/hw/griffin-pumpkinseat.webp', luck: '/img/hw/griffin-wizard.webp', pause: '/img/hw/griffin-ghost.webp' };
  const mascot = (k) => (state.cfg?.theme === 'halloween' ? MASCOT_HW : MASCOT)[k];
  const price = (n) => `<span class="price">${COIN}${fmt(n)}</span>`;
  // Картинки брейнротов 512×512, а в списках и лентах они 60–70 px: там берём уменьшенную копию (img/brainrots/s/…),
  // её телефон раскодирует в разы быстрее. Крупно (окно выигрыша, слоты апгрейда) — оригинал
  const itemImgBig = (src) => esc(src || '/img/unknown.svg');
  const itemImg = (src) => esc(src ? String(src).replace(/^\/img\/brainrots\/(?!s\/)/, '/img/brainrots/s/') : '/img/unknown.svg');
  const nm = item => item?.baseName || item?.name || '';
  const mutSlug = name => String(name).toLowerCase().replace(/[^a-z]+/g, '');
  const MUT_ICONS = ['gold', 'diamond', 'crystal', 'rainbow', 'lava', 'bloodrot', 'galaxy', 'candy', 'radioactive', 'cursed', 'yinyang', 'cyber', 'divine', 'phantom'];
  const mutTag = (item, inline = false) => {
    if (typeof item?.mutation !== 'string' || !item.mutation) return '';
    const slug = mutSlug(item.mutation);
    const label = esc(item.baseName ? item.mutation : slug.charAt(0).toUpperCase() + slug.slice(1));
    if (MUT_ICONS.includes(slug)) {
      const image = `<img ${inline ? 'class="mut-inl"' : ''} src="/img/mut/${slug}.webp" alt="${label}" title="${label}">`;
      return inline ? image : `<i class="mut-ico">${image}</i>`;
    }
    return inline ? ` <small class="muted">${label}</small>` : `<i class="mut-tag mut-${slug}" title="${label}">${label}</i>`;
  };
  const nmi = item => esc(nm(item)) + mutTag(item, true);
  const nmt = item => item?.mutation ? `${nm(item)} (${item.mutation})` : nm(item);
  function itemPicture(item, big = false) {
    const src = (big ? itemImgBig : itemImg)(item.image);
    return `<img ${big ? '' : 'loading="lazy"'} src="${src}" alt="">`;
  }
  // «OG» нарисовано по пикселям: в пиксельном шрифте O похожа на ноль, а G на шестёрку
  const OG_PATH = 'M1 0h4v1h-4zM8 0h4v1h-4zM0 1h2v1h-2zM4 1h2v1h-2zM7 1h2v1h-2zM11 1h2v1h-2zM0 2h2v1h-2zM4 2h2v1h-2zM7 2h2v1h-2zM0 3h2v1h-2zM4 3h2v1h-2zM7 3h2v1h-2zM10 3h3v1h-3zM0 4h2v1h-2zM4 4h2v1h-2zM7 4h2v1h-2zM11 4h2v1h-2zM0 5h2v1h-2zM4 5h2v1h-2zM7 5h2v1h-2zM11 5h2v1h-2zM1 6h4v1h-4zM8 6h4v1h-4z';
  const ogSvg = (fill = 'currentColor') => `<svg viewBox="0 0 13 7" shape-rendering="crispEdges" aria-hidden="true"><path d="${OG_PATH}" fill="${fill}"/></svg>`;
  const ogTag = (it) => (it?.rarity === 'og' ? `<i class="og-tag" title="OG">${ogSvg()}</i>` : '') + mutTag(it);
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const newKey = () =>
    (crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(36) + Math.random().toString(36).slice(2)).replace(/[^A-Za-z0-9-]/g, '').slice(0, 60);
  const haptic = (t) => { try { TG?.HapticFeedback?.notificationOccurred(t); } catch {} };
  const tick = () => { try { TG?.HapticFeedback?.selectionChanged(); } catch {} };
  const mmss = (sec) => {
    sec = Math.max(0, Math.round(sec));
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return m >= 60 ? `${Math.floor(m / 60)} ч ${m % 60} мин` : `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };
  const plural = (n, one, few, many) => {
    const a = Math.abs(n) % 100;
    const b = a % 10;
    return a > 10 && a < 20 ? many : b > 1 && b < 5 ? few : b === 1 ? one : many;
  };
  // Своё окно подтверждения (вместо системного Telegram): одно за раз, повторные нажатия не плодят окна
  let confirmOpen = null;
  const confirmBox = (text, { ok = 'Подтвердить', cancel = 'Отмена' } = {}) => {
    if (confirmOpen) return confirmOpen;
    confirmOpen = new Promise((res) => {
      const el = h(`<div class="confirm-ov" role="dialog" aria-modal="true">
          <div class="confirm-card"><p></p>
            <div class="btn-row"><button class="btn ghost" data-c="no"></button><button class="btn" data-c="yes"></button></div>
          </div></div>`);
      $('p', el).textContent = text;
      $('[data-c=no]', el).textContent = cancel;
      $('[data-c=yes]', el).textContent = ok;
      const done = (v) => {
        removeEventListener('keydown', onKey);
        el.classList.remove('show');
        setTimeout(() => el.remove(), 180);
        confirmOpen = null;
        res(v);
      };
      const onKey = (e) => { if (e.key === 'Escape') done(false); if (e.key === 'Enter') done(true); };
      el.addEventListener('click', (e) => { if (e.target === el) done(false); });
      $('[data-c=no]', el).onclick = () => done(false);
      $('[data-c=yes]', el).onclick = () => { tick(); done(true); };
      addEventListener('keydown', onKey);
      document.body.append(el);
      requestAnimationFrame(() => el.classList.add('show'));
      $('[data-c=yes]', el).focus({ preventScroll: true });
    });
    return confirmOpen;
  };
  const every = (ms, fn) => state.timers.push(setInterval(fn, ms));
  const stopTimers = () => { state.timers.forEach(clearInterval); state.timers = []; };
  const newRender = () => ++state.render;

  // ---------- Настройки игрока на этом устройстве: кейсы за раз, быстрый прокрут, звук, режим стримера ----------
  const SM_IDS = ['balance', 'pay', 'prices', 'spin', 'images', 'words'];
  function loadPrefs() {
    let p = {};
    try { p = JSON.parse(localStorage.getItem('bg_prefs') || '{}') || {}; } catch {}
    const v = Number(p.volume);
    const sm = p.sm && typeof p.sm === 'object' ? p.sm : {};
    return {
      count: [1, 3, 5].includes(p.count) ? p.count : 1,
      fast: !!p.fast,
      lite: typeof p.lite === 'boolean' ? p.lite : null,
      showAdmin: p.showAdmin !== false,
      showOwnerAdmin: p.showOwnerAdmin !== false,
      customContent: p.customContent === true,
      squareUpgrade: p.squareUpgrade === true,
      minesCount: Number.isInteger(p.minesCount) && p.minesCount>=1 && p.minesCount<=24 ? p.minesCount : 3,
      sound: p.sound !== false,
      volume: Number.isFinite(v) ? Math.min(100, Math.max(0, Math.round(v))) : 60,
      sm: {
        on: !!sm.on,
        hide: Object.fromEntries(SM_IDS.map((k) => [k, sm.hide?.[k] !== false])),
        blur: [1, 2, 3].includes(sm.blur) ? sm.blur : 2,
        hover: sm.hover !== false,
      },
    };
  }
  const prefs = loadPrefs();
  const liteMode = () => prefs.lite ?? Boolean(
    navigator.deviceMemory && navigator.deviceMemory <= 2 ||
    navigator.hardwareConcurrency && navigator.hardwareConcurrency <= 2 ||
    navigator.connection?.saveData || matchMedia('(prefers-reduced-motion: reduce)').matches
  );
  const applyLite = () => {
    document.documentElement.classList.toggle('lite', liteMode());
    if (state.cfg) {
      halloween(state.cfg.theme === 'halloween');
      autumn(state.cfg.theme === 'autumn');
      winter(state.cfg.theme === 'winter');
    }
  };
  const savePrefs = () => { try { localStorage.setItem('bg_prefs', JSON.stringify(prefs)); } catch {} };
  const applyAdminVisibility = () => document.documentElement.classList.toggle('admin-concealed', !prefs.showAdmin);
  if (!modeRuntime) applyAdminVisibility();

  // ---------- Звуки: синтезируем на лету, без файлов. Мягкие щелчки ленты и короткие аккорды ----------
  const sfx = window.BGCreateAudio(prefs);
  window.BGAdminFeedback = Object.freeze({
    unlock:()=>sfx.unlock(), click:pitch=>sfx.click(pitch),
    select:()=>sfx.click(1.25), success:()=>sfx.chime(.7), error:()=>sfx.upLose()
  });
  // Браузеры разрешают звук только после первого касания
  addEventListener('pointerdown', () => sfx.unlock(), { once: true, capture: true });
  // Звук нажатия на всё, что нажимается: кнопки, ссылки, карточки, переключатели
  const CLICKABLE = 'button, a[href], [role="button"], [role="switch"], label.chip, select';
  addEventListener('click', (e) => {
    const el = e.target.closest?.(CLICKABLE);
    if (!el || el.disabled || el.closest('[data-nosnd]')) return;
    if (modeRuntime && !el.closest('#modded-mode-shell, .owner-dialog')) return;
    const sw = el.matches('[role="switch"], .tgl');
    const wasOn = sw && (el.getAttribute('aria-checked') === 'true' || el.getAttribute('aria-pressed') === 'true');
    if (prefs.sound) sfx.click(sw ? (wasOn ? 0.8 : 1.25) : 1);
    // включили звук этим нажатием — подтверждаем щелчком уже после включения
    else setTimeout(() => prefs.sound && sfx.click(1.25), 0);
  }, true);
  const SOUND_ON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 9v6h4l5 4V5L8 9z"/><path d="M16.5 8.5a5 5 0 0 1 0 7"/><path d="M19 6a8.5 8.5 0 0 1 0 12"/></svg>';
  const SOUND_OFF = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 9v6h4l5 4V5L8 9z"/><path d="m17 9 5 6M22 9l-5 6"/></svg>';
  const SKIP_ICON = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M4 5l9 7-9 7zM13 5l9 7-9 7z"/></svg>';
  const FAST_ICON = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M13 2 4 14h6l-1 8 9-12h-6z"/></svg>';
  // Кнопки «Быстро» и «Звук» — одинаковые на кейсе и в апгрейдере
  function speedSoundHtml() {
    return `<button class="tgl ${prefs.fast ? 'on' : ''}" id="tFast" aria-pressed="${prefs.fast}" title="Быстрый прокрут">${FAST_ICON}<span>Быстро</span></button>
      <button class="tgl icon ${prefs.sound ? 'on' : ''}" id="tSound" aria-pressed="${prefs.sound}" aria-label="Звук">${prefs.sound ? SOUND_ON : SOUND_OFF}</button>`;
  }
  function bindSpeedSound(root) {
    $('#tFast', root).onclick = (e) => {
      prefs.fast = !prefs.fast;
      savePrefs();
      e.currentTarget.classList.toggle('on', prefs.fast);
      e.currentTarget.setAttribute('aria-pressed', prefs.fast);
      tick();
    };
    $('#tSound', root).onclick = (e) => {
      prefs.sound = !prefs.sound;
      savePrefs();
      const b = e.currentTarget;
      b.classList.toggle('on', prefs.sound);
      b.setAttribute('aria-pressed', prefs.sound);
      b.innerHTML = prefs.sound ? SOUND_ON : SOUND_OFF;
      if (prefs.sound) sfx.tick();
    };
  }

  // Если «Быстро»/«Звук» поменяли в настройках — обновляем кнопки на открытой странице
  function syncSpeedSound() {
    const f = $('#tFast');
    if (f) { f.classList.toggle('on', prefs.fast); f.setAttribute('aria-pressed', prefs.fast); }
    const b = $('#tSound');
    if (b) { b.classList.toggle('on', prefs.sound); b.setAttribute('aria-pressed', prefs.sound); b.innerHTML = prefs.sound ? SOUND_ON : SOUND_OFF; }
  }

  // ---------- Режим стримера: размываем то, к чему придирается модерация эфиров ----------
  // Каждая группа — список CSS-селекторов. Новый блок на сайте = добавить его селектор в нужную группу.
  const SM_CATS = [
    {
      id: 'balance',
      title: 'Баланс и доход',
      desc: 'Баланс в шапке и в профиле, реферальный доход и статистика профиля.',
      sel: ['#balance', '.bal-big', '.stats .stat b', '.ref-income-sum'],
    },
    {
      id: 'pay',
      title: 'Пополнение и вывод',
      desc: 'Кнопки пополнения и вывода размыты и не нажимаются, чтобы случайно не открыть их в эфире. История выводов тоже скрыта.',
      sel: ['#topup', '#pTopup', '#promoUse', '[data-a="withdraw"]', '#wdHistory', '.wd-layer'],
      block: ['#topup', '#pTopup', '#promoUse', '[data-a="withdraw"]'],
    },
    {
      id: 'prices',
      title: 'Цены и суммы',
      desc: 'Стоимость кейсов и брейнротов, «Топ-дроп дня», итог выпадения и суммы в пополнении.',
      sel: ['.price', '.td-price', '.total b', '#partnerBox .line .muted'],
    },
    {
      id: 'spin',
      title: 'Прокрутка и результат',
      desc: 'Лента открытия кейса, круг апгрейдера, мистери и окно с тем, что выпало. Самый узнаваемый кадр.',
      sel: ['.roulette', '.result-row', '.result-total', '.ring-wrap', '.mys-stage', '.mys-cap'],
    },
    {
      id: 'images',
      title: 'Картинки',
      desc: 'Кейсы и брейнроты чуть размыты: понятно, что на экране, но без витрины.',
      sel: ['#view img:not(.coin):not(.logo):not(.ava-img)', '.sheet img:not(.coin)'],
      half: true,
    },
    {
      id: 'words',
      title: 'Слова',
      desc: '«Кейс», «вывод», «пополнение», «апгрейд», «выигрыш», «дроп» и похожие — везде в тексте сайта.',
      sel: ['.smw'],
    },
  ];
  const SM_BLUR = [0, 4, 7, 11];
  // «Азартные» слова: русские основы и английские варианты, с любыми окончаниями
  const SM_WORDS = /(?<![\p{L}\p{N}])(?:кейс|ставк|выв(?:од|ед|ест|ел)|депозит|пополн|апгрейд|джекпот|казино|выигр|выйгр|проигр|рулетк|дроп|прокрут|крутк|шанс|лутбокс|cases?|upgrade|deposit|withdraw|jackpot|casino|drops?)[\p{L}\p{N}]*(?:-[\p{L}\p{N}]+)*/giu;
  const SM_SKIP = 'script,style,textarea,input,select,option,svg,.smw,[data-sm-skip]';

  const smWords = (() => {
    let obs = null;
    const wrap = (node) => {
      const t = node.nodeValue;
      if (!t || t.length < 3) return;
      SM_WORDS.lastIndex = 0;
      if (!SM_WORDS.test(t)) return;
      const parent = node.parentElement;
      if (!parent || parent.closest(SM_SKIP)) return;
      SM_WORDS.lastIndex = 0;
      const frag = document.createDocumentFragment();
      let last = 0;
      let m;
      while ((m = SM_WORDS.exec(t))) {
        if (m.index > last) frag.append(t.slice(last, m.index));
        const w = document.createElement('span');
        w.className = 'smw';
        w.textContent = m[0];
        frag.append(w);
        last = m.index + m[0].length;
      }
      if (last < t.length) frag.append(t.slice(last));
      node.replaceWith(frag);
    };
    const scan = (root) => {
      if (root.nodeType === 3) return wrap(root);
      if (root.nodeType !== 1 || root.closest(SM_SKIP)) return;
      const it = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
      const list = [];
      while (it.nextNode()) list.push(it.currentNode);
      list.forEach(wrap);
    };
    return {
      start() {
        if (obs) return;
        scan(document.body);
        // Срабатывает до отрисовки кадра, поэтому новое слово не успевает мелькнуть
        obs = new MutationObserver((muts) => {
          for (const m of muts) {
            if (m.type === 'characterData') scan(m.target);
            else m.addedNodes.forEach(scan);
          }
        });
        obs.observe(document.body, { childList: true, subtree: true, characterData: true });
      },
      stop() {
        obs?.disconnect();
        obs = null;
        $$('.smw').forEach((w) => {
          const p = w.parentNode;
          w.replaceWith(w.textContent);
          p?.normalize();
        });
      },
    };
  })();

  const smStyle = document.createElement('style');
  document.head.append(smStyle);
  const smHidden = (id) => prefs.sm.on && prefs.sm.hide[id];
  function applyStreamer() {
    const sm = prefs.sm;
    let css = '';
    if (sm.on) {
      const b = SM_BLUR[sm.blur];
      for (const c of SM_CATS) {
        if (!sm.hide[c.id]) continue;
        const sel = c.sel.join(',');
        css += `${sel}{filter:blur(${c.half ? b / 2 : b}px)!important;transition:filter .25s}`;
        if (c.id === 'words') css += '.smw{display:inline-block}';
        if (c.block) css += `${c.block.join(',')}{pointer-events:none!important;user-select:none}`;
        if (sm.hover) css += `@media (hover:hover){${c.sel.map((x) => x + ':hover').join(',')}{filter:none!important}}`;
      }
    }
    smStyle.textContent = css;
    document.body.classList.toggle('streamer', sm.on);
    if (sm.on && sm.hide.words) smWords.start();
    else smWords.stop();
  }
  // Пополнение/вывод, открытые не кнопкой (например, «Открыть» без денег), — тоже не открываем
  function payBlocked() {
    if (!smHidden('pay')) return false;
    toast('Пополнение и вывод скрыты режимом стримера. Выключить — в настройках', 'err', 3000);
    return true;
  }

  // ---------- Блокировка выхода, пока крутится кейс или апгрейд ----------
  let lastLockToast = 0;
  function lockNav(on) {
    state.locked = on;
    document.body.classList.toggle('locked', on);
    try {
      if (on) { TG?.enableClosingConfirmation?.(); TG?.BackButton?.hide(); }
      else { TG?.disableClosingConfirmation?.(); if ((location.hash || '#/') !== '#/') TG?.BackButton?.show(); }
    } catch {}
  }
  function lockedNotice() {
    if(state.welcomeOpen)return;
    if (Date.now() - lastLockToast < 1500) return;
    lastLockToast = Date.now();
    tick();
    toast('Дождись, пока закончится прокрутка', 'err', 2000);
  }
  // Клики по ссылкам, «+», меню и аватарке не срабатывают, пока идёт прокрутка
  document.addEventListener('click', (e) => {
    if(e.target.closest('.modded-welcome'))return;
    if (!state.locked) return;
    if (e.target.closest('a[href], #topup, #avatar, #menuBtn, .back')) {
      e.preventDefault();
      e.stopPropagation();
      lockedNotice();
    }
  }, true);
  const stale = (t) => t !== state.render;

  async function api(path, { method = 'GET', body, media = false } = {}) {
    const headers = { 'X-Play-Session': window.playSession, 'X-Custom-Content': prefs.customContent ? '1' : '0' };
    if (TG?.initData) headers.authorization = 'tma ' + TG.initData;
    else if (DEV_ID) headers.authorization = 'dev ' + DEV_ID;
    const multipart = body instanceof FormData;
    if (body !== undefined && !multipart) headers['content-type'] = 'application/json';
    let res;
    try {
      res = await fetch(path, { method, headers, body: multipart || body === undefined ? body : JSON.stringify(body) });
    } catch {
      throw new Error('Нет связи с сервером, проверь интернет');
    }
    if (res.ok && media) return res.blob();
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      if (data.error === 'site_closed') showClosed(data.mode);
      const e = new Error(data.message || `Ошибка ${res.status}`);
      e.code = data.error;
      e.data = data;
      throw e;
    }
    return data;
  }

  // ---------- Технический перерыв / в разработке ----------
  const CLOSED = {
    maintenance: { title: 'Технический перерыв', text: 'Обновляем Brainrot Grader. Баланс и брейнроты в сохранности. Загляни через несколько минут.' },
    development: { title: 'Сейчас в разработке', text: 'Brainrot Grader скоро откроется. Следи за новостями в нашем канале — запуск совсем скоро.' },
  };
  function showClosed(mode) {
    const c = CLOSED[mode] || CLOSED.maintenance;
    if ($('#closed')) return;
    $('#screamerOverlay')?.close();
    $('#buildUpdate')?.close();
    $('#moddedWelcomeTitle')?.closest('dialog')?.close();
    closeSheet();
    closeMenu();
    document.body.append(h(`
      <div class="closed" id="closed">
        <img src="/img/logo.svg?v=3" alt="Brainrot Grader">
        <h1><span class="closed-dot"></span>${esc(c.title)}</h1>
        <p>${esc(c.text)}</p>
        <button class="btn" onclick="location.reload()">Обновить</button>
      </div>`));
  }
  function adminModeStrip() {
    if (!state.me?.siteMode || state.me.siteMode === 'open') return;
    const c = CLOSED[state.me.siteMode];
    const title = esc(c ? c.title : state.me.siteMode);
    if (state.me.isAdmin) document.body.prepend(h(`<div class="mode-strip">Режим «${title}»: игроки не могут зайти, ты видишь сайт как админ</div>`));
    else if (state.me.isTester) document.body.prepend(h(`<div class="mode-strip tester">🧪 Ты тестер. ${title} — обычные игроки сейчас зайти не могут</div>`));
  }

  // ---------- Уведомления сверху: зелёные/красные, пропадают через 6 секунд или по нажатию ----------
  function toast(text, type = 'ok', ms = 6000) {
    const el = h(`<div class="toast ${type === 'err' ? 'err' : ''}" role="status"></div>`);
    el.textContent = text;
    $('#toasts').append(el);
    requestAnimationFrame(() => requestAnimationFrame(() => el.classList.add('show')));
    const close = () => {
      el.classList.remove('show');
      setTimeout(() => el.remove(), 300);
    };
    el.addEventListener('click', close);
    setTimeout(close, ms);
  }
  const fail = (e) => {
    haptic('error');
    toast(e.message || String(e), 'err');
  };

  // ---------- Нижняя шторка ----------
  let sheet = null;
  function openSheet(title, body, { onClose } = {}) {
    closeSheet();
    const ov = h('<div class="overlay"></div>');
    const sh = h('<div class="sheet" role="dialog" aria-modal="true"><div class="sheet-head"><h3></h3><button class="x" aria-label="Закрыть">×</button></div></div>');
    $('h3', sh).textContent = title;
    sh.append(body);
    document.body.append(ov, sh);
    requestAnimationFrame(() => requestAnimationFrame(() => { ov.classList.add('show'); sh.classList.add('show'); }));
    const close = () => {
      if (sheet?.sh !== sh) return;
      sheet = null;
      ov.classList.remove('show');
      sh.classList.remove('show');
      setTimeout(() => { ov.remove(); sh.remove(); }, 280);
      onClose?.();
    };
    ov.addEventListener('click', close);
    $('.x', sh).addEventListener('click', close);
    sheet = { sh, close, setTitle: (t) => ($('h3', sh).textContent = t) };
    return sheet;
  }
  function closeSheet() {
    sheet?.close();
  }

  // ---------- Шапка ----------
  function setBalance(n) {
    if (state.me) state.me.balance = n;
    $('#balance').textContent = fmt(n);
  }
  async function refreshMe() {
    state.me = await api('/api/me');
    setBalance(state.me.balance);
    return state.me;
  }
  // Аватарка: сначала копия с нашего сервера (/api/avatar), потом ссылка из Telegram.
  // Картинку показываем только если она реально загрузилась, иначе — первая буква имени.
  let avatarPromise = null;
  function tryImage(src) {
    return new Promise((done) => {
      const img = new Image();
      img.referrerPolicy = 'no-referrer';
      img.onload = () => done(img.naturalWidth > 0 ? src : null);
      img.onerror = () => done(null);
      img.src = src;
    });
  }
  function loadAvatar() {
    avatarPromise ||= (async () => {
      // Telegram provides this optional URL in the server-verified initData.
      const photo = state.me?.photoUrl;
      if (photo && /^https:\/\//.test(photo)) {
        const src = await tryImage(photo);
        if (src) return src;
      }
      try {
        const headers = TG?.initData ? { authorization: 'tma ' + TG.initData } : DEV_ID ? { authorization: 'dev ' + DEV_ID } : {};
        const r = await fetch('/api/avatar', { headers });
        if (r.ok && (r.headers.get('content-type') || '').startsWith('image/')) {
          const src = await tryImage(URL.createObjectURL(await r.blob()));
          if (src) return src;
        }
      } catch {}
      const url = state.me?.photoUrl;
      if (url && /^https:\/\//.test(url)) return tryImage(url);
      return null;
    })();
    return avatarPromise;
  }
  async function fillAvatar(el) {
    if (!el) return;
    el.textContent = (state.me?.firstName || state.me?.username || '?').slice(0, 1).toUpperCase();
    const src = await loadAvatar();
    if (!src || !el.isConnected) return;
    const img = document.createElement('img');
    img.className = 'ava-img';
    img.alt = '';
    img.referrerPolicy = 'no-referrer';
    img.src = src;
    el.replaceChildren(img);
  }

  // ---------- Меню (кнопка ≡ слева сверху) ----------
  // Новый режим = одна строка в MENU + его страница в route().
  // badge: 'NEW' — жёлтая метка; show: () => true/false — показывать ли пункт (например, только админам).
  const ICON = {
    cases: '<path d="M3 9h18v11H3z"/><path d="M5 9V5h14v4"/><path d="M10 13h4"/>',
    upgrade: '<circle cx="12" cy="12" r="9"/><path d="M12 16V8"/><path d="m8.5 11.5 3.5-3.5 3.5 3.5"/>',
    gift: '<rect x="3" y="8" width="18" height="4" rx="1"/><path d="M5 12v8h14v-8"/><path d="M12 8v12"/><path d="M12 8c-1.5-3-5-4-6-2s2 2.6 6 2c4 .6 7 0 6-2s-4.5-1-6 2z"/>',
    pass: '<path d="M4 7a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v2.5a2.5 2.5 0 0 0 0 5V17a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-2.5a2.5 2.5 0 0 0 0-5z"/><path d="m12 8.6.9 1.9 2.1.3-1.5 1.5.4 2.1-1.9-1-1.9 1 .4-2.1-1.5-1.5 2.1-.3z"/>',
    crash: '<path d="M3 19h18M4 15l5-5 4 3 6-8m-4 0h4v4"/>',
    mines: '<path d="M8 3h8l5 7-9 11L3 10zM3 10h18M8 3l4 18 4-18"/>',
    dice: '<rect x="3" y="3" width="18" height="18" rx="4"/><circle cx="8" cy="8" r="1.3"/><circle cx="16" cy="8" r="1.3"/><circle cx="12" cy="12" r="1.3"/><circle cx="8" cy="16" r="1.3"/><circle cx="16" cy="16" r="1.3"/>',
    mystery: '<rect x="4" y="4" width="16" height="16" rx="3"/><path d="M9.6 9.6a2.4 2.4 0 1 1 3.4 2.2c-.6.3-1 .8-1 1.5v.6"/><path d="M12 16.8h.01"/>',
    settings: '<path d="M4 7h10M18 7h2M4 17h4M12 17h8"/><circle cx="16" cy="7" r="2.2"/><circle cx="10" cy="17" r="2.2"/>',
    faq: '<circle cx="12" cy="12" r="9"/><path d="M12 11v6"/><path d="M12 7.5h.01"/>',
    friends: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c1-3.5 3.5-5.5 6.5-5.5s5.5 2 6.5 5.5"/><path d="M16 4.6a3.5 3.5 0 0 1 0 6.8"/><path d="M18.2 14.9c1.6.8 2.7 2.4 3.3 5.1"/>',
  };
  const MENU = [
    {
      group: 'Игры',
      items: [
        { id: 'home', label: 'Кейсы', href: '#/', icon: 'cases' },
        { id: 'upgrade', label: 'Апгрейдер', href: '#/upgrade', icon: 'upgrade' },
        { id: 'mystery', label: 'Мистери', href: '#/mystery', icon: 'mystery', show: () => state.cfg?.mystery?.enabled !== false },
        { id: 'tower', label: 'Гнездо Грифона', href: '#/tower', icon: 'gift', badge: 'NEW', show: () => !!state.cfg?.tower?.enabled },
        { id: 'dice', label: 'Колор Дайс', href: '#/dice', icon: 'dice', show: () => !!state.cfg?.dice?.enabled },
        { id: 'pass', label: 'Grader Pass', href: '#/pass', icon: 'pass', badge: 'NEW' },
        { id: 'mines', label: 'Мины', href: '#/mines', icon: 'mines' },
        { id: 'crash', label: 'Краш', href: '#/crash', icon: 'crash', badge: 'NEW', show: () => prefs.customContent },
        { id: 'giveaways', label: 'Розыгрыши', href: '#/giveaways', icon: 'gift' },
      ],
    },
    {
      group: null,
      items: [
        { id: 'admin', label: 'Админка', href: '#/admin', icon: 'settings' },
        { id: 'owner', label: 'Овнерская админка', href: '#/owner', icon: 'settings', show: () => state.me?.isOwner && prefs.showOwnerAdmin },
        { id: 'referrals', label: 'Рефералы', href: '#/referrals', icon: 'friends' },
        { id: 'faq', label: 'Вопросы', href: '#/faq', icon: 'faq', small: true },
        { id: 'settings', label: 'Настройки', icon: 'settings', action: () => openSettings() },
      ],
    },
  ];
  const svgIcon = (k) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICON[k] || ''}</svg>`;
  // Какой пункт меню подсвечен на текущей странице
  function currentSection() {
    const path = (location.hash.slice(1) || '/').split('?')[0];
    if (path.startsWith('/admin')) return 'admin';
    if (path === '/owner') return 'owner';
    if (path.startsWith('/upgrade')) return 'upgrade';
    if (path.startsWith('/mystery')) return 'mystery';
    if (path === '/tower') return 'tower';
    if (path.startsWith('/dice')) return 'dice';
    if (path.startsWith('/pass')) return 'pass';
    if (path.startsWith('/mines')) return 'mines';
    if (path.startsWith('/crash')) return 'crash';
    if (path.startsWith('/giveaways')) return 'giveaways';
    if (path.startsWith('/referrals') || path.startsWith('/partner')) return 'referrals';
    if (path.startsWith('/profile')) return 'profile';
    if (path.startsWith('/faq')) return 'faq';
    return 'home';
  }

  // ---------- Компьютер: разделы прямо в шапке ----------
  function drawTopnav() {
    const nav = $('#topnav');
    if (!nav) return;
    const scroll = nav.scrollLeft;
    const cur = currentSection();
    nav.innerHTML = MENU.flatMap((g) => g.items)
      .filter((it) => it.href && it.id !== 'admin' && it.id !== 'owner' && (!it.show || it.show()))
      .map((it) => `<a class="tn-item${it.small ? ' tn-small' : ''}" href="${it.href}" title="${esc(it.label)}" ${it.id === cur ? 'aria-current="page"' : ''}>${svgIcon(it.icon)}<span>${esc(it.label)}</span>${it.badge ? `<i class="tn-new">${esc(it.badge)}</i>` : ''}</a>`)
      .join('');
    nav.scrollLeft = scroll;
    const current = $('[aria-current="page"]', nav);
    if (!current || !nav.clientWidth) return;
    const bounds = nav.getBoundingClientRect();
    const item = current.getBoundingClientRect();
    if (item.left < bounds.left + 6) nav.scrollLeft += item.left - bounds.left - 6;
    else if (item.right > bounds.right - 6) nav.scrollLeft += item.right - bounds.right + 6;
  }

  $('#topnav')?.addEventListener('wheel', event => {
    const nav = event.currentTarget;
    if (event.ctrlKey || event.shiftKey || Math.abs(event.deltaY) <= Math.abs(event.deltaX)) return;
    const max = nav.scrollWidth - nav.clientWidth;
    if (max <= 0 || (event.deltaY < 0 ? nav.scrollLeft <= 0 : nav.scrollLeft >= max - 1)) return;
    const step = event.deltaMode === 1 ? 24 : event.deltaMode === 2 ? nav.clientWidth : 1;
    nav.scrollLeft += event.deltaY * step;
    event.preventDefault();
  }, { passive: false });

  // ---------- Компьютер: живая лента слева (топ-дроп дня и последние дропы) ----------
  const WIDE = matchMedia('(min-width: 1200px)');
  const live = { busy: false, ids: new Set() };
  const liveCard = (d) => (rememberDrop(d), '') + `
    <div class="lb-drop swap rar-${esc(d.rarity)}" data-drop="${esc(d.id)}" data-id="${esc(d.id)}" role="link" tabindex="0">
      ${ogTag(d)}${itemPicture(d)}<b>${esc(nm(d))}</b>${price(d.price)}${srcLayer(d)}
    </div>`;
  function drawLive(home, animate) {
    const bar = $('#livebar');
    if (!bar) return;
    if (!bar.firstChild) bar.innerHTML = '<div class="lb-head"><span class="live"><i></i>LIVE</span></div><div class="lb-top" id="lbTop"></div><div class="lb-list" id="lbList"></div>';
    const signature=JSON.stringify([home.liveMode,home.drops]);
    if(live.signature!==signature && home.liveMode==='editor')animate=false;
    if(live.mode!==home.liveMode)animate=false;
    live.signature=signature;live.mode=home.liveMode;
    const top = home.top;
    $('#lbTop', bar).innerHTML = top
      ? (rememberDrop(top), '') + `<div class="lb-top-in swap rar-${esc(top.rarity)}" data-drop="${esc(top.id)}" role="link" tabindex="0"><span class="td-label">🏆 Топ-дроп дня</span>${ogTag(top)}${itemPicture(top)}<b>${esc(nm(top))}</b><span class="td-price">${COIN}${fmt(top.price)}</span>${srcLayer(top)}</div>`
      : `<div class="lb-top-in"><span class="td-label">🏆 Топ-дроп дня</span><div class="lb-empty">${HOURGLASS}<span class="muted">Сегодня ещё пусто</span></div></div>`;
    const list = $('#lbList', bar);
    const fresh = home.drops.filter((d) => !live.ids.has(d.id));
    if (!animate || !live.ids.size) list.innerHTML = home.drops.map(liveCard).join('');
    else if (fresh.length) {
      list.insertAdjacentHTML('afterbegin', fresh.map(liveCard).join(''));
      $$('.lb-drop', list).slice(0, fresh.length).forEach((el) => el.classList.add('new'));
      $$('.lb-drop', list).slice(home.drops.length).forEach((el) => el.remove());
    }
    live.ids = new Set(home.drops.map((d) => d.id));
  }
  async function liveTick(animate = true) {
    if (!WIDE.matches || document.hidden || live.busy || !state.me || state.locked) return;
    live.busy = true;
    try { drawLive(await api('/api/home'), animate); } catch {}
    live.busy = false;
  }
  function setupDesktop() {
    $('#setBtn').onclick = () => openSettings();
    // высота шапки — чтобы лента слева начиналась сразу под ней
    const bar = $('.topbar');
    const setH = () => document.documentElement.style.setProperty('--hdr', `${bar.offsetTop + bar.offsetHeight}px`);
    setH();
    if (window.ResizeObserver) new ResizeObserver(setH).observe(bar);
    addEventListener('resize', setH);
    liveTick(false);
    setInterval(() => liveTick(true), 10000);
    WIDE.addEventListener?.('change', () => liveTick(false));
    document.addEventListener('visibilitychange', () => !document.hidden && liveTick(true));
  }

  let menu = null;
  function openMenu() {
    if (menu || state.locked) return;
    closeSheet();
    const cur = currentSection();
    const ov = h('<div class="menu-ov"></div>');
    const el = h(`
      <aside class="menu" role="dialog" aria-modal="true" aria-label="Меню">
        <div class="menu-top">
          <img class="logo" src="/img/logo.svg?v=3" alt="Brainrot Grader">
          <button class="x" id="menuX" aria-label="Закрыть меню">×</button>
        </div>
        ${state.me ? `<div class="menu-me">
          <a href="#/profile" id="menuMe" ${cur === 'profile' ? 'aria-current="page"' : ''}>
            <span class="avatar" id="menuAva"></span>
            <span class="mm-txt"><b>${esc(state.me.firstName || state.me.username || 'Игрок')}</b><span class="mm-bal">${price(state.me.balance)}</span></span>
          </a>
          <button class="plus" type="button" id="menuTopup" aria-label="Пополнить баланс">+</button>
        </div>` : ''}
        <nav class="menu-list">
          ${MENU.map((g) => {
            const items = g.items.filter((it) => !it.show || it.show());
            if (!items.length) return '';
            return (g.group ? `<div class="menu-group">${esc(g.group)}</div>` : '<div class="menu-sep"></div>') + items.map((it) => {
              const inner = `${svgIcon(it.icon)}<span>${esc(it.label)}</span>${it.badge ? `<span class="menu-new">${esc(it.badge)}</span>` : ''}`;
              const curAttr = it.id === cur ? ' aria-current="page"' : '';
              return it.href
                ? `<a class="menu-item${it.small ? ' menu-small' : ''}" href="${it.href}" data-id="${it.id}"${curAttr}>${inner}</a>`
                : `<button class="menu-item" data-id="${it.id}">${inner}</button>`;
            }).join('');
          }).join('')}
        </nav>
      </aside>`);
    document.body.append(ov, el);
    requestAnimationFrame(() => requestAnimationFrame(() => { ov.classList.add('show'); el.classList.add('show'); }));
    $('#menuBtn').setAttribute('aria-expanded', 'true');
    menu = { ov, el };
    try { TG?.BackButton?.show(); } catch {}
    tick();

    ov.addEventListener('click', closeMenu);
    $('#menuX', el).onclick = closeMenu;
    fillAvatar($('#menuAva', el));
    $('#menuMe', el)?.addEventListener('click', event => {
      if (cur === 'profile') event.preventDefault();
      closeMenu();
    });
    $('#menuTopup', el)?.addEventListener('click', () => {
      closeMenu();
      openDeposit();
    });
    $$('.menu-item', el).forEach((a) => a.addEventListener('click', (e) => {
      const it = MENU.flatMap((g) => g.items).find((x) => x.id === a.dataset.id);
      if (it?.action) { e.preventDefault(); closeMenu(); return it.action(); }
      // Нажали на страницу, где уже стоим — просто закрываем меню
      if (a.getAttribute('href') === (location.hash || '#/')) e.preventDefault();
      closeMenu();
    }));
    // Свайп влево закрывает меню
    let x0 = null;
    let dx = 0;
    el.addEventListener('touchstart', (e) => { x0 = e.touches[0].clientX; dx = 0; el.style.transition = 'none'; }, { passive: true });
    el.addEventListener('touchmove', (e) => {
      if (x0 === null) return;
      dx = Math.min(0, e.touches[0].clientX - x0);
      el.style.transform = `translateX(${dx}px)`;
    }, { passive: true });
    el.addEventListener('touchend', () => {
      el.style.transition = '';
      el.style.transform = '';
      if (dx < -70) closeMenu();
      x0 = null;
    });
    $('#menuX', el).focus({ preventScroll: true });
  }
  function closeMenu() {
    if (!menu) return;
    const { ov, el } = menu;
    menu = null;
    ov.classList.remove('show');
    el.classList.remove('show');
    setTimeout(() => { ov.remove(); el.remove(); }, 280);
    $('#menuBtn').setAttribute('aria-expanded', 'false');
    try { if ((location.hash || '#/') === '#/') TG?.BackButton?.hide(); } catch {}
  }
  addEventListener('keydown', (e) => { if (e.key === 'Escape' && menu) closeMenu(); });

  // ---------- Настройки (меню ≡ и «⋮» Telegram) ----------
  const sw = (key, on, label) => `<button class="sw ${on ? 'on' : ''}" data-k="${key}" role="switch" aria-checked="${on}" aria-label="${esc(label)}"><i></i></button>`;
  function openSettings() {
    if (state.locked) return lockedNotice();
    closeMenu();
    const sm = prefs.sm;
    const body = h(`
      <div class="settings" data-sm-skip>
        <section class="set-group">
          <div class="set-row">
            <div class="grow"><b>Звук</b><p>Нажатия кнопок, щелчки ленты, выпадения и апгрейд. Запоминается на этом устройстве.</p></div>
            ${sw('sound', prefs.sound, 'Звук')}
          </div>
          <div class="set-vol ${prefs.sound ? '' : 'off'}">
            <span>Громкость</span>
            <input type="range" id="setVol" min="0" max="100" step="5" value="${prefs.volume}" aria-label="Громкость">
            <b id="setVolV">${prefs.volume}%</b>
          </div>
          <div class="set-row">
            <div class="grow"><b>Быстрая прокрутка</b><p>Кейсы и апгрейдер крутятся в несколько раз быстрее.</p></div>
            ${sw('fast', prefs.fast, 'Быстрая прокрутка')}
          </div>
          <div class="set-row">
            <div class="grow"><b>Лёгкий режим</b><p>Убирает падающие листья, размытие и свечение. По умолчанию может включаться автоматически.</p></div>
            ${sw('lite', liteMode(), 'Лёгкий режим')}
          </div>
        </section>

        <section class="set-group">
          <div class="set-row main">
            <div class="grow"><b>Режим стримера</b><p>Для эфиров в TikTok и других стримов. Размывает деньги, цены, прокрутку и «азартные» слова — то, за что модерация чаще всего режет эфир. Что именно скрывать, выбери ниже.</p></div>
            ${sw('sm', sm.on, 'Режим стримера')}
          </div>
          <div class="set-sub ${sm.on ? '' : 'off'}" id="smSub">
            <div class="set-cap">Что скрывать</div>
            ${SM_CATS.map((c) => `
              <div class="set-row">
                <div class="grow"><b>${esc(c.title)}</b><p>${esc(c.desc)}</p></div>
                ${sw('hide:' + c.id, sm.hide[c.id], c.title)}
              </div>`).join('')}
            <div class="set-row col">
              <div class="grow"><b>Сила размытия</b><p>Картинки всегда размываются в два раза мягче, чтобы на экране не было пустых пятен.</p></div>
              <div class="seg3" role="group" aria-label="Сила размытия">
                ${['Слабо', 'Средне', 'Сильно'].map((t, i) => `<button data-blur="${i + 1}" class="${sm.blur === i + 1 ? 'on' : ''}">${t}</button>`).join('')}
              </div>
            </div>
            <div class="set-row">
              <div class="grow"><b>Проявлять под мышкой</b><p>Только на компьютере: наведи курсор на размытое, и оно станет чётким. Если курсор не захватывается в трансляцию, зрители этого не увидят.</p></div>
              ${sw('hover', sm.hover, 'Проявлять под мышкой')}
            </div>
          </div>
        </section>
        <section class="set-group">
          <div class="set-row"><div class="grow"><b>Админка</b><p>Показывать «Админку» в меню.</p></div>${sw('showAdmin', prefs.showAdmin, 'Админка')}</div>
          ${state.me?.isOwner ? `<div class="set-row"><div class="grow"><b>Овнерская админка</b><p>Показывать панель владельца в меню</p></div>${sw('showOwnerAdmin', prefs.showOwnerAdmin, 'Овнерская админка')}</div>` : ''}
          <div class="set-row"><div class="grow"><b>Кастомный контент</b><p>Краш и Headless Horseman</p></div>${sw('customContent', prefs.customContent, 'Кастомный контент')}</div>
          <div class="set-row"><div class="grow"><b>Квадратный апгрейдер</b><p>Две зоны и метка с отскоками от стенок</p></div>${sw('squareUpgrade', prefs.squareUpgrade, 'Квадратный апгрейдер')}</div>
        </section>
        ${legalLinks()}
      </div>`);
    openSheet('Настройки', body);
    if (state.guideActive) dispatchEvent(new Event('bg-guide-settings'));
    const save = () => {
      savePrefs(); applyStreamer(); syncSpeedSound(); applyAdminVisibility(); drawTopnav();
      if (!prefs.showOwnerAdmin && currentSection() === 'owner') location.hash = '#/';
    };
    $$('.sw', body).forEach((b) => (b.onclick = () => {
      const k = b.dataset.k;
      let on;
      if (k === 'sound') { on = prefs.sound = !prefs.sound; $('.set-vol', body).classList.toggle('off', !on); }
      else if (k === 'fast') on = prefs.fast = !prefs.fast;
      else if (k === 'lite') { on = prefs.lite = !liteMode(); applyLite(); winter(state.cfg?.theme === 'winter'); }
      else if (k === 'showOwnerAdmin') on = prefs.showOwnerAdmin = !prefs.showOwnerAdmin;
      else if (k === 'showAdmin') on = prefs.showAdmin = !prefs.showAdmin;
      else if (k === 'squareUpgrade') on = prefs.squareUpgrade = !prefs.squareUpgrade;
      else if (k === 'customContent') on = prefs.customContent = !prefs.customContent;
      else if (k === 'sm') { on = sm.on = !sm.on; $('#smSub', body).classList.toggle('off', !on); }
      else if (k === 'hover') on = sm.hover = !sm.hover;
      else if (k.startsWith('hide:')) { const id = k.slice(5); on = sm.hide[id] = !sm.hide[id]; }
      b.classList.toggle('on', on);
      b.setAttribute('aria-checked', on);
      tick();
      save();
      if (k === 'squareUpgrade' && currentSection() === 'upgrade') {
        $('.ring-wrap', view)?.classList.toggle('is-square', on);
      }
      if (k === 'customContent') {
        if (state.guideActive) dispatchEvent(new Event('bg-guide-custom'));
        adminHost?.remove();
        adminHost = null;
        if (!prefs.customContent && currentSection() === 'crash') location.hash = '#/';
        else route();
      }
      if (k === 'sound' && on) sfx.tick();
    }));
    const vol = $('#setVol', body);
    vol.oninput = () => {
      prefs.volume = Number(vol.value);
      $('#setVolV', body).textContent = `${prefs.volume}%`;
      sfx.setVolume();
    };
    vol.onchange = () => {
      savePrefs();
      if (prefs.sound) { sfx.unlock(); sfx.setVolume(); sfx.clack(); }
    };
    $$('[data-blur]', body).forEach((b) => (b.onclick = () => {
      sm.blur = Number(b.dataset.blur);
      $$('[data-blur]', body).forEach((x) => x.classList.toggle('on', x === b));
      tick();
      save();
    }));
  }

  // ---------- Маршруты ----------
  let adminHost = null;
  let refreshAfterAdmin = false;
  function openAdmin() {
    if (!adminHost) {
      adminHost = h(`<dialog id="adminHost" aria-labelledby="adminTitle">
        <header class="owner-dialog-head"><h2 id="adminTitle">Админка</h2>
        <button id="adminBack" class="icon-btn" type="button" aria-label="Закрыть админку">×</button></header>
        <iframe class="admin-frame" title="Управление моддедом"></iframe>
      </dialog>`);
      const dialog = adminHost;
      const frame = $('iframe', dialog);
      frame.src = '/admin?embed=1' + (state.guideActive ? '&guide=1' : '');
      $('#adminBack', dialog).onclick = () => dialog.close();
      dialog.onclick = event => {
        if (event.target !== dialog || state.guideActive) return;
        const rect = dialog.getBoundingClientRect();
        if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) dialog.close();
      };
      dialog.onclose = () => {
        if (refreshAfterAdmin && !state.guideActive) {
          refreshAfterAdmin = false;
          state.cases = null;
          route();
        }
        if (!dialog.open && state.currentHash === '#/') TG?.BackButton?.hide();
      };
      document.body.append(dialog);
    }
    if (adminHost.open) return;
    ownerDialog?.close();
    closeMenu();
    closeSheet();
    if (state.guideActive) adminHost.show();
    else adminHost.showModal();
    $('iframe', adminHost).contentWindow?.postMessage(
      {type:'bg-admin-open', guide:Boolean(state.guideActive)}, location.origin
    );
    TG?.BackButton?.show();
  }
  window.addEventListener('message',event=>{
    if(event.origin!==location.origin||event.source!==adminHost?.querySelector('iframe')?.contentWindow)return;
    if (event.data?.type === 'bg-admin-refresh') refreshAfterAdmin = true;
    if (event.data?.type === 'bg-admin-balance' && Number.isFinite(event.data.balance)) {
      setBalance(event.data.balance);
      if (state.guideActive) dispatchEvent(new CustomEvent('bg-guide-balance', {detail:event.data.balance}));
    }
    if (state.guideActive && event.data?.type === 'bg-admin-preset') document.dispatchEvent(new Event('bg-guide-preset'));
    if (!state.guideActive && event.data?.type === 'bg-admin-close' && adminHost.open) adminHost.close();
  });
  let presencePending = false;

  function promptForUpdate(build) {
    if (!build || build === $('meta[name="bg-build"]')?.content) return false;
    if ($('#buildUpdate')) return true;
    $('#screamerOverlay')?.close();
    const dialog = h(`<dialog id="buildUpdate" class="modded-welcome" aria-label="Обновление приложения">
      <div class="mw-content"><h2>Доступна новая версия</h2>
      <p>Перезагрузи страницу, чтобы обновить приложение.</p>
      <button type="button" class="btn">Перезагрузить</button></div>
    </dialog>`);
    dialog.addEventListener('cancel', event => event.preventDefault());
    $('button', dialog).onclick = () => {
      const url = new URL(location.href);
      url.searchParams.set('r', build);
      if (url.href === location.href) location.reload();
      else location.replace(url.href);
    };
    document.body.append(dialog);
    dialog.showModal();
    return true;
  }

  async function pollPresence() {
    if (document.hidden || presencePending) return;
    presencePending = true;
    try {
      const overlay = $('#screamerOverlay');
      const { videoId, active, build, captions } = await api('/api/presence', {
        method: 'POST', body: { activeVideoId: overlay?.dataset.videoId },
      });
      if (!modeRuntime && promptForUpdate(build)) return;
      if (overlay && !active) overlay.close();
      if (videoId) {
        const clip = await api('/api/screamer/' + encodeURIComponent(videoId), { media: true });
        showScreamer(clip, videoId, captions);
      }
    } catch {
      // Retry the heartbeat when the connection returns.
    } finally {
      presencePending = false;
    }
  }

  function showScreamer(clip, videoId, captions = []) {
    $('#screamerOverlay')?.close();
    const dialog = h(`<dialog id="screamerOverlay" aria-label="Видео">
      <video playsinline loop></video>
      <button type="button" class="btn screamer-play" hidden>Воспроизвести со звуком</button>
    </dialog>`);
    const video = $('video', dialog);
    const labels = captions.map((caption, index) => {
      const label = document.createElement('div');
      label.className = 'screamer-caption';
      label.textContent = caption;
      label.style.color = ['#fff36a', '#74f9df', '#ff9bd9'][index];
      dialog.append(label);
      return label;
    });
    let frame;
    const start = performance.now();
    function bounce(distance, limit) {
      if (limit <= 0) return 0;
      const step = distance % (2 * limit);
      return Math.min(step, 2 * limit - step);
    }
    function animate(now) {
      const seconds = (now - start) / 1000;
      labels.forEach((label, index) => {
        const width = dialog.clientWidth - label.offsetWidth;
        const height = dialog.clientHeight - label.offsetHeight;
        const x = bounce(seconds * (95 + index * 28) + width * index / 3, width);
        const y = bounce(seconds * (80 + index * 19) + height * (index + 1) / 4, height);
        label.style.transform = `translate(${x}px, ${y}px)`;
      });
      frame = requestAnimationFrame(animate);
    }
    dialog.dataset.videoId = videoId;
    const play = $('.screamer-play', dialog);
    const url = URL.createObjectURL(clip);
    video.src = url;
    video.volume = 1;
    video.onerror = () => dialog.close();
    dialog.addEventListener('cancel', event => event.preventDefault());
    dialog.addEventListener('close', () => {
      cancelAnimationFrame(frame);
      video.pause();
      URL.revokeObjectURL(url);
      if (document.fullscreenElement === dialog) document.exitFullscreen().catch(() => {});
      dialog.remove();
    }, { once: true });
    document.body.append(dialog);
    dialog.showModal();
    if (labels.length) frame = requestAnimationFrame(animate);
    dialog.requestFullscreen?.().catch(() => {});
    video.play().catch(() => { play.hidden = false; });
    play.onclick = () => {
      video.play().then(() => { play.hidden = true; }).catch(() => {});
      dialog.requestFullscreen?.().catch(() => {});
    };
  }

  let ownerDialog = null;

  function renderOwner() {
    if (!state.me?.isOwner) {
      view.innerHTML = '<div class="empty">Доступ только владельцу</div>';
      return;
    }
    if (!prefs.showOwnerAdmin) {
      location.replace('#/');
      return;
    }
    if (ownerDialog?.open) return;
    const dialog = h(`<dialog class="owner-dialog" aria-labelledby="ownerTitle">
      <header class="owner-dialog-head">
        <h2 id="ownerTitle">Овнерская админка</h2>
        <button class="icon-btn" type="button" data-owner-close aria-label="Закрыть">×</button>
      </header>
      <div class="owner-dialog-scroll"></div>
    </dialog>`);
    const page = h(`<section class="owner-panel">
      <details class="owner-card" data-screamer-history>
        <summary>История скримеров</summary>
        <p data-history-status role="status"></p>
        <ul></ul>
        <button type="button" class="btn ghost small">Обновить</button>
      </details>
      <details class="owner-card">
        <summary>Напоминания об онлайне</summary>
        <form data-reminder>
          <label>Игрок<input name="player" placeholder="@username или Telegram ID" required></label>
          <label><input type="checkbox" name="enter" checked> Когда заходит</label>
          <label><input type="checkbox" name="leave"> Когда выходит</label>
          <button class="btn" type="submit">Сохранить</button>
          <p data-reminder-status role="status"></p>
          <ul data-reminder-list></ul>
        </form>
      </details>
      <section class="owner-card owner-dashboard">
        <div class="owner-card-head"><h2>Статистика</h2><button type="button" class="link-btn" data-refresh-stats>Обновить</button></div>
        <div data-owner-stats role="status">Загрузка…</div>
      </section>
      <details class="owner-card">
        <summary>Проверить дроп</summary>
        <form data-drop-form>
          <label>Примерная дата (МСК)<input type="date" name="date" required></label>
          <label>Диапазон<select name="days"><option value="0">Только этот день</option><option value="1" selected>±1 день</option><option value="3">±3 дня</option><option value="7">±7 дней</option></select></label>
          <label>Предмет<select name="item" required disabled><option value="">Загрузка списка…</option></select></label>
          <label>Способ получения<select name="source">
            <option value="">Любой</option><option value="case">Кейс</option><option value="upgrade">Апгрейдер</option>
            <option value="mystery">Мистери</option><option value="dice">Дайсы</option><option value="mines">Мины</option><option value="crash">Краш</option>
            <option value="streak">Серия заходов</option><option value="pass">Grader Pass</option><option value="giveaway">Розыгрыш</option>
          </select></label>
          <label data-drop-stake hidden>Ставка в брейнротах<select name="stake" disabled><option value="">Любая</option></select></label>
          <label>Кейс<select name="case"><option value="">Любой</option></select></label>
          <label>Кейсов за крутку<select name="count"><option value="">Любое число</option><option value="1">×1</option><option value="3">×3</option><option value="5">×5</option></select></label>
          <fieldset data-companions><legend>Другие дропы из этой крутки</legend></fieldset>
          <label>Примерное время (МСК, ±30 минут)<input type="time" name="time"></label>
          <label>Игрок<select name="player"><option value="">Любой</option></select></label>
          <label>Мутация<select name="mutation"><option value="">Любая</option><option value="default">Без мутации</option></select></label>
          <label>Серия заходов на момент дропа<input name="streak" type="number" min="0" step="1" placeholder="Любая серия"></label>
          <button type="submit" class="btn" data-drop-submit disabled>Найти</button>
          <button type="button" class="btn ghost" data-drop-retry hidden>Повторить загрузку</button>
          <p data-drop-status role="status"></p>
          <ul data-drop-results></ul>
        </form>
      </details>
      <section class="owner-card">
        <h2>Режим обновления</h2>
        <p data-maintenance-status role="status"></p>
        <button type="button" class="btn ghost" data-maintenance></button>
      </section>
      <details class="owner-card">
        <summary>Импорт данных оригинала</summary>
        <form method="post" data-original-import>
          <p data-import-status role="status">Проверяю…</p>
          <label>Вставьте JSON из буфера обмена
            <textarea name="snapshotText" rows="3" spellcheck="false"></textarea>
          </label>
          <label>Или выберите файл bg-modded-export.json
            <input type="file" name="snapshot" accept=".json,application/json">
          </label>
          <button class="btn" type="submit">Импортировать для всех</button>
        </form>
      </details>
      <section class="owner-card">
        <h2>Сейчас на сайте <span data-online role="status">…</span></h2>
        <ul data-players></ul>
      </section>
      <details class="owner-card owner-roster">
        <summary>Все игроки</summary>
        <form data-roster-search class="owner-search">
          <input type="search" name="query" aria-label="Ник или Telegram ID" placeholder="Ник или Telegram ID" maxlength="80">
          <button type="submit" class="btn ghost small">Найти</button>
        </form>
        <ul data-roster></ul>
        <p data-roster-status role="status"></p>
        <button type="button" class="btn ghost" data-roster-more hidden>Показать ещё</button>
      </details>
      <section class="owner-card">
      <h2>Скример</h2>
      <form>
        <label>Игрок онлайн<select name="username" required><option value="">Выбери игрока</option></select></label>
        <label>Видео до 8 МБ<input name="video" type="file" accept="video/mp4,video/webm" required></label>
        <div class="owner-captions">
          <label>Надпись 1 <input name="caption1" maxlength="80" placeholder="Необязательно"></label>
          <label>Надпись 2 <input name="caption2" maxlength="80" placeholder="Необязательно"></label>
          <label>Надпись 3 <input name="caption3" maxlength="80" placeholder="Необязательно"></label>
        </div>
        <div class="btn-row">
          <button type="submit" class="btn">Показать видео</button>
          <button type="button" class="btn ghost" data-stop-screamer>Выключить скример</button>
        </div>
        <p data-result role="status"></p>
      </form>
      </section>
    </section>`);
    const screamerHistory = $('[data-screamer-history]', page);
    const card = selector => $(selector, page).closest('.owner-card');
    const videoCard = card('[data-stop-screamer]');
    screamerHistory.className = 'owner-history';
    videoCard.append(screamerHistory);
    page.prepend(
      $('.owner-dashboard', page), card('[data-maintenance]'), card('[data-online]'),
      $('.owner-roster', page), card('[data-reminder]'), videoCard,
      card('[data-drop-form]'), card('[data-original-import]'),
    );
    const events = h('<div class="owner-card event-editor"></div>');
    page.append(events);
    const sections = new Map([
      ['События', [events]],
      ['Обзор', [$('.owner-dashboard', page), card('[data-online]')]],
      ['Игроки', [$('.owner-roster', page), card('[data-reminder]')]],
      ['Дропы', [card('[data-drop-form]')]],
      ['Управление', [card('[data-maintenance]'), card('[data-original-import]'), videoCard]],
    ]);
    const tabs = h('<nav class="owner-tabs" aria-label="Разделы владельца"></nav>');
    function selectSection(name) {
      const visible = sections.get(name);
      if (visible.includes(events) && !events.childElementCount) {
        window.mountEventControls(events,true,(path,body)=>api('/api/'+path,body?{method:'POST',body:{...body,key:newKey()}}:{}));
      }
      for (const tab of tabs.children) tab.setAttribute('aria-pressed', String(tab.textContent === name));
      for (const panel of page.children) panel.hidden = !visible.includes(panel);
      if (visible[0].matches('details')) visible[0].open = true;
      scroll.scrollTop = 0;
    }
    const scroll = $('.owner-dialog-scroll', dialog);
    for (const name of sections.keys()) {
      const tab = h('<button type="button" class="btn ghost small"></button>');
      tab.textContent = name;
      tab.onclick = () => selectSection(name);
      tabs.append(tab);
    }
    scroll.append(tabs, page);
    selectSection('Обзор');
    document.body.append(dialog);
    ownerDialog = dialog;
    $('[data-owner-close]', dialog).onclick = () => dialog.close();
    dialog.onclick = event => {
      if (event.target !== dialog) return;
      const rect = dialog.getBoundingClientRect();
      if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) dialog.close();
    };
    dialog.onclose = () => {
      if (ownerDialog === dialog) ownerDialog = null;
      dialog.remove();
      if (state.currentHash === '#/') TG?.BackButton?.hide();
    };
    dialog.showModal();
    TG?.BackButton?.show();

    async function loadScreamerHistory() {
      const status = $('[data-history-status]', screamerHistory);
      const button = $('button', screamerHistory);
      if (button.disabled) return;
      button.disabled = true;
      try {
        const { entries } = await api('/api/owner/screamer/history');
        const date = new Intl.DateTimeFormat('ru-RU', {
          dateStyle: 'short', timeStyle: 'short', timeZone: 'Europe/Moscow',
        });
        const endings = { stopped: 'Выключен', expired: 'Истёк', replaced: 'Заменён' };
        $('ul', screamerHistory).replaceChildren(...entries.map(entry => {
          const row = document.createElement('li');
          row.textContent = [date.format(entry.sent * 1000), '@' + entry.username,
            'ID ' + entry.target.slice(3), entry.delivered ? 'Передан игроку' : 'Не передан',
            endings[entry.ended] || 'Активен'].join(' · ');
          return row;
        }));
        status.textContent = entries.length ? 'Последние 50 отправок · МСК' : 'История пока пуста';
      } catch (error) {
        status.textContent = error.message;
      } finally {
        button.disabled = false;
      }
    }
    screamerHistory.ontoggle = () => { if (screamerHistory.open) loadScreamerHistory(); };
    $('button', screamerHistory).onclick = loadScreamerHistory;
    const maintenance = $('[data-maintenance]', page);
    const maintenanceStatus = $('[data-maintenance-status]', page);
    const drawMaintenance = () => {
      const closed = state.me.siteMode === 'maintenance';
      maintenance.textContent = closed ? 'Открыть сайт' : 'Закрыть сайт на обновление';
      maintenanceStatus.textContent = closed ? 'Сайт закрыт для игроков' : 'Сайт открыт для игроков';
    };
    drawMaintenance();
    maintenance.onclick = async () => {
      maintenance.disabled = true;
      try {
        const { mode } = await api('/api/owner/maintenance', {
          method: 'POST', body: { enabled: state.me.siteMode !== 'maintenance' },
        });
        state.me.siteMode = mode;
        $('.mode-strip')?.remove();
        adminModeStrip();
        drawMaintenance();
      } catch (error) {
        maintenanceStatus.textContent = error.message;
      } finally {
        maintenance.disabled = false;
      }
    };
    const importForm = $('[data-original-import]', page);
    const importStatus = $('[data-import-status]', importForm);
    const importButton = $('button[type="submit"]', importForm);
    const describeImport = data => {
      if (!data.importedAt) return 'Файл ещё не импортирован';
      const date = new Date(data.importedAt).toLocaleString('ru-RU', { dateStyle: 'short', timeStyle: 'short', timeZone: 'Europe/Moscow' });
      return `Импорт от ${date} МСК · кейсов ${fmt(data.cases)} · предметов ${fmt(data.items)} · с мутациями ${fmt(data.mutations)}`;
    };
    importButton.disabled = true;
    api('/api/owner/original-import').then(data => {
      importStatus.textContent = describeImport(data);
    }).catch(error => {
      importStatus.textContent = error.message;
    }).finally(() => { importButton.disabled = false; });
    importForm.onsubmit = async event => {
      event.preventDefault();
      const pasted = importForm.elements.snapshotText.value.trim();
      const file = pasted ? new Blob([pasted]) : importForm.elements.snapshot.files[0];
      if (!file) importStatus.textContent = 'Вставьте JSON или выберите файл';
      if (!file || importButton.disabled) return;
      if (file.size > 5 * 1024 * 1024) {
        importStatus.textContent = 'Файл превышает 5 МБ';
        return;
      }
      importButton.disabled = true;
      importStatus.textContent = 'Сохраняю…';
      try {
        const body = JSON.parse(await file.text());
        const data = await api('/api/owner/original-import', { method: 'POST', body });
        importForm.reset();
        importStatus.textContent = describeImport(data);
        api('/api/config').then(config => { state.cfg = config; }).catch(() => {});
      } catch (error) {
        importStatus.textContent = error instanceof SyntaxError ? 'Файл должен содержать корректный JSON' : error.message;
      } finally {
        importButton.disabled = false;
      }
    };
    const dropForm = $('[data-drop-form]', page);
    let dropOptionsLoading = false;
    let dropOptionsLoaded = false;
    const dropItemSelect = dropForm.elements.namedItem('item');
    const dropRetry = $('[data-drop-retry]', dropForm);
    const loadDropOptions = async () => {
      if (dropOptionsLoaded || dropOptionsLoading) return;
      dropOptionsLoading = true;
      dropRetry.hidden = true;
      const status = $('[data-drop-status]', dropForm);
      status.textContent = 'Загружаю списки…';
      try {
        const { items, companionItems, cases, players, stakes, mutations } = await api('/api/owner/drop-options');
        dropItemSelect.replaceChildren(new Option(items.length ? 'Выбери предмет' : 'Сохранённых предметов нет', ''),
          ...items.map(name => new Option(name, name)));
        dropForm.elements.mutation.append(...mutations.map(name => new Option(name, name)));
        dropForm.elements.stake.append(...stakes.map(name => new Option(name, name)));
        dropForm.elements.case.append(...cases.map(name => new Option(name, name)));
        dropForm.elements.player.append(...players.map(player => new Option(
          `${player.username ? '@' + player.username : player.name} · ID ${player.id.slice(3)}`, player.id.slice(3))));
        const fieldset = $('[data-companions]', dropForm);
        for (let index = 1; index <= 4; index++) {
          const select = document.createElement('select');
          select.name = 'companion';
          select.setAttribute('aria-label', `Другой дроп ${index}`);
          select.append(new Option(`Другой дроп ${index} (необязательно)`, ''), ...companionItems.map(name => new Option(name, name)));
          fieldset.append(select);
        }
        dropOptionsLoaded = true;
        dropItemSelect.disabled = !items.length;
        $('[data-drop-submit]', dropForm).disabled = !items.length;
        status.textContent = '';
      } catch (error) {
        status.textContent = error.message;
        dropItemSelect.options[0].textContent = 'Список недоступен';
        dropRetry.hidden = false;
      } finally {
        dropOptionsLoading = false;
      }
    };
    const updateStakeFilter = () => {
      const available = ['upgrade', 'mystery', 'mines', 'crash'].includes(dropForm.elements.source.value);
      const stake = dropForm.elements.stake;
      stake.closest('label').hidden = !available;
      stake.disabled = !available;
      if (!available) stake.value = '';
    };
    dropForm.elements.source.addEventListener('change', updateStakeFilter);
    updateStakeFilter();
    dropRetry.onclick = loadDropOptions;
    dropForm.closest('details').addEventListener('toggle', event => {
      if (event.currentTarget.open) loadDropOptions();
    });
    dropForm.elements.date.value = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Moscow' }).format(new Date());
    const loadStats = async () => {
      if (!page.isConnected) return;
      const box = $('[data-owner-stats]', page);
      const button = $('[data-refresh-stats]', page);
      if (button.disabled) return;
      button.disabled = true;
      try {
        const s = await api('/api/owner/stats');
        const subscriptionRows = s.channelMembers == null || !s.players ? [] : [
          ['Доля по числу участников канала', fmt(Math.min(100, Math.round(s.channelMembers / s.players * 1000) / 10)) + '%'],
        ];
        box.innerHTML = `<div class="owner-stat-grid">${[
          ['Игроков Telegram', s.players], ['Онлайн', s.online], ['За 24 часа', s.active24h],
          ['Средний онлайн за 24 ч', s.averageOnline == null ? '—' : fmt(Math.round(s.averageOnline * 10) / 10)],
          ['Средний онлайн · 09:00–21:00 МСК', s.daytimeOnline == null ? '—' : fmt(Math.round(s.daytimeOnline * 10) / 10)],
          [`Участников ${s.channel}`, s.channelMembers ?? '—'],
          ...subscriptionRows,
          ['Мины · раунды за 24 ч', s.mines24h.rounds],
          ['Из них с выплатой', s.mines24h.cashed],
          ['Открыто кейсов', s.cases], ['Апгрейдов', s.upgrades],
        ].map(([title, value]) => `<div><b>${esc(typeof value === 'number' ? fmt(value) : value)}</b><small>${esc(title)}</small></div>`).join('')}</div>`;
      } catch (error) {
        box.textContent = error.message;
      } finally {
        button.disabled = false;
      }
    };
    $('[data-refresh-stats]', page).onclick = loadStats;
    loadStats();
    dropForm.onsubmit = async event => {
      event.preventDefault();
      const button = $('button', dropForm);
      const status = $('[data-drop-status]', dropForm);
      const results = $('[data-drop-results]', dropForm);
      const sourceLabels = { case: 'Кейс', upgrade: 'Апгрейдер', mystery: 'Мистери', dice: 'Дайсы',
        mines: 'Мины', crash: 'Краш', streak: 'Серия заходов', pass: 'Grader Pass', giveaway: 'Розыгрыш' };
      button.disabled = true;
      results.replaceChildren();
      status.textContent = 'Ищу…';
      try {
        const { matches, more } = await api('/api/owner/drops?' + new URLSearchParams(new FormData(dropForm)));
        status.textContent = matches.length ? (more ? 'Первые 50 совпадений. Сузь поиск.' : `Найдено: ${matches.length}`)
          : 'В сохранённых дропах совпадений нет.';
        const date = new Intl.DateTimeFormat('ru-RU', { dateStyle: 'short', timeStyle: 'short', timeZone: 'Europe/Moscow' });
        for (const match of matches) {
          const row = document.createElement('li');
          const description = document.createElement('div');
          description.textContent = [match.item, match.mutation, sourceLabels[match.source], match.caseName, date.format(new Date(match.createdAt))].filter(Boolean).join(' · ');
          const player = document.createElement('div');
          player.textContent = match.id.startsWith('tg:')
            ? `${match.username ? '@' + match.username : match.name} · ID ${match.id.slice(3)}` : 'Гость';
          const streak = document.createElement('div');
          streak.className = 'muted';
          streak.textContent = match.streakDays == null ? 'Серия заходов: нет данных'
            : `Серия на момент дропа: ${fmt(match.streakDays)} ${plural(match.streakDays, 'день', 'дня', 'дней')}`;
          row.append(description, player, streak);
          if (match.stakes?.length) {
            const stake = document.createElement('div');
            stake.textContent = 'Ставка: ' + match.stakes.join(', ');
            row.append(stake);
          }
          if (match.opened) {
            const batch = document.createElement('div');
            batch.textContent = `Крутка ×${match.opened}${match.companionDrops.length ? ' · Также выпали: ' + match.companionDrops.join(', ') : ''}`;
            row.append(batch);
          }
          results.append(row);
        }
      } catch (error) {
        status.textContent = error.message;
      } finally {
        button.disabled = false;
      }
    };
    const reminder = $('[data-reminder]', page);
    const reminderStatus = $('[data-reminder-status]', reminder);
    const reminderList = $('[data-reminder-list]', reminder);
    let reminderBusy = false;
    async function updateReminders(body) {
      if (reminderBusy) return;
      reminderBusy = true;
      try {
        const { players } = await api('/api/owner/reminders', body ? { method: 'POST', body } : undefined);
        reminderList.replaceChildren(...players.map(player => {
          const row = document.createElement('li');
          const id = player.id.slice(3);
          const title = document.createElement('span');
          title.textContent = `${player.username ? '@' + player.username : player.name} · ${[player.enter && 'вход', player.leave && 'выход'].filter(Boolean).join(' и ')}`;
          const edit = document.createElement('button');
          edit.type = 'button';
          edit.className = 'btn ghost small';
          edit.textContent = 'Настроить';
          edit.onclick = () => {
            reminder.elements.player.value = id;
            reminder.elements.enter.checked = !!player.enter;
            reminder.elements.leave.checked = !!player.leave;
          };
          const remove = edit.cloneNode(false);
          remove.textContent = 'Убрать';
          remove.onclick = () => updateReminders({ player: id, enter: false, leave: false });
          row.append(title, edit, remove);
          return row;
        }));
        reminderStatus.textContent = body ? 'Сохранено' : players.length ? '' : 'Список пуст';
      } catch (error) {
        reminderStatus.textContent = error.message;
      } finally {
        reminderBusy = false;
      }
    }
    reminder.closest('details').ontoggle = event => { if (event.currentTarget.open) updateReminders(); };
    reminder.onsubmit = event => {
      event.preventDefault();
      const { player, enter, leave } = reminder.elements;
      updateReminders({ player: player.value, enter: enter.checked, leave: leave.checked });
    };
    const form = $('form:has([data-stop-screamer])', page);
    const picker = form.elements.username;
    const status = $('[data-result]', page);
    const stop = $('[data-stop-screamer]', page);
    stop.onclick = async () => {
      stop.disabled = true;
      try {
        const { stopped } = await api('/api/owner/screamer/stop', { method: 'POST' });
        status.textContent = stopped ? 'Скример выключен.' : 'Активных скримеров нет.';
        if (screamerHistory.open) loadScreamerHistory();
      } catch (error) {
        status.textContent = error.message;
      } finally {
        stop.disabled = false;
      }
    };
    const roster = $('.owner-roster', page);
    const rosterList = $('[data-roster]', roster);
    const rosterStatus = $('[data-roster-status]', roster);
    const more = $('[data-roster-more]', roster);
    const search = $('[data-roster-search]', roster);
    let nextPlayer = '';
    let playerQuery = '';
    function playerRow(player, online) {
      const row = document.createElement('li');
      const link = document.createElement('a');
      const id = player.id.slice(3);
      const username = /^[a-z0-9_]{1,32}$/i.test(player.username) ? player.username : '';
      link.textContent = username ? 'https://t.me/' + username : player.name;
      link.href = username ? 'https://t.me/' + username : 'tg://user?id=' + encodeURIComponent(id);
      link.target = '_blank';
      link.rel = 'noopener';
      if (username && TG?.openTelegramLink) {
        link.onclick = event => {
          event.preventDefault();
          TG.openTelegramLink(link.href);
        };
      }
      const badge = document.createElement('span');
      badge.className = online ? 'owner-player-online' : 'muted';
      badge.textContent = online ? 'Онлайн' : 'Офлайн';
      row.append(link, badge);
      return row;
    }
    async function loadPlayers() {
      if (more.disabled || nextPlayer === null) return;
      more.disabled = true;
      const find = $('button', search);
      find.disabled = true;
      rosterStatus.textContent = 'Загружаю…';
      try {
        const data = await api('/api/owner/players?' + new URLSearchParams({after:nextPlayer, query:playerQuery}));
        rosterList.append(...data.players.map(player => playerRow(player, player.online)));
        nextPlayer = data.next;
        more.textContent = 'Показать ещё';
        more.hidden = nextPlayer === null;
        rosterStatus.textContent = rosterList.childElementCount ? '' : 'Игроков пока нет.';
      } catch (error) {
        rosterStatus.textContent = error.message;
        more.textContent = 'Повторить';
        more.hidden = false;
      } finally {
        more.disabled = false;
        find.disabled = false;
      }
    }
    search.onsubmit = event => {
      event.preventDefault();
      if (more.disabled) return;
      playerQuery = search.elements.query.value.trim();
      nextPlayer = '';
      rosterList.replaceChildren();
      loadPlayers();
    };
    roster.ontoggle = () => { if (roster.open && nextPlayer === '') loadPlayers(); };
    more.onclick = loadPlayers;
    async function refresh() {
      if (!page.isConnected) return;
      try {
        if (document.hidden) return;
        const { total, players } = await api('/api/owner/online');
        if (!page.isConnected) return;
        $('[data-online]', page).textContent = total;
        const previous = picker.value;
        const list = $('[data-players]', page);
        list.replaceChildren(...players.map(player => playerRow(player, true)));
        const usernames = players.map(player => player.username).filter(Boolean);
        if ([...picker.options].slice(1).map(option => option.value).join(',') !== usernames.join(',')) {
          picker.replaceChildren(new Option('Выбери игрока', ''),
            ...usernames.map(name => new Option('@' + name, name)));
          picker.value = usernames.includes(previous) ? previous : '';
        }
      } catch (error) {
        $('[data-online]', page).textContent = error.message;
      } finally {
        if (page.isConnected) setTimeout(refresh, 5000);
      }
    }
    form.onsubmit = async event => {
      event.preventDefault();
      const button = $('button[type="submit"]', form);
      button.disabled = true;
      status.textContent = 'Загружаю видео…';
      try {
        await api('/api/owner/screamer', { method: 'POST', body: new FormData(form) });
        status.textContent = 'Видео отправлено.';
        if (screamerHistory.open) loadScreamerHistory();
      } catch (error) {
        status.textContent = error.message;
      } finally {
        button.disabled = false;
      }
    };
    refresh();
  }

  if (!modeRuntime) document.addEventListener('click', event => {
    const link = event.target.closest?.('a[href="#/admin"]');
    if (!link || event.defaultPrevented || event.ctrlKey || event.metaKey || event.shiftKey || state.locked) return;
    event.preventDefault();
    openAdmin();
  });

  if (!modeRuntime) document.addEventListener('click', event => {
    const link = event.target.closest?.('a[href="#/owner"]');
    if (!link || event.defaultPrevented || event.ctrlKey || event.metaKey || event.shiftKey ||
        state.locked || !state.me?.isOwner || !prefs.showOwnerAdmin) return;
    event.preventDefault();
    closeSheet();
    renderOwner();
  });

  function route() {
    if (state.locked) {
      history.replaceState(null, '', state.currentHash || '#/');
      lockedNotice();
      return;
    }
    if (location.hash === '#/mod/mines') history.replaceState(null, '', '#/mines');
    const hash = location.hash.slice(1) || '/';
    const [path, qs] = hash.split('?');
    if (path === '/admin') {
      history.replaceState(null, '', state.currentHash || '#/');
      if (!state.currentHash) route();
      return openAdmin();
    }
    if (path === '/owner' && state.me?.isOwner && prefs.showOwnerAdmin) {
      const previous = state.currentHash || '#/';
      history.replaceState(null, '', previous);
      if (!state.currentHash) route();
      closeMenu();
      closeSheet();
      return renderOwner();
    }
    ownerDialog?.close();
    if (adminHost?.open) adminHost.close();
    minesFx.clear();
    state.currentHash = '#' + hash;
    closeSheet();
    closeMenu();
    stopTimers();
    newRender();
    const tab = path.startsWith('/upgrade') ? 'upgrade' : path.startsWith('/mystery') ? 'mystery' : path === '/tower' ? 'tower' : path.startsWith('/pass') ? 'pass' : path.startsWith('/dice') ? 'dice' : path.startsWith('/mines') ? 'mines' : path.startsWith('/crash') ? 'crash' : path.startsWith('/giveaways') ? 'giveaways' : path.startsWith('/profile') ? 'profile' : path.startsWith('/referrals') ? 'referrals' : path.startsWith('/partner') ? 'partner' : path.startsWith('/faq') ? 'faq' : 'home';
    const m = /^\/case\/(\d+)$/.exec(path);
    view.dataset.page = m ? 'case' : tab; // для раскладки на компьютере
    drawTopnav();
    // Нижней панели нет: на всех страницах, кроме главной, работает кнопка «Назад» Telegram
    try {
      if (m || tab !== 'home') TG?.BackButton?.show();
      else TG?.BackButton?.hide();
    } catch {}
    window.scrollTo(0, 0);
    if (path === '/owner') {
      try { TG?.BackButton?.show(); } catch {}
      view.dataset.page = 'owner';
      return renderOwner();
    }
    if (m) return renderCase(Number(m[1]));
    if (tab === 'upgrade') return renderUpgrade(new URLSearchParams(qs || ''));
    if (tab === 'mystery') return renderMystery(new URLSearchParams(qs || ''));
    if (tab === 'tower') return renderGriffinNest();
    if (tab === 'pass') return renderPass();
    if (tab === 'dice') return renderDice();
    if (tab === 'mines') return renderMines();
    if (tab === 'crash') return renderCrash();
    if (tab === 'giveaways') return renderGiveaways();
    if (tab === 'profile') return renderProfile();
    if (tab === 'referrals') return renderReferrals();
    if (tab === 'partner') { setTimeout(sendDiag, 2500); return renderPartner(); }
    if (tab === 'faq') return renderFaq(new URLSearchParams(qs || ''));
    return renderHome();
  }

  // =====================================================================
  //                               ГЛАВНАЯ
  // =====================================================================
  // Песочные часы в пиксельном стиле (рисуем сами, без картинок)
  const HOURGLASS = `<svg class="hourglass" viewBox="0 0 12 20" shape-rendering="crispEdges" aria-hidden="true">
    <rect x="0" y="0" width="12" height="2" fill="#8a5a24"/><rect x="0" y="0" width="12" height="1" fill="#c88a3a"/>
    <rect x="0" y="18" width="12" height="2" fill="#8a5a24"/><rect x="0" y="18" width="12" height="1" fill="#c88a3a"/>
    <rect x="1" y="2" width="1" height="16" fill="#6b4419"/><rect x="10" y="2" width="1" height="16" fill="#6b4419"/>
    <g fill="#cfeee3" opacity=".22"><rect x="3" y="2" width="6" height="3"/><rect x="4" y="5" width="4" height="2"/><rect x="5" y="7" width="2" height="3"/><rect x="4" y="10" width="4" height="2"/><rect x="3" y="12" width="6" height="6"/></g>
    <rect x="3" y="4" width="6" height="1" fill="#f2b33d"/><rect x="4" y="5" width="4" height="2" fill="#f2b33d"/><rect x="5" y="7" width="2" height="1" fill="#f2b33d"/>
    <rect class="sand-stream" x="5.5" y="8" width="1" height="7" fill="#f2b33d"/>
    <rect x="4" y="15" width="4" height="1" fill="#f2b33d"/><rect x="3" y="16" width="6" height="2" fill="#e9a52a"/>
    <rect x="3" y="2" width="1" height="2" fill="#fff" opacity=".35"/>
  </svg>`;
  // ---------- Лента дропов: откуда выпал (подсказка при наведении) и переход по клику ----------
  const drops = new Map();
  function rememberDrop(d) {
    if (!d?.id) return;
    drops.set(String(d.id), d);
    if (drops.size > 300) drops.delete(drops.keys().next().value);
  }
  const dropHref = (d) => (d.source?.kind === 'case' && d.source.caseId ? `#/case/${d.source.caseId}` : d.source?.kind === 'upgrade' ? '#/upgrade' : d.source?.kind === 'mystery' ? '#/mystery' : d.source?.kind === 'mines' ? '#/mines' : d.source?.kind === 'crash' ? '#/crash' : null);
  // Слой «откуда выпал»: при наведении он плавно заезжает на место брейнрота (без шанса апгрейда)
  const srcLayer = (d) => {
    const src = d.source || {};
    if (src.kind === 'case') {
      return `<span class="drop-src">${src.caseImage ? `<img src="${esc(src.caseImage)}" alt="">` : `<i class="ds-ico">${svgIcon('box')}</i>`}<span class="ds-txt"><small>Кейс</small><b>${esc(src.caseName || 'Кейс')}</b></span></span>`;
    }
    if (src.kind === 'upgrade') return `<span class="drop-src"><i class="ds-ico">${svgIcon('upgrade')}</i><span class="ds-txt"><b>Апгрейд</b></span></span>`;
    if (src.kind === 'crash') return `<span class="drop-src"><i class="ds-ico">${svgIcon('crash')}</i><span class="ds-txt"><b>Краш</b></span></span>`;
    if (src.kind === 'mines') return `<span class="drop-src"><i class="ds-ico">${svgIcon('mines')}</i><span class="ds-txt"><b>Мины</b></span></span>`;
    if (src.kind === 'mystery') return `<span class="drop-src"><i class="ds-ico">${svgIcon('mystery')}</i><span class="ds-txt"><b>Мистери</b></span></span>`;
    return '';
  };
  const goDrop = (el) => {
    const d = drops.get(el.dataset.drop);
    const href = d && dropHref(d);
    if (!href) return;
    if (location.hash === href) route();
    else location.hash = href;
  };
  async function openDropPlayer(el) {
    const drop = drops.get(el.dataset.drop);
    if (!drop?.player) return goDrop(el);
    const body = h('<div class="release-profile"><div class="skeleton"></div></div>');
    const panel = openSheet('Профиль игрока', body);
    try {
      const player = await api('/api/player?id=' + encodeURIComponent(drop.id));
      if (sheet !== panel) return;
      const {best, inventory} = player;
      const origin = best?.source;
      const originText = origin?.kind === 'case' ? 'Кейс «' + (origin.caseName || 'Кейс') + '»'
        : origin?.kind === 'upgrade' ? 'Апгрейдер' + (origin.chance != null ? ' · шанс ' + fmt(origin.chance) + '%' : '')
        : ({mystery:'Мистери', dice:'Колор Дайс', mines:'Мины', crash:'Краш'})[origin?.kind] || '';
      const href = best && dropHref(best);
      const shown = inventory.items.reduce((sum,item) => sum + item.qty, 0);
      body.innerHTML = `<div class="me profile-id profile-hero rar-${esc(best?.rarity || '')}"><div class="avatar" data-player-avatar>${esc(player.name?.[0]?.toUpperCase() || '?')}</div>
        <div class="who"><b>${esc(player.name)}</b>${player.username ? `<div class="muted">@${esc(player.username)}</div>` : ''}${inventory.count ? `<span class="profile-worth">🎒 ${fmt(inventory.count)} шт. · ${price(inventory.value)}</span>` : ''}</div></div>
        ${best ? `<section class="profile-best rar-${esc(best.rarity)}"><div class="profile-best-art">${itemPicture(best)}</div>
          <div class="grow"><small class="muted">🏆 Лучший дроп</small><b>${esc(nm(best))}</b>
          <small class="muted">${esc(originText)}</small></div>${price(best.price)}
          ${href ? `<a class="link-btn profile-origin" href="${esc(href)}">К источнику дропа ›</a>` : ''}</section>` : ''}
        <div class="stats"><div class="stat"><b>${fmt(player.cases)}</b><span>Кейсы</span></div><div class="stat"><b>${fmt(player.upgrades)}</b><span>Апгрейды</span></div></div>
        <div class="profile-bag"><h3>Инвентарь</h3><span class="muted">${fmt(inventory.count)} шт. · ${price(inventory.value)}</span></div>
        ${inventory.items.length ? `<div class="items">${inventory.items.map(item => itemCard(item, item.qty > 1 ? `data-profile-qty="×${item.qty}"` : '')).join('')}</div>` : '<div class="empty">Инвентарь пуст</div>'}
        ${inventory.count > shown ? '<p class="muted">Показаны самые дорогие предметы.</p>' : ''}`;
      if (player.photo) {
        const avatar = $('[data-player-avatar]', body);
        tryImage(player.photo).then(url => {
          if (url && sheet === panel) avatar.replaceChildren(h(`<img src="${esc(url)}" alt="" referrerpolicy="no-referrer">`));
        });
      }
      const source = $('.profile-origin', body);
      if (source) source.onclick = () => panel.close();
    } catch (error) {
      if (sheet === panel) { panel.close(); fail(error); }
    }
  }
  if (!modeRuntime) document.addEventListener('click', (e) => {
    const el = e.target.closest?.('[data-drop]');
    if (el) openDropPlayer(el);
  });
  if (!modeRuntime) document.addEventListener('keydown', (e) => {
    const el = e.key === 'Enter' && e.target.closest?.('[data-drop]');
    if (el) openDropPlayer(el);
  });

  const hms = (ms) => {
    const t = Math.max(0, Math.floor(ms / 1000));
    return `${Math.floor(t / 3600)}:${String(Math.floor((t % 3600) / 60)).padStart(2, '0')}:${String(t % 60).padStart(2, '0')}`;
  };
  const dropTile = (d) => (rememberDrop(d), `<div class="drop-tile swap rar-${esc(d.rarity)}" data-drop="${esc(d.id)}" data-id="${esc(d.id)}" role="link" tabindex="0" aria-label="${esc(nmt(d))} — ${fmt(d.price)} BG">${mutTag(d)}${itemPicture(d)}${srcLayer(d)}</div>`);

  function drawTopDrop(home) {
    const box = $('#topDropMain');
    if (!box) return;
    const top = home.top;
    box.classList.toggle('swap', !!top);
    if (top) { rememberDrop(top); box.dataset.drop = top.id; box.setAttribute('role', 'link'); box.tabIndex = 0; } else delete box.dataset.drop;
    box.innerHTML = top
      ? `<div class="td-img rar-${esc(top.rarity)}">${itemPicture(top)}</div>
         <div class="td-info"><span class="td-label">🏆 Топ-дроп дня</span><b class="td-name">${esc(top.name)}</b></div>
         <span class="td-price">${COIN}${fmt(top.price)}</span>${srcLayer(top)}`
      : `<div class="td-img empty-img">${HOURGLASS}</div>
         <div class="td-info"><span class="td-label">🏆 Топ-дроп дня</span><b class="td-name">Сегодня ещё пусто</b><span class="muted td-sub">Открой кейс, и твой дроп окажется здесь</span></div>`;
  }
  function drawDrops(home, animate) {
    const strip = $('#dropsStrip');
    if (!strip) return;
    if (!home.drops.length) { strip.innerHTML = ''; strip.classList.add('hidden'); return; }
    strip.classList.remove('hidden');
    const have = new Set($$('.drop-tile', strip).map((x) => x.dataset.id));
    if (!animate || !have.size) { strip.innerHTML = home.drops.map(dropTile).join(''); return; }
    // новые дропы въезжают слева
    const fresh = home.drops.filter((d) => !have.has(String(d.id)));
    if (!fresh.length) return;
    strip.insertAdjacentHTML('afterbegin', fresh.map(dropTile).join(''));
    $$('.drop-tile', strip).slice(0, fresh.length).forEach((el) => el.classList.add('new'));
    $$('.drop-tile', strip).slice(home.drops.length).forEach((el) => el.remove());
  }
  function drawPromo(home) {
    const box = $('#promoCard');
    if (!box) return;
    const b = home.bonus;
    if (!b) { box.classList.add('hidden'); return; }
    box.classList.remove('hidden');
    box.innerHTML = `
      <div class="promo-top">
        <div class="promo-hero"><img src="/img/brainrots/fortunu-and-cashuru.webp" alt=""><img class="pc pc1" src="/img/coin.webp" alt=""><img class="pc pc2" src="/img/coin.webp" alt=""><img class="pc pc3" src="/img/coin.webp" alt=""></div>
        <div class="promo-time"><span>Осталось времени</span><b id="promoTimer">${hms(new Date(b.endsAt) - Date.now())}</b></div>
        ${HOURGLASS}
      </div>
      <div class="promo-bottom">
        <div class="promo-code-box"><span>Используй промокод</span><button class="promo-code" id="promoCode" aria-label="Скопировать промокод">${esc(b.code)}</button></div>
        <div class="promo-ticket"><b>+${fmt(b.percent)}%</b><span>к пополнению</span></div>
      </div>
      ${b.used
        ? '<p class="promo-used">Этот промокод ты уже использовал. Следующий появится, когда закончится время</p>'
        : '<button class="btn" id="promoUse">Пополнить с промокодом</button>'}`;
    $('#promoCode', box).onclick = () => copy(b.code, 'Промокод скопирован');
    const use = $('#promoUse', box);
    if (use) use.onclick = () => openDeposit('stars', { promo: b.code });
  }

  // Названия разделов кейсов на главной (новый раздел = новая строка здесь + category у кейса)
  const limitedBar = c => c.limit ? `<div class="release-limit"><span>${c.remaining ? `Осталось ${fmt(c.remaining)} из ${fmt(c.limit)}` : 'Кейс исчерпан'}</span><progress max="${c.limit}" value="${c.remaining}"></progress></div>` : '';
  const CASE_SECTIONS = { limited: 'Лимитированные кейсы', free: 'Бесплатные кейсы', start: 'Лёгкий Старт', pixel: 'Пиксельный рай', standard: 'Стандартные кейсы', platina: 'Платиновые кейсы', partner: 'Партнёрские кейсы', allin: 'ALL-IN кейсы' };

  async function renderHome() {
    const t = state.render;
    view.innerHTML = `
      <section class="top-drop">
        <span class="live"><i></i>LIVE</span>
        <div class="td-main" id="topDropMain"><div class="skeleton" style="height:64px;flex:1"></div></div>
        <div class="drops-strip hidden" id="dropsStrip" aria-label="Последние дропы"></div>
      </section>
      <section class="promo-card hidden" id="promoCard"></section>
      ${state.cfg?.pass?.enabled ? `<a class="pass-banner" href="#/pass"><span class="gp-fire small">${PASS_FIRE}<img src="/img/pass-griffin.webp" alt=""></span><span class="grow"><b>GRADER PASS</b><span>Осенний сезон · задания и награды</span></span><span class="pb-go">›</span></a>` : ''}
      <div id="cases"><h2>Кейсы</h2><div class="case-grid">${'<div class="skeleton"></div>'.repeat(4)}</div></div>
      ${siteFooter()}`;
    const loadHome = async (animate) => {
      try {
        const home = await api('/api/home');
        if (stale(t)) return;
        const codeChanged = !state.home?.bonus || !home.bonus || state.home.bonus.code !== home.bonus.code || state.home.bonus.used !== home.bonus.used || state.home.bonus.endsAt !== home.bonus.endsAt || state.home.bonus.percent !== home.bonus.percent;
        state.home = home;
        drawTopDrop(home);
        drawDrops(home, animate);
        if (!animate || codeChanged) drawPromo(home);
      } catch {}
    };
    loadHome(false);
    // Лента и топ-дроп обновляются сами, таймер промокода тикает каждую секунду
    every(10000, () => !document.hidden && loadHome(true));
    every(1000, () => {
      const el = $('#promoTimer');
      const b = state.home?.bonus;
      if (!el || !b) return;
      const left = new Date(b.endsAt) - Date.now();
      el.textContent = hms(left);
      if (left <= 0 && !state.homeRefreshing) {
        state.homeRefreshing = true;
        setTimeout(() => loadHome(false).finally(() => (state.homeRefreshing = false)), 1500);
      }
    });
    try {
      state.cases = await api('/api/cases');
    } catch (e) {
      return fail(e);
    }
    if (stale(t)) return;
    // Разделы кейсов: порядок — как идут кейсы, название раздела — из CASE_SECTIONS
    const card = (c) => `
        <a class="case-card" href="#/case/${c.id}">
          ${c.isNew ? '<i class="case-new">NEW</i>' : ''}<img src="${esc(c.image || '/img/chest.svg')}" alt="">
          <div class="name">${esc(c.name)}</div>
          <div class="row">${!c.itemsCount
            ? '<span class="muted">новинка</span><span class="soon-chip">Скоро</span>'
            : c.freeKind
            ? `<span class="muted">${c.freeKind === 'ref' ? 'по ссылке партнёра' : c.freeKind === 'starter' ? 'новым игрокам' : 'раз в сутки'}</span><span class="free-chip">Бесплатно</span>`
            : `<span class="muted">${c.itemsCount} ${plural(c.itemsCount, 'брейнрот', 'брейнрота', 'брейнротов')}</span>${price(c.price)}`}</div>
          ${limitedBar(c)}
        </a>`;
    const groups = new Map();
    for (const c of state.cases) {
      const k = c.category || 'standard';
      if (!groups.has(k)) groups.set(k, []);
      groups.get(k).push(c);
    }
    const firstSections = ['free', 'limited', 'start', 'pixel', 'standard', 'platina', 'partner'];
    const sections = [...firstSections.filter(key => groups.has(key)).map(key => [key, groups.get(key)]),
      ...[...groups].filter(([key]) => !firstSections.includes(key))];
    $('#cases').innerHTML = state.cases.length
      ? sections.map(([key, list]) => key === 'partner'
        ? `<section class="partner-sec"><header class="ps-head"><span class="ps-live"><i></i>СТРИМЕРЫ</span><h2><span class="ps-t">${CASE_SECTIONS[key]}</span></h2><p>Кейсы наших партнёров — открывай вместе со стримом</p></header><div class="pc-wrap"><button class="pc-nav prev" aria-label="Назад">‹</button><div class="pc-row">${list.map(card).join('')}</div><button class="pc-nav next" aria-label="Дальше">›</button></div></section>`
        : `<h2>${esc(CASE_SECTIONS[key] || key)}</h2><div class="case-grid">${list.map(card).join('')}</div>`).join('')
      : '<h2>Кейсы</h2><div class="empty">Кейсы скоро появятся</div>';
    const track = $('.partner-sec .pc-row');
    if (track) {
      const wrap = track.parentElement;
      const previous = $('.prev', wrap);
      const next = $('.next', wrap);
      const update = () => {
        const max = track.scrollWidth - track.clientWidth;
        wrap.classList.toggle('over', max > 4);
        previous.hidden = track.scrollLeft < 4;
        next.hidden = track.scrollLeft >= max - 4;
      };
      const move = direction => track.scrollBy({left: direction * track.clientWidth * .8,
        behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth'});
      previous.onclick = () => move(-1);
      next.onclick = () => move(1);
      track.addEventListener('scroll', update, {passive:true});
      const observer = new ResizeObserver(() => {
        if (track.isConnected) update();
        else observer.disconnect();
      });
      observer.observe(track);
      update();
    }
  }

  // =====================================================================
  //                         КЕЙС И РУЛЕТКА
  // =====================================================================
  // =====================================================================
  //   Выпал OG: экран трясётся всё сильнее, пока OG едет к маркеру, потом —
  //   вспышка, кольца, лучи, огромное «OG» и пиксельные искры
  // =====================================================================
  const ogFx = (() => {
    let el = null;
    let raf = 0;
    let mode = null; // 'build' — нарастает, 'boom' — толчок и затухание
    let t0 = 0;
    let len = 1;
    let glow = null;
    let timers = [];
    let riseSnd = null; // чтобы оборвать гул, если взрыв раньше (пропуск)
    let pending = null; // ждущий взрыв от arm()
    const later = (fn, ms) => timers.push(setTimeout(fn, ms));
    // Трясём только страницу (шапка с размытием фона на телефоне тяжёлая). На слабых телефонах — меньше искр
    const shaken = () => [view];
    const LOW = matchMedia('(max-width: 700px)').matches || (navigator.hardwareConcurrency || 8) <= 4;
    const vib = (k) => { try { TG?.HapticFeedback?.impactOccurred(k); } catch {} };
    const mount = () => {
      if (el?.isConnected) return el;
      el = h(`<div class="ogfx" aria-hidden="true"><div class="vig"></div><div class="edge"></div><div class="rays"></div><canvas></canvas><div class="flash"></div><div class="ring"></div><div class="ring r2"></div><div class="word"><i></i></div><div class="sub">ВЫПАЛ OG</div></div>`);
      const mask = `url("data:image/svg+xml,${encodeURIComponent(ogSvg('#000').replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" '))}")`;
      const w = $('.word i', el);
      w.style.webkitMaskImage = mask;
      w.style.maskImage = mask;
      document.body.appendChild(el);
      return el;
    };
    const centerY = (anchor) => {
      const rect = anchor?.getBoundingClientRect?.();
      if (!rect?.height) return Math.round(innerHeight * 0.4);
      const top = Math.max(0, rect.top);
      const bottom = Math.min(innerHeight, rect.bottom);
      if (bottom <= top) return Math.round(innerHeight * 0.4);
      return Math.round(Math.min(innerHeight * 0.7, Math.max(innerHeight * 0.25, (top + bottom) / 2)));
    };
    const shake = (now) => {
      let a = 0;
      if (mode === 'build') {
        const p = Math.min(1, (now - t0) / len);
        a = 0.5 + p * p * 6.5;
      } else if (mode === 'boom') {
        const p = (now - t0) / 950;
        a = p < 1 ? 17 * (1 - p) * (1 - p) : 0;
      }
      if (!mode || (mode === 'boom' && a <= 0)) {
        shaken().forEach((x) => { x.style.transform = ''; x.style.willChange = ''; });
        raf = 0;
        return;
      }
      const dx = (Math.random() * 2 - 1) * a;
      const dy = (Math.random() * 2 - 1) * a * 0.7;
      const rot = (Math.random() * 2 - 1) * a * 0.09;
      shaken().forEach((x) => (x.style.transform = `translate3d(${dx.toFixed(1)}px,${dy.toFixed(1)}px,0) rotate(${rot.toFixed(2)}deg)`));
      raf = requestAnimationFrame(shake);
    };
    const startShake = (m, ms = 1) => {
      mode = m;
      t0 = performance.now();
      len = ms;
      shaken().forEach((x) => (x.style.willChange = 'transform'));
      if (!raf && !reduced) raf = requestAnimationFrame(shake);
    };
    // Пиксельные искры цветов OG: разлетаются из центра и падают
    function sparks(cy, n = 150, power = 1) {
      const cv = $('canvas', el);
      if (!cv) return;
      const W = innerWidth;
      const H = innerHeight;
      const dpr = LOW ? 1 : Math.min(1.5, devicePixelRatio || 1);
      n = LOW ? Math.round(n * 0.45) : n;
      if (cv.width !== Math.round(W * dpr)) { cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); }
      const c = cv.getContext('2d');
      c.setTransform(dpr, 0, 0, dpr, 0, 0);
      const cols = ['#ff4fb8', '#ffb547', '#fff27a', '#4dffb0', '#4ad8ff', '#b06cff', '#ffffff'];
      const ps = Array.from({ length: n }, () => {
        const a = Math.random() * Math.PI * 2;
        const v = (4 + Math.random() * 12) * power;
        return { x: W / 2, y: cy, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 3.5, s: 3 + 2 * Math.floor(Math.random() * 3), c: cols[(Math.random() * cols.length) | 0], life: 0, max: 55 + Math.random() * 55 };
      });
      let last = performance.now();
      const step = (now) => {
        const dt = Math.min(2.5, (now - last) / 16.67);
        last = now;
        c.clearRect(0, 0, W, H);
        let alive = 0;
        for (const p of ps) {
          p.life += dt;
          if (p.life > p.max) continue;
          alive++;
          p.vx *= Math.pow(0.965, dt);
          p.vy = p.vy * Math.pow(0.965, dt) + 0.3 * dt;
          p.x += p.vx * dt;
          p.y += p.vy * dt;
          c.globalAlpha = Math.max(0, 1 - p.life / p.max);
          c.fillStyle = p.c;
          c.fillRect(Math.round(p.x), Math.round(p.y), p.s, p.s);
        }
        c.globalAlpha = 1;
        if (alive && el?.isConnected) requestAnimationFrame(step);
        else c.clearRect(0, 0, W, H);
      };
      requestAnimationFrame(step);
    }
    function clear() {
      timers.forEach(clearTimeout);
      timers = [];
      riseSnd?.stop?.();
      riseSnd = null;
      pending?.res();
      pending = null;
      mode = null;
      cancelAnimationFrame(raf);
      raf = 0;
      shaken().forEach((x) => { x.style.transform = ''; x.style.willChange = ''; });
      glow?.classList.remove('og-build');
      glow = null;
      el?.remove();
      el = null;
    }
    // Нарастание: затемнение, пульс по краям, тряска, гул с сердцебиением, вибрация всё чаще
    function build(sec, anchor) {
      if (reduced || sec <= 0.2) return;
      const e = mount();
      e.classList.remove('boom', 'out');
      e.style.setProperty('--cy', centerY(anchor) + 'px');
      e.style.setProperty('--beat', '0.5s');
      requestAnimationFrame(() => e.classList.add('build'));
      glow = anchor || null;
      glow?.classList.add('og-build');
      startShake('build', sec * 1000);
      riseSnd = sfx.ogRise(sec);
      later(() => e.style.setProperty('--beat', '0.3s'), sec * 400);
      later(() => e.style.setProperty('--beat', '0.16s'), sec * 750);
      for (let at = 0, p = 0; at < sec * 1000; p = at / (sec * 1000), at += 520 - p * 400) {
        later(() => vib(p < 0.4 ? 'light' : p < 0.75 ? 'medium' : 'heavy'), at);
      }
    }
    // Взрыв. Промис — когда можно показывать результат (экран уже успокаивается)
    function boom(anchor) {
      timers.forEach(clearTimeout);
      timers = [];
      const e = mount();
      const cy = centerY(anchor || glow);
      glow?.classList.remove('og-build');
      glow = null;
      riseSnd?.stop?.();
      riseSnd = null;
      e.style.setProperty('--cy', cy + 'px');
      e.classList.remove('out', 'boom');
      void e.offsetWidth; // перезапуск анимаций
      e.classList.add('boom');
      sfx.ogBoom();
      vib('heavy');
      later(() => vib('heavy'), 130);
      later(() => vib('rigid'), 280);
      later(() => haptic('success'), 420);
      if (!reduced) {
        startShake('boom');
        sparks(cy, 160, 1);
        later(() => sparks(cy, 90, 0.7), 360);
      }
      later(() => e.classList.add('out'), 1550);
      later(clear, 2100);
      return sleep(1650);
    }
    // Для ленты: нарастание за ~3 с до остановки, взрыв в момент остановки
    function arm(endMs, anchor) {
      const lead = Math.min(3000, endMs * 0.55);
      later(() => build(lead / 1000, anchor), Math.max(0, endMs - lead));
      return new Promise((res) => {
        pending = { anchor, res };
        later(() => fire(), endMs);
      });
    }
    function fire() {
      const pd = pending;
      pending = null;
      if (pd) boom(pd.anchor).then(pd.res);
    }
    // Пропуск прокрута: нарастание отменяем, взрыв — когда лента доедет (через ms)
    function rush(ms) {
      if (!pending) return;
      timers.forEach(clearTimeout);
      timers = [];
      mode = null;
      later(() => fire(), ms);
    }
    return { build, boom, arm, rush, clear };
  })();

  const CARD = 104;
  const STEP = CARD + 8;
  // Сколько карточек пролетает до выигрыша: обычный прокрут — сильный и длинный, быстрый — короткий
  const SPIN = { normal: { win: 125, dur: 9800 }, fast: { win: 36, dur: 2700 } };

  const rCard = (it) => `<div class="r-card rar-${esc(it.rarity)}">${ogTag(it)}${itemPicture(it)}<div class="n">${esc(nm(it))}</div>${price(it.price)}</div>`;
  const itemCard = (it, extra = '') => `<div class="item rar-${esc(it.rarity)}" ${extra}>${ogTag(it)}${itemPicture(it)}<div class="n">${esc(nm(it))}</div>${price(it.price)}</div>`;

  // Дешёвые чаще мелькают в ленте, как и выпадают на самом деле
  function randomItem(pool) {
    const w = pool.map((p) => 1 / Math.pow(Math.max(p.price, 0.01), 0.8));
    let r = Math.random() * w.reduce((a, b) => a + b, 0);
    for (let i = 0; i < pool.length; i++) if ((r -= w[i]) <= 0) return pool[i];
    return pool[0];
  }

  function stripCards(pool, winner, winIdx, len) {
    const top = [...pool].sort((a, b) => b.price - a.price).slice(0, Math.min(4, Math.max(1, Math.ceil(pool.length / 4))));
    const rich = top.filter((x) => x.id !== winner.id).length ? top.filter((x) => x.id !== winner.id) : top;
    const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
    return Array.from({ length: len }, (_, i) => {
      if (i === winIdx) return winner;
      const d = Math.abs(i - winIdx);
      if (d === 1 && Math.random() < 0.75) return pick(rich); // соседи выпавшего — чаще всего дорогие
      if (d === 2 && Math.random() < 0.4) return pick(rich);
      if (d > 2 && Math.random() < 0.12) return pick(rich); // по пути тоже пролетают
      return randomItem(pool);
    });
  }

  function placeStrip(strip, index, offset = 0) {
    const W = strip.parentElement.clientWidth;
    const x = W / 2 - (index * STEP + CARD / 2) + offset;
    strip.style.transform = `translate3d(${x}px,0,0)`;
  }

  // Пока кейс не открывают, лента медленно едет по кругу: все брейнроты, которые могут выпасть
  const idleRaf = new Map();
  function stopIdle(strip) {
    const st = idleRaf.get(strip);
    if (st) {
      clearTimeout(st.timer);
      st.anim?.cancel();
    }
    idleRaf.delete(strip);
  }
  // Медленный ход ленты — анимацией на видеокарте (бесконечный цикл), без JS в каждом кадре.
  // Для новой анимации «линзу» у маркера подправляем ~12 раз в секунду: лента едет медленно, глазу этого хватает
  function idleStrip(strip, pool) {
    stopIdle(strip);
    strip.style.transition = 'none';
    strip.classList.remove('spinning');
    const seq = [...pool].sort(() => Math.random() - 0.5);
    while (seq.length < 6) seq.push(...pool);
    const period = seq.length * STEP;
    const W = strip.parentElement.clientWidth || 390;
    const reps = Math.ceil((W + period) / period) + 1;
    strip.innerHTML = Array.from({ length: reps }, () => seq.map(rCard).join('')).join('');
    const v2 = isV2(strip);
    if (v2) resetFlow(strip);
    const x0 = Math.random() * period;
    strip.style.transform = `translate3d(${-x0}px,0,0)`;
    if (v2) applyFlow(strip, -x0);
    if (reduced) return;
    const speed = 34; // пикселей в секунду
    const dur = (period / speed) * 1000;
    const anim = strip.animate([{ transform: `translate3d(${-x0}px,0,0)` }, { transform: `translate3d(${-x0 - period}px,0,0)` }], { duration: dur, iterations: Infinity });
    const st = { anim, timer: 0 };
    idleRaf.set(strip, st);
    if (!v2) return;
    // таймер, а не кадр анимации: между обновлениями браузер вообще не трогает страницу
    const loop = () => {
      if (!strip.isConnected || idleRaf.get(strip) !== st) return;
      const t = ((anim.currentTime || 0) % dur) / dur;
      applyFlow(strip, -x0 - t * period);
      st.timer = setTimeout(loop, 85);
    };
    st.timer = setTimeout(loop, 85);
  }

  // Щелчок, когда под маркером проходит новая карточка: частота сама замедляется вместе с лентой
  function followStrip(strip, until) {
    const lim = typeof until === 'object' ? until : { until };
    const W = strip.parentElement.clientWidth;
    let last = null;
    const loop = () => {
      if (performance.now() > lim.until || !strip.isConnected) return;
      const m = new DOMMatrixReadOnly(getComputedStyle(strip).transform);
      const idx = Math.floor((W / 2 - m.m41) / STEP);
      if (last !== null && idx !== last) sfx.clack();
      last = idx;
      requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);
  }

  // «Пропустить»: одна кнопка останавливает все ленты разом
  function makeSkip() {
    const fns = [];
    return {
      used: false,
      add(fn) { fns.push(fn); },
      fire() {
        if (this.used) return;
        this.used = true;
        fns.forEach((fn) => fn());
      },
    };
  }

  // ---------- Новая анимация кейса (в настройках можно вернуть старую: case_anim = classic) ----------
  // Лента «каруселью»: карточка под маркером крупнее и светится цветом редкости, края уходят в глубину;
  // старт — сундук трясётся и раскрывается, лента вылетает сразу на полной скорости и долго тормозит.
  const V2_EASE = (() => {
    try {
      if (CSS.supports('animation-timing-function', 'linear(0, 1)')) {
        const pts = Array.from({ length: 41 }, (_, i) => { const t = i / 40; return (1 - Math.pow(1 - t, 4.2)).toFixed(4); });
        return `linear(${pts.join(', ')})`;
      }
    } catch {}
    return 'cubic-bezier(0.1, 0.72, 0.18, 1)';
  })();
  const caseAnimV2 = () => state.cfg?.caseAnim !== 'classic' && !reduced;
  const isV2 = (strip) => strip.parentElement?.classList.contains('v2');
  const RAR_BEAM = { common: '#34e08a', rare: '#4aa3ff', epic: '#b06cff', legendary: '#ffc83d', og: '#ff4fb8' };
  // Оптимизация (важно при ×5): ширину ленты читаем один раз (без чтения разметки в каждом кадре),
  // пишем стиль карточки только если он заметно изменился, карточки, ушедшие из кадра, сбрасываем
  // (иначе каждая остаётся отдельным 3D-слоем), подсветку под маркером на большой скорости обновляем не чаще ~12 раз в секунду.
  function applyFlow(strip, x, now = performance.now()) {
    const W = strip._W || (strip._W = strip.parentElement.clientWidth || 390);
    const cards = strip.children;
    const center = (W / 2 - x - CARD / 2) / STEP; // индекс карточки, что сейчас под маркером (дробный)
    // При ×3/×5 «линза» уже: увеличиваются только карточки у маркера, края гасит затемнение по бокам ленты
    const span = strip._flat ? 2 : Math.ceil(W / 2 / STEP) + 1;
    // На самой большой скорости карточки пролетают по одной за кадр — увеличение там не видно, не тратим на него силы
    const speed = strip._fx == null ? 0 : Math.abs(x - strip._fx);
    strip._fx = x;
    const lensOn = speed < STEP * 0.6;
    const c0 = lensOn ? Math.max(0, Math.floor(center) - span) : 0;
    const c1 = lensOn ? Math.min(cards.length - 1, Math.ceil(center) + span) : -1;
    // ушли из линзы — обычная плоская карточка
    if (strip._c0 != null) {
      for (let i = strip._c0; i <= strip._c1; i++) {
        if (i >= c0 && i <= c1) continue;
        const el = cards[i];
        if (el && el._q != null) { el.style.transform = ''; el.style.opacity = ''; el._q = null; el.classList.remove('lens'); }
      }
    }
    strip._c0 = c0;
    strip._c1 = c1;
    for (let i = c0; i <= c1; i++) {
      const el = cards[i];
      const d = i - center;
      const q = Math.round(d * 24);
      if (el._q === q) continue;
      if (el._q == null) el.classList.add('lens'); // свой слой: дальше двигается без перерисовки
      el._q = q;
      const ad = Math.min(Math.abs(d), 4);
      // объём (поворот) — только для одной ленты; при ×3/×5 — плоское увеличение, так в разы легче для телефона
      if (strip._flat) {
        el.style.transform = `scale(${(1.12 - Math.min(ad, 2) * 0.06).toFixed(3)})`;
      } else {
        el.style.transform = `perspective(700px) rotateY(${Math.max(-38, Math.min(38, -d * 13)).toFixed(1)}deg) scale(${(1.14 - ad * 0.085).toFixed(3)})`;
        el.style.opacity = (1 - ad * 0.17).toFixed(2);
      }
    }
    const hot = Math.round(center);
    if (strip._hotIdx === hot) return false;
    strip._hotIdx = hot;
    // на скорости подсветку и цвет луча не трогаем каждый кадр — глаз всё равно не успевает
    const fastNow = strip._last != null && Math.abs(x - strip._last) > STEP * 0.35;
    strip._last = x;
    if (!fastNow || now - (strip._hotAt || 0) > 85) {
      strip._hotAt = now;
      if (strip._hot !== hot) {
        cards[strip._hot]?.classList.remove('hot');
        cards[hot]?.classList.add('hot');
        strip._hot = hot;
        const rar = cards[hot]?.className.match(/rar-(\w+)/)?.[1] || 'common';
        if (strip._rar !== rar) {
          strip._rar = rar;
          strip.previousElementSibling?.style.setProperty('--beam', RAR_BEAM[rar] || RAR_BEAM.common);
        }
      }
    }
    return true; // новая карточка под маркером — щелчок
  }
  function resetFlow(strip) {
    strip._W = strip.parentElement.clientWidth || 390;
    strip._flat = strip.parentElement.classList.contains('multi');
    strip._c0 = strip._c1 = strip._hot = strip._hotIdx = strip._last = strip._rar = strip._fx = null;
  }
  function stripX(strip, index, offset = 0) {
    return strip.parentElement.clientWidth / 2 - (index * STEP + CARD / 2) + offset;
  }
  // Старт открытия: сам кейс сверху трясётся и раскрывается вспышкой, но остаётся на месте — лента крутится под ним.
  // При ×3 / ×5 вызывается для каждой ленты — анимируем кейс один раз.
  async function caseIntro() {
    const art = $('#caseArt');
    if (!art || art._busy) return;
    art._busy = true;
    art.classList.remove('opening', 'burst');
    void art.offsetWidth;
    art.classList.add('opening');
    await sleep(prefs.fast ? 0 : 560);
    art.classList.remove('opening');
    art.classList.add('burst');
    setTimeout(() => { art.classList.remove('burst'); art._busy = false; }, 600);
  }
  async function spinStripV2(strip, pool, winner, { delay = 0, sound = true, skip = null, intro = null } = {}) {
    const cfg = prefs.fast ? SPIN.fast : SPIN.normal;
    const roulette = strip.parentElement;
    // При ×3/×5 лента короче (меньше карточек в странице — легче телефону), время прокрута то же
    const winIdx = roulette.classList.contains('n5') ? Math.round(cfg.win * 0.5) : roulette.classList.contains('n3') ? Math.round(cfg.win * 0.65) : cfg.win;
    const cards = stripCards(pool, winner, winIdx, winIdx + 8);
    stopIdle(strip);
    roulette.classList.remove('done');
    strip.style.transition = 'none';
    strip.innerHTML = cards.map(rCard).join('');
    resetFlow(strip);
    const x0 = stripX(strip, 3);
    strip.style.transform = `translate3d(${x0}px,0,0)`;
    applyFlow(strip, x0);
    const introMs = intro && !prefs.fast ? 640 : 0;
    // «Пропустить» могут нажать сразу, ещё во время сундука — запоминаем и сразу едем коротким доездом
    let skipNow = null;
    let skipped = false;
    const skipWait = new Promise((r) => skip?.add(() => { skipped = true; r(); skipNow?.(); }));
    if (intro) caseIntro();
    const dur = cfg.dur + delay - introMs;
    const jitter = (Math.random() * 0.7 - 0.35) * CARD;
    const x1 = stripX(strip, winIdx, jitter);
    let k = 0;
    await Promise.race([sleep(introMs), skipWait]);
    // Движение ленты — на видеокарте (Web Animations): даже если телефон занят, лента едет плавно.
    // В кадре JS лишь читает, где сейчас лента, и подправляет карточки рядом с маркером.
    const move = (from, to, ms, easing) => strip.animate([{ transform: `translate3d(${from}px,0,0)` }, { transform: `translate3d(${to}px,0,0)` }], { duration: ms, easing, fill: 'forwards' });
    let a0 = x0;
    let anim = skipped ? move(x0, x1, 420, 'cubic-bezier(0.2, 0.75, 0.25, 1)') : move(x0, x1, dur, V2_EASE);
    await new Promise((done) => {
      let over = false;
      const frame = (now) => {
        if (over || !strip.isConnected) return;
        const pr = anim.effect.getComputedTiming().progress;
        const x = pr == null ? x1 : a0 + (x1 - a0) * pr;
        if (applyFlow(strip, x, now)) {
          if (sound) sfx.tok(pr ?? 1);
          if (k++ < 40 && k % 3 === 0) tick();
        }
        requestAnimationFrame(frame);
      };
      requestAnimationFrame(frame);
      const finish = (an) => an.finished.then(() => {
        if (an !== anim) return;
        over = true;
        strip.style.transform = `translate3d(${x1}px,0,0)`;
        anim.cancel();
        done();
      }, () => {});
      finish(anim);
      // «Пропустить»: с текущего места быстро доезжаем до того же выпавшего брейнрота
      let fastDone = skipped;
      skipNow = () => {
        if (over || fastDone) return;
        fastDone = true;
        const pr = anim.effect.getComputedTiming().progress ?? 1;
        const xc = a0 + (x1 - a0) * pr;
        const old = anim;
        a0 = xc;
        anim = move(xc, x1, 420, 'cubic-bezier(0.2, 0.75, 0.25, 1)');
        old.cancel();
        finish(anim);
      };
    });
    // Остановка: победитель выезжает вперёд, лучи цвета редкости и искры
    strip._fx = x1;
    applyFlow(strip, x1, performance.now() + 1000); // подсветка точно на победителе
    const win = strip.children[winIdx];
    strip.children[strip._hot]?.classList.remove('hot');
    win.classList.add('win');
    // затемняем только видимых соседей, а не всю ленту
    for (let i = Math.max(0, winIdx - 7); i <= winIdx + 7; i++) if (i !== winIdx) strip.children[i]?.classList.add('dim');
    roulette.classList.add('done');
    roulette.querySelector('.marker')?.style.setProperty('--beam', RAR_BEAM[winner.rarity] || RAR_BEAM.common);
    const fx = h(`<div class="r-win-fx rar-${esc(winner.rarity)}"><b></b>${Array.from({ length: 14 }, (_, i) => `<i style="--a:${(i / 14) * 360 + Math.random() * 12}deg;--d:${50 + Math.random() * 60}px"></i>`).join('')}</div>`);
    fx.style.left = `${win.offsetLeft + CARD / 2}px`;
    strip.appendChild(fx);
  }

  async function spinStrip(strip, pool, winner, opts = {}) {
    if (isV2(strip)) return spinStripV2(strip, pool, winner, opts);
    const { delay = 0, sound = true, skip = null } = opts;
    const cfg = prefs.fast ? SPIN.fast : SPIN.normal;
    const winIdx = cfg.win;
    const cards = stripCards(pool, winner, winIdx, winIdx + 6);
    stopIdle(strip);
    strip.style.transition = 'none';
    strip.classList.remove('spinning');
    strip.innerHTML = cards.map(rCard).join('');
    placeStrip(strip, 3);
    strip.getBoundingClientRect(); // применяем стартовую позицию до анимации
    const dur = reduced ? 700 : cfg.dur + delay;
    const jitter = (Math.random() * 0.7 - 0.35) * CARD; // останавливаемся не ровно по центру — живее
    strip.classList.add('spinning');
    strip.style.transition = `transform ${dur}ms cubic-bezier(0.04, 0.7, 0.09, 1)`;
    placeStrip(strip, winIdx, jitter);
    const follow = { until: performance.now() + dur };
    if (sound) followStrip(strip, follow);
    // Лёгкая вибрация, пока лента быстрая
    let k = 0;
    const tk = setInterval(() => (k++ < (prefs.fast ? 8 : 20) ? tick() : clearInterval(tk)), 140);
    const unblur = setTimeout(() => strip.classList.remove('spinning'), dur * 0.62);
    await new Promise((done) => {
      let over = false;
      const end = setTimeout(() => { over = true; done(); }, dur + 60);
      // Пропуск: лента с того места, где сейчас, быстро доезжает до того же выпавшего брейнрота
      skip?.add(() => {
        if (over) return;
        clearTimeout(end);
        clearTimeout(unblur);
        clearInterval(tk);
        strip.classList.remove('spinning');
        const now = getComputedStyle(strip).transform;
        strip.style.transition = 'none';
        strip.style.transform = now;
        strip.getBoundingClientRect();
        const fin = 420;
        strip.style.transition = `transform ${fin}ms cubic-bezier(0.2, 0.75, 0.25, 1)`;
        placeStrip(strip, winIdx, jitter);
        follow.until = performance.now() + fin;
        setTimeout(() => { over = true; done(); }, fin + 40);
      });
    });
    clearInterval(tk);
    // размываем только видимые соседние карточки: blur на сотнях карточек сразу тормозит телефоны
    $$('.r-card', strip).forEach((el, i) => {
      if (i === winIdx) el.classList.add('win');
      else if (Math.abs(i - winIdx) <= 7) el.classList.add('faded');
    });
  }

  const RAR_ORDER = ['common', 'rare', 'epic', 'legendary', 'og'];
  const bestRarity = (items) => items.reduce((a, it) => (RAR_ORDER.indexOf(it.rarity) > RAR_ORDER.indexOf(a) ? it.rarity : a), 'common');

  async function renderCase(id) {
    const t = state.render;
    view.innerHTML = '<div class="skeleton"></div>';
    let cs;
    try {
      cs = await api('/api/cases/' + id);
    } catch (e) {
      view.innerHTML = '<a class="back" href="#/">‹ Все кейсы</a><div class="empty">Кейс не найден</div>';
      return fail(e);
    }
    if (stale(t)) return;
    const header = `
      <a class="back" href="#/">‹ Все кейсы</a>
      <div class="case-head">
        <div class="ch-art" id="caseArt"><img src="${esc(cs.image || '/img/chest.svg')}" alt=""><i class="ch-flash"></i></div>
        <div><h1>${esc(cs.name)}</h1><div class="muted">${!cs.items.length ? 'Скоро откроется' : cs.freeKind === 'ref' ? 'Бесплатно, один раз — по ссылке партнёра' : cs.freeKind === 'starter' ? 'Бесплатно, один раз — новым игрокам' : cs.freeKind ? 'Бесплатно, раз в сутки' : `${cs.items.length} ${plural(cs.items.length, 'брейнрот', 'брейнрота', 'брейнротов')} внутри`}</div></div>
      </div>`;
    if (!cs.items.length) {
      view.innerHTML = header + '<div class="empty">Брейнроты появятся скоро</div>';
      return;
    }
    view.innerHTML = `${header}
      <div id="caseLimit">${limitedBar(cs)}</div>
      <div id="strips"></div>
      <div class="case-ctrl">
        ${cs.freeKind ? '<span></span>' : `<div class="count-seg" id="countSeg" role="group" aria-label="Сколько кейсов открыть">${[1, 3, 5].map((n) => `<button data-n="${n}" class="${prefs.count === n ? 'on' : ''}">×${n}</button>`).join('')}</div>`}
        ${speedSoundHtml()}
      </div>
      ${cs.freeKind ? '<div class="free-box hidden" id="freeBox"></div>' : ''}
      <button class="btn open-btn" id="open"></button>
      ${cs.freeKind ? '' : '<button class="link-btn promo-open" id="promoOpen">Открыть по промокоду</button>'}
      <h2>Что внутри</h2>
      <div class="items">${cs.items.map((i) => itemCard(i)).join('')}</div>`;
    const drawStrips = () => {
      const cnt = openCount(cs);
      $('#strips').innerHTML = Array.from({ length: cnt }, (_, k) => `<div class="roulette ${caseAnimV2() ? 'v2' : ''} ${cnt > 1 ? 'multi' : ''} n${cnt}"><div class="marker"></div><div class="strip" data-k="${k}"></div></div>`).join('');
      $$('#strips .strip').forEach((st) => idleStrip(st, cs.items));
    };
    drawStrips();
    bindSpeedSound(view);
    const btn = $('#open');
    // Бесплатный кейс: условие (подписка / тег) и таймер до следующего открытия
    let free = null;
    const loadFree = async (check = false) => {
      try {
        free = await api(`/api/cases/${cs.id}/free${check ? '?check=1' : ''}`);
      } catch (e) {
        if (check) fail(e);
      }
      if (!stale(t)) update();
      return free;
    };
    const freeEvery = (f) => (!f.hours || f.hours === 24 ? 'раз в сутки' : `раз в ${f.hours} ч`);
    const drawFree = () => {
      const box = $('#freeBox');
      if (!box) return;
      const show = free && !free.nextAt && (!free.ok || free.broken || free.needDeposit);
      box.classList.toggle('hidden', !show);
      if (!show) return void (box.innerHTML = '');
      const sig = JSON.stringify(free);
      if (box.dataset.sig === sig) return;
      box.dataset.sig = sig;
      if (free.broken) return void (box.innerHTML = '<p>Кейс скоро заработает — загляни чуть позже</p>');
      if (free.kind === 'starter') { box.textContent = free.used ? 'Кейс уже открыт' : 'Доступно до первого открытия кейса'; return; }
      if (free.kind === 'ref') {
        box.innerHTML = free.used ? '' : '<p>Реферальный кейс доступен при входе по ссылке партнёра.</p>';
        if (free.used) box.classList.add('hidden');
        return;
      }
      if (free.needDeposit) {
        box.innerHTML = `<p>Бесплатные кейсы — для тех, кто пополнил баланс от <b>${fmt(free.needDeposit.min)} BG</b>. Ты пополнил: ${fmt(free.needDeposit.have)} BG</p><button class="btn ghost" id="freeDep">Пополнить</button>`;
        $('#freeDep', box).onclick = () => openDeposit();
        return;
      }
      if (free.kind === 'channel') {
        box.innerHTML = `<p>Подпишись на наш канал${free.channel?.title ? ` <b>${esc(free.channel.title)}</b>` : ''} — и открывай этот кейс бесплатно ${freeEvery(free)}</p>
          ${free.channel?.url ? '<button class="btn ghost" id="freeGo">Подписаться</button>' : ''}`;
        const go = $('#freeGo', box);
        if (go) go.onclick = () => { try { TG?.openTelegramLink ? TG.openTelegramLink(free.channel.url) : window.open(free.channel.url, '_blank'); } catch { window.open(free.channel.url, '_blank'); } };
      } else {
        box.innerHTML = `<p>Добавь <b>${esc(free.tag)}</b> в своё имя в Telegram — и открывай этот кейс бесплатно ${freeEvery(free)}</p>
          <div class="free-tag-row"><code>${esc(free.tag)}</code><button class="btn ghost" id="freeCopy">Скопировать</button></div>
          <p class="muted">Настройки Telegram → нажми на своё имя → впиши в имя или фамилию. Уберёшь тег — кейс снова закроется</p>`;
        $('#freeCopy', box).onclick = () => copy(free.tag, 'Скопировано');
      }
    };
    const update = () => {
      const n = openCount(cs);
      const test = isTest();
      const enough = (test ? state.me?.testBalance ?? 0 : state.me?.balance ?? 0) >= cs.price * n;
      $('#testBal') && ($('#testBal').textContent = fmt(state.me.testBalance || 0));
      $('#promoOpen')?.classList.toggle('hidden', test);
      $$('#countSeg button').forEach((b) => (b.disabled = state.busy));
      // Пока крутится — на месте кнопки «Открыть» кнопка «Пропустить»
      if (state.busy && state.skip) {
        btn.classList.add('skip');
        btn.disabled = state.skip.used;
        btn.innerHTML = state.skip.used ? 'Останавливаю…' : `${SKIP_ICON}<span>Пропустить</span>`;
        btn.onclick = () => { state.skip?.fire(); update(); };
        return;
      }
      btn.classList.remove('skip');
      btn.disabled = state.busy;
      if (test) {
        $('#freeBox')?.classList.add('hidden');
        btn.disabled = state.busy || !enough;
        btn.innerHTML = enough ? `Открыть${n > 1 ? ` ${n} шт.` : ''} за ${price(cs.price * n)}` : 'Недостаточно BG';
        btn.onclick = (event) => openFlow(cs, update, null, true, pressedButtonSide(event));
        return;
      }
      if (cs.limit) $('#caseLimit').innerHTML = limitedBar(cs);
      if (cs.limit && cs.remaining < n) {
        btn.disabled = true;
        btn.textContent = cs.remaining ? 'Осталось меньше кейсов — выбери другое количество' : 'Кейс исчерпан';
        return;
      }
      if (cs.freeKind) {
        drawFree();
        const left = free?.nextAt ? new Date(free.nextAt) - Date.now() : 0;
        if (!free) { btn.disabled = true; btn.textContent = 'Проверяю…'; return; }
        if (left > 0) { btn.disabled = true; btn.innerHTML = `Следующий через <span class="mono">${hms(left)}</span>`; return; }
        if (free.nextAt) { free.nextAt = null; loadFree(); }
        if (free.broken) { btn.disabled = true; btn.textContent = 'Скоро'; return; }
        if (free.kind === 'ref' || free.kind === 'starter') {
          btn.disabled = state.busy || !free.ok;
          btn.textContent = free.used ? 'Уже открыт' : free.ok ? 'Открыть бесплатно' : free.kind === 'starter' ? 'Только для новых игроков' : 'Только по ссылке партнёра';
          btn.onclick = free.ok ? event => openFlow(cs, update, null, false, pressedButtonSide(event)) : null;
          return;
        }
        if (free.needDeposit) { btn.disabled = false; btn.textContent = 'Пополнить баланс'; btn.onclick = () => openDeposit(); return; }
        if (!free.ok) {
          btn.textContent = free.kind === 'channel' ? 'Я подписался — проверить' : 'Я добавил — проверить';
          btn.onclick = async () => {
            btn.disabled = true;
            const r = await loadFree(true);
            if (r && !r.ok && !r.broken) toast(r.kind === 'channel' ? 'Подписка пока не видна — подпишись и нажми ещё раз' : 'Тег в имени пока не виден — добавь и нажми ещё раз');
          };
          return;
        }
        btn.textContent = 'Открыть бесплатно';
        btn.onclick = (event) => openFlow(cs, update, null, false, pressedButtonSide(event));
        return;
      }
      btn.innerHTML = enough ? `Открыть${n > 1 ? ` ${n} шт.` : ''} за ${price(cs.price * n)}` : 'Пополнить баланс';
      btn.onclick = enough ? (event) => openFlow(cs, update, null, false, pressedButtonSide(event)) : () => openDeposit();
    };
    $$('#countSeg button').forEach((b) => (b.onclick = () => {
      if (state.busy) return;
      prefs.count = Number(b.dataset.n);
      savePrefs();
      $$('#countSeg button').forEach((x) => x.classList.toggle('on', x === b));
      tick();
      drawStrips();
      update();
    }));
    if ($('#tTest')) {
      $('#tTest').onclick = (e) => {
        if (state.busy) return;
        state.testMode = !state.testMode;
        e.currentTarget.classList.toggle('on', state.testMode);
        e.currentTarget.setAttribute('aria-pressed', state.testMode);
        update();
      };
      $('#testSell').onclick = () => sellTestAll(update);
    }
    update();
    state.caseUpdate = update;
    if ($('#promoOpen')) $('#promoOpen').onclick = () => { if (!state.busy) promoOpenSheet(cs, update); };
    if (cs.freeKind) {
      update.reloadFree = () => loadFree();
      loadFree();
      every(1000, () => free?.nextAt && !state.busy && update());
    }
  }

  // Тест-деньги — только у админов; открытия на них не идут в статистику и не выводятся
  const isTest = () => !!(state.testMode && state.me?.isAdmin);
  async function sellTestAll(update) {
    try {
      const r = await api('/api/test/sell', { method: 'POST', body: {} });
      state.me.testBalance = r.testBalance;
      toast(`Продано за ${fmt(r.total)} BG`);
      update?.();
    } catch (e) { fail(e); }
  }
  // Бесплатный кейс открывается по одному (на тест-деньги — сколько угодно)
  const openCount = (cs) => (cs.freeKind && !isTest() ? 1 : prefs.count);

  // Открыть кейс по промокоду (код создаёт админ: на этот кейс, каждый игрок — один раз)
  function promoOpenSheet(cs, update) {
    const body = h(`<div>
      <p class="hint">Введи промокод на кейс «${esc(cs.name)}» — откроешь его бесплатно один раз.</p>
      <label class="field"><span>Промокод</span><input id="cpCode" autocomplete="off" autocapitalize="characters" spellcheck="false" maxlength="32" placeholder="Например, BRAINROT"></label>
      <button class="btn" id="cpGo">Открыть бесплатно</button></div>`);
    const s = openSheet('Открыть по промокоду', body);
    const inp = $('#cpCode', body);
    setTimeout(() => inp.focus(), 50);
    const go = () => {
      const code = inp.value.trim().toUpperCase();
      if (code.length < 3) return toast('Введи промокод', 'err');
      s.close();
      openFlow(cs, update, code);
    };
    $('#cpGo', body).onclick = go;
    inp.onkeydown = (e) => { if (e.key === 'Enter') go(); };
  }

  function pressedButtonSide(event) {
    // Keyboard activation has no pointer position.
    if (!event?.detail) return undefined;
    const { left, width } = event.currentTarget.getBoundingClientRect();
    return event.clientX < left + width / 2 ? 'left' : 'right';
  }

  async function openFlow(cs, update, promo = null, test = false, buttonSide) {
    if (state.busy) return;
    const n = promo ? 1 : openCount(cs);
    state.busy = true;
    update();
    lockNav(true);
    try {
      const v2 = caseAnimV2();
      const r = test
        ? await api(`/api/test/open/${cs.id}`, { method: 'POST', body: { count: n, expectedPrice: cs.price, buttonSide } })
        : await api(`/api/cases/${cs.id}/open`, { method: 'POST', body: { key: newKey(), count: n, expectedPrice: cs.price, buttonSide, ...(promo ? { promo } : {}) } });
      if (promo) toast('Промокод сработал — открываем бесплатно');
      if (test) state.me.testBalance = r.testBalance;
      else setBalance(r.balance);
      const strips = $$('#strips .strip');
      if (!reduced && !liteMode() && cs.image && strips[0]) {
        const image = esc(cs.image);
        const intro = h(`<div class="case-intro-flash" style="--intro-duration:${prefs.fast ? 180 : 360}ms" aria-hidden="true">
          <div class="case-intro-chest">
            <img class="case-intro-base" src="${image}" alt="">
            <img class="case-intro-lid" src="${image}" alt="">
          </div>
        </div>`);
        strips[0].parentElement.append(intro);
        try {
          await sleep(prefs.fast ? 180 : 360);
        } finally {
          intro.remove();
        }
      }
      if (!v2) sfx.start();
      // Ленты стартуют вместе и останавливаются по очереди; щёлкает только первая, чтобы звук не был кашей
      const delays = r.drops.map((d, k) => k * (prefs.fast ? (n > 3 ? 120 : 180) : n > 3 ? 280 : 420));
      // Выпал OG: за пару секунд до остановки экран начинает трястись, на остановке — взрыв
      const ogK = r.drops.map((d, k) => (d.item.rarity === 'og' ? k : -1)).filter((k) => k >= 0).pop();
      const ogDone = ogK != null ? ogFx.arm((reduced ? 700 : (prefs.fast ? SPIN.fast : SPIN.normal).dur + delays[ogK]), strips[ogK].parentElement) : null;
      // Кнопка «Пропустить»: ленты сразу доезжают, а если выпал OG — взрыв всё равно будет, как только они встанут
      const skip = makeSkip();
      if (ogDone) skip.add(() => ogFx.rush(480));
      // новая анимация: «вжух» на старте, тихий тянущий фон до последней остановки
      let pad = null;
      if (v2) {
        sfx.whoosh();
        // выпал OG — у него свой нарастающий гул, тянущий фон не накладываем
        if (!ogDone) pad = sfx.spinPad(((prefs.fast ? SPIN.fast : SPIN.normal).dur + delays[delays.length - 1]) / 1000);
        if (pad) skip.add(() => pad.stop());
      }
      state.skip = skip;
      update();
      let landed = 0;
      await Promise.all(r.drops.map((d, k) => spinStrip(strips[k], cs.items, d.item, { delay: delays[k], sound: k === 0, skip, intro: cs.image }).then(() => {
        if (!v2 || ogDone) return; // у OG свой звук
        // ×1 — колокольчик сразу на остановке; ×3 / ×5 — нота на каждую ленту, по нарастающей
        if (n === 1) sfx.reveal(d.item.rarity);
        else sfx.land(landed++, d.item.rarity);
      })));
      pad?.stop();
      if (v2 && !ogDone && n > 1) setTimeout(() => sfx.reveal(bestRarity(r.drops.map((d) => d.item)), true), 260);
      state.skip = null;
      if (ogDone) await ogDone;
      else if (caseAnimV2()) await sleep(prefs.fast ? 250 : 700); // дать увидеть победителя с лучами
      lockNav(false);
      if (!ogDone) {
        haptic('success');
        if (!v2) sfx.win(bestRarity(r.drops.map((d) => d.item)));
      }
      if (cs.limit && Number.isInteger(r.remaining)) {
        cs.remaining = r.remaining;
        $('#caseLimit').innerHTML = limitedBar(cs);
      }
      showDrop(cs, r, update);
      if (state.guideActive && !test) dispatchEvent(new CustomEvent('bg-guide-case-open', {detail:cs.id}));
      if (!test) setTimeout(() => liveTick(true), 400); // свой дроп сразу появляется в ленте слева (на компьютере)
    } catch (e) {
      ogFx.clear();
      if (e.code === 'case_limit') {
        const fresh = await api('/api/cases/' + cs.id).catch(() => null);
        if (fresh) cs.remaining = fresh.remaining;
      }
      fail(e);
    } finally {
      state.skip = null;
      lockNav(false);
      state.busy = false;
      if (cs.freeKind && !test) update.reloadFree?.();
      update();
    }
  }

  function showDrop(cs, r, update) {
    const drops = r.drops || [r];
    const n = drops.length;
    const total = drops.reduce((a, d) => a + d.item.price, 0);
    // Монеты уже на балансе — продавать и апгрейдить можно только брейнротов
    const items = drops.filter((d) => !d.item.coins);
    const coins = drops.reduce((a, d) => a + (d.item.coins ? d.item.price : 0), 0);
    const sellSum = items.reduce((a, d) => a + d.item.price, 0);
    const again = openCount(cs);
    const test = !!r.test;
    const soldOut = !test && cs.limit && cs.remaining < again;
    const enough = (test ? state.me.testBalance : state.me.balance) >= cs.price * again;
    const body = h(`
      <div>
        ${!reduced && drops.some(d => ['legendary', 'og'].includes(d.item.rarity)) ? `<div class="drop-confetti" aria-hidden="true">
          ${Array.from({length: 20}, (_, i) => `<i style="--x:${i * 37 % 100}%;--delay:${i % 7 * 80}ms;--hue:${i * 47 % 360}"></i>`).join('')}</div>` : ''}
        <div class="result-row n${n}">${drops.map((d, i) => `
          <div class="result-card shine drop-reveal rar-${esc(d.item.rarity)}" style="--reveal-delay:${i * (prefs.fast ? 60 : 140)}ms">${ogTag(d.item)}
            ${cs.image ? `<span class="drop-case-back" aria-hidden="true"><img src="${esc(cs.image)}" alt=""></span>` : ''}
            ${itemPicture(d.item, true)}
            <b>${esc(d.item.name)}</b>
            ${price(d.item.price)}
          </div>`).join('')}
        </div>
        ${n > 1 ? `<div class="result-total"><span>Всего выпало на</span>${price(total)}</div>` : ''}
        ${coins ? `<div class="result-total coins-got"><span>Зачислено на баланс</span>${price(coins)}</div>` : ''}
        ${items.length ? `<div class="btn-row" style="margin-top:18px">
          <button class="btn ghost" data-a="sell">Продать за ${price(sellSum)}</button>
          <button class="btn ghost" data-a="upgrade">Апгрейд</button>
        </div>` : ''}
        <button class="btn" data-a="again" style="margin-top:${items.length ? 8 : 18}px">${test ? (enough ? `Ещё${again > 1 ? ` ${again} шт.` : ''} за ${price(cs.price * again)}` : 'Готово') : cs.freeKind || soldOut ? 'Готово' : enough ? `Открыть ещё${again > 1 ? ` ${again} шт.` : ''} за ${price(cs.price * again)}` : 'Пополнить баланс'}</button>
        
      </div>`);
    const s = openSheet((n > 1 && !coins ? `Тебе выпало ${n} ${plural(n, 'брейнрот', 'брейнрота', 'брейнротов')}` : 'Тебе выпало'), body);
    const sellBtn = $('[data-a=sell]', body);
    if (sellBtn) sellBtn.onclick = async (ev) => {
      ev = { currentTarget: ev.currentTarget }; // после await у события пропадает currentTarget
      ev.currentTarget.disabled = true;
      try {
        if (test) {
          const res = await api('/api/test/sell', { method: 'POST', body: { ids: items.map((d) => d.inventoryId) } });
          state.me.testBalance = res.testBalance;
          toast(`Продано за ${fmt(res.total)} BG`);
          s.close();
          return update();
        }
        const res = await api('/api/inventory/sell', { method: 'POST', body: { ids: items.map((d) => d.inventoryId), key: newKey() } });
        setBalance(res.balance);
        toast(`Продано за ${fmt(res.total)} BG`);
        s.close();
        update();
      } catch (e) {
        ev.currentTarget.disabled = false;
        fail(e);
      }
    };
    const upBtn = $('[data-a=upgrade]', body);
    if (upBtn) upBtn.onclick = () => {
      s.close();
      // Один дроп — сразу в ставку; несколько — просто открываем апгрейдер, игрок выберет сам
      location.hash = items.length === 1 ? `#/upgrade?item=${items[0].inventoryId}` : '#/upgrade';
    };
    $('[data-a=again]', body).onclick = () => {
      s.close();
      if (test) return enough ? openFlow(cs, update, null, true) : update();
      if (cs.freeKind || soldOut) return update();
      if (enough) openFlow(cs, update);
      else openDeposit();
    };
  }

  // =====================================================================
  //                              АПГРЕЙДЕР
  // =====================================================================
  const R = 110;
  const C = 2 * Math.PI * R;
  const up = { selected: [], target: null, preset: 'x2', data: null, tab: 'mine', angle: 0, spinning: false, inv: [], shop: null, q: '', view: 'targets' };
  const boughtTag = (i) => (i.test ? testTag : i.bought ? '<span class="bought-tag" title="Куплен за баланс — вывести нельзя">куплен</span>' : i.reward ? '<span class="bought-tag" title="Награда за серию — вывести нельзя">награда</span>' : '');

  const riskColor = (ch) => (ch >= 45 ? 'var(--crystal)' : ch >= 25 ? 'var(--amber)' : 'var(--ember)');

  async function renderUpgrade(qs) {
    const t = state.render;
    const pre = (qs.get('items') || qs.get('item') || '').split(',').map(Number).filter((x) => Number.isSafeInteger(x) && x !== 0);
    up.spinning = false; // если прошлый апгрейд прервали уходом со страницы — не зависаем
    up.selected = pre.length ? pre.slice(0, state.cfg.upgrade.maxItems) : up.selected;
    up.target = null;
    up.data = null;
    up.shop = null;
    up.q = '';
    up.view = 'targets';
    up.preset = 'x2';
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
      <div class="ring-wrap ${prefs.squareUpgrade ? 'is-square' : ''}">
        <svg class="up-ring-face" viewBox="0 0 260 260" aria-hidden="true">
          <g class="ring-ticks">${ticks}</g>
          <circle class="ring-track" cx="130" cy="130" r="${R}"/>
          <defs><linearGradient id="goldGrad" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff3b0"/><stop offset=".45" stop-color="#ffc83d"/><stop offset="1" stop-color="#d98a00"/></linearGradient></defs>
          <circle class="ring-arc" id="arc" cx="130" cy="130" r="${R}" transform="rotate(-90 130 130)" stroke-dasharray="0 ${C / 2} 0 ${C}"/>
          <circle class="ring-gold" id="goldArc" cx="130" cy="130" r="${R}" transform="rotate(-90 130 130)" stroke-dasharray="0 ${C / 2} 0 ${C}"/>
        </svg>
        <div class="up-square">
          <div class="up-square-field">
            <div class="up-square-zones" aria-hidden="true">
              <div class="up-square-win"></div><div class="up-square-line"></div><div class="up-square-gold"></div>
            </div>
            <div class="up-square-label up-square-label-win"><span>Победа</span><b data-square-win>0%</b></div>
            <div class="up-square-label up-square-label-loss"><span>Проигрыш</span><b data-square-loss>100%</b></div>
            <div class="up-square-mark" aria-hidden="true"></div>
            <div class="up-square-impact" aria-hidden="true"></div>
          </div>
        </div>
        <div class="gold-rays" aria-hidden="true"></div>
        <div class="pointer" id="pointer"><div class="ptr-tail" id="ptrTail"></div></div>
        <div class="ring-center" id="rc"><div class="pct" id="pct">0%</div><div class="lbl" id="rlbl">шанс</div></div>
        <div class="gold-burst" id="goldBurst" aria-hidden="true"></div>
      </div>
      <div class="slots">
        <div class="slot" id="slotIn"></div>
        <div class="arrow-between">›</div>
        <div class="slot" id="slotOut"></div>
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
    bindSpeedSound(view);
    try {
      up.inv = (await api('/api/inventory')).filter((i) => i.status === 'owned');
    } catch (e) {
      return fail(e);
    }
    if (stale(t)) return;
    up.selected = up.selected.filter((id) => up.inv.some((i) => i.id === id));
    up.tab = up.selected.length ? 'right' : 'mine';
    if (up.selected.length) await loadTargets();
    $('#upSearch').oninput = (e) => { up.q = e.target.value.trim().toLowerCase(); drawRight(); };
    drawUpgrade();
  }

  let targetsSeq = 0;
  async function loadTargets() {
    const my = ++targetsSeq;
    up.data = null;
    up.target = null;
    up.loading = up.selected.length > 0;
    if (!up.selected.length) return;
    try {
      const data = await api('/api/upgrade/targets', { method: 'POST', body: { ids: up.selected } });
      if (my !== targetsSeq) return; // пока ждали, игрок уже выбрал другое — этот ответ устарел
      up.loading = false;
      up.data = data;
      const p = up.data.presets.find((x) => x.label === up.preset && x.target) || up.data.presets.find((x) => x.target);
      up.preset = p ? p.label : null;
      up.target = p ? p.target : null;
    } catch (e) {
      if (my === targetsSeq) up.loading = false;
      fail(e);
    }
  }

  function drawUpgrade({ lists = true } = {}) {
    const cfg = state.cfg.upgrade;
    const chance = up.target ? up.target.chance : 0;
    const arc = $('#arc');
    if (!arc) return;
    if (!up.spinning) {
      arc.setAttribute('stroke-dasharray', zoneDash(chance));
      arc.style.stroke = riskColor(chance);
      setSquareChance(chance);
      setSquareMark($('.up-square-mark', view), 0.5, 0.5);
    }
    $('#pct').textContent = `${fmt(chance)}%`;
    $('#rlbl').textContent = up.target ? 'шанс' : 'выбери брейнрота';

    const chosen = up.inv.filter((i) => up.selected.includes(i.id));
    const sum = chosen.reduce((a, i) => a + i.item.price, 0);
    const slotIn = $('#slotIn');
    slotIn.classList.toggle('full', chosen.length > 0);
    slotIn.innerHTML = chosen.length
      ? `<div class="imgs ${chosen.length === 1 ? 'one' : ''}">${chosen.map(i => itemPicture(i.item, chosen.length === 1)).join('')}</div>
         <div>${chosen.length === 1 ? nmi(chosen[0].item) : `${chosen.length} брейнрота`}</div>${price(sum)}`
      : `<div class="t">Твоя ставка</div><div class="t">выбери до ${cfg.maxItems} своих брейнротов</div>`;
    const slotOut = $('#slotOut');
    slotOut.classList.toggle('full', !!up.target);
    slotOut.innerHTML = up.target
      ? `<div class="imgs one">${itemPicture(up.target, true)}</div><div>${nmi(up.target)}</div>${price(up.target.price)}`
      : `<div class="t">Цель</div><div class="t">${up.loading ? 'подбираю…' : chosen.length ? 'нет подходящих целей' : 'появится после выбора ставки'}</div>`;

    const presets = up.data?.presets || cfg.presets.map((p) => ({ ...p, target: null }));
    $('#mults').innerHTML = presets
      .map((p) => `<button class="chip ${up.preset === p.label && up.target ? 'on' : ''}" data-p="${p.label}" ${p.target ? '' : 'disabled'}>${p.label} <small>${fmt(p.chance)}%</small></button>`)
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
    $('#go').disabled = !up.target || up.spinning;
    $$('#upSeg button').forEach((b) => b.classList.toggle('on', b.dataset.t === up.tab));
    if (lists) drawUpList();
    else if (up.view !== 'shop' && up.selected.length && up.data) drawRight();
    else markRight();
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
        .map((i) => `<button class="item rar-${esc(i.item.rarity)}" data-id="${i.id}">${ogTag(i.item)}${boughtTag(i)}${itemPicture(i.item)}<div class="n">${esc(nm(i.item))}</div>${price(i.item.price)}</button>`)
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
        drawUpgrade({ lists: false }); // ставка в слоте видна сразу, шансы подтянутся следом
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
      const list = up.shop.items.filter(item => item.price >= 10 && match(item))
        .sort((a, b) => a.price - b.price || a.id - b.id);
      const byId = new Map(up.shop.items.map(item => [item.id, item]));
      const count = [...shopCart.values()].reduce((sum, n) => sum + n, 0);
      const total = [...shopCart].reduce((sum, [id, n]) => sum + (byId.get(id)?.price || 0) * n, 0);
      const cart = count ? `<div class="release-cart"><span class="grow">${count} шт. · ${price(total)}</span><button type="button" class="link-btn" data-cart="clear" ${shopBuying ? 'disabled' : ''}>Очистить</button><button type="button" class="btn small" data-cart="buy" ${shopBuying ? 'disabled' : ''}>Купить</button></div>` : '';
      paint(`shop|${qy}|${JSON.stringify([...shopCart])}|${shopBuying}`, `<div class="shop-warn">⚠️ <b>Брейнротов из магазина нельзя вывести.</b> Их можно поставить в игру или продать.</div>
        <div class="items">${list.map(it => {
          const n = shopCart.get(it.id);
          return `<div class="release-shop-entry"><button class="item rar-${esc(it.rarity)}" data-id="${it.id}" ${shopBuying ? 'disabled' : ''}>${ogTag(it)}${itemPicture(it)}<div class="n">${esc(nm(it))}</div>${price(it.price)}<small class="buy-lbl">${n ? 'В корзине ×' + n : 'В корзину'}</small></button>${n ? `<button type="button" class="release-minus" data-minus="${it.id}" aria-label="Убрать одного" ${shopBuying ? 'disabled' : ''}>−</button>` : ''}</div>`;
        }).join('') || '<div class="empty">Ничего не нашлось</div>'}</div>${cart}`, ev => {
        if (shopBuying) return;
        const action = ev.target.closest('[data-cart]')?.dataset.cart;
        const minus = ev.target.closest('[data-minus]');
        const item = ev.target.closest('.item[data-id]');
        if (action === 'buy') return buyShopCart();
        if (action === 'clear') shopCart.clear();
        else if (minus) {
          const id = Number(minus.dataset.minus);
          const quantity = shopCart.get(id) - 1;
          if (quantity) shopCart.set(id, quantity);
          else shopCart.delete(id);
        } else if (item && count < 100) {
          const id = Number(item.dataset.id);
          shopCart.set(id, (shopCart.get(id) || 0) + 1);
        } else return;
        shopOperationKey = null;
        tick();
        drawRight();
      });
      return;
    }
    $('#upRightHint').textContent = 'цель апгрейда';
    if (!up.data) {
      // шансы ещё грузятся — оставляем прежний список, только без отметки
      $$('.item.sel', box).forEach((x) => x.classList.remove('sel'));
      return;
    }
    if (!up.data.targets?.length) {
      search.classList.add('hidden');
      paint('none', `<div class="empty">Нет брейнротов с шансом от ${state.cfg.upgrade.minChance}% до ${state.cfg.upgrade.maxChance}%. Измени ставку</div>`);
      return;
    }
    search.classList.remove('hidden');
    const targets = up.data.targets.filter(match).sort((a, b) => a.price - b.price || a.id - b.id);
    paint(`t|${qy}|${JSON.stringify(targets)}`, `<div class="items">${targets
      .map(it => `<button class="item rar-${esc(it.rarity)}" data-id="${it.id}">${ogTag(it)}${itemPicture(it)}
        <div class="n">${esc(nm(it))}</div>${price(it.price)}<small class="muted">${fmt(it.chance)}%</small></button>`).join('') ||
        '<div class="empty">Ничего не нашлось</div>'}</div>`, ev => {
      const button = ev.target.closest('.item[data-id]');
      if (!button || up.spinning || !up.data) return;
      const target = up.data.targets.find(item => item.id === Number(button.dataset.id));
      if (!target) return;
      up.target = target;
      up.preset = up.data.presets.find(p => p.target?.id === target.id)?.label || null;
      tick();
      drawUpgrade({ lists: false });
    });
    markRight();
  }

  function markRight() {
    const box = $('#upList');
    if (!box || up.view === 'shop' || !up.selected.length) return;
    for (const button of box.querySelectorAll('.item[data-id]')) {
      button.classList.toggle('sel', Number(button.dataset.id) === up.target?.id);
    }
  }

  const shopCart = new Map();
  let shopBuying = false;
  let shopOperationKey;
  async function buyShopCart() {
    if (shopBuying || up.spinning || !shopCart.size) return;
    const items = [...shopCart].map(([itemId, count]) => ({itemId, count}));
    shopBuying = true;
    shopOperationKey ||= newKey();
    drawRight();
    try {
      const result = await api('/api/shop/buy', {method:'POST', body:{items, key:shopOperationKey}});
      shopCart.clear();
      shopOperationKey = null;
      setBalance(result.balance);
      toast(`Куплено предметов: ${result.items.length}`);
      haptic('success');
      if ($('#upList')) {
        up.inv = (await api('/api/inventory')).filter(item => item.status === 'owned');
        drawUpgrade();
      }
    } catch (error) { fail(error); }
    finally { shopBuying = false; drawRight(); }
  }

  // Зона выигрыша — внизу круга: дуга из «chance» процентов с серединой на 6 часах.
  // Число с сервера (0–100) ложится на круг так: начало зоны + roll × 3,6°.
  const zoneStart = (pct) => 180 - pct * 1.8; // градусы от 12 часов по часовой
  const zoneDash = (pct, mid = pct / 2, size = pct) => `0 ${(C * (zoneStart(pct) + (mid - size / 2) * 3.6)) / 360} ${(C * size) / 100} ${C}`;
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

  const squareBoundary = odds => odds <= 0.5 ? Math.sqrt(2 * odds) : 2 - Math.sqrt(2 * (1 - odds));

  function setSquareChance(chance, gold = false) {
    const field = $('.up-square-field', view);
    if (!field) return;
    field.style.setProperty('--square-cut', `${squareBoundary(chance / 100) * 100}%`);
    field.style.setProperty('--win-color', gold ? 'var(--gold)' : 'var(--crystal)');
    $('[data-square-win]', field).textContent = `${fmt(chance)}%`;
    $('[data-square-loss]', field).textContent = `${fmt(Number((100 - chance).toFixed(2)))}%`;
  }

  function setSquareMark(node, x, y) {
    node.style.left = `${x * 100}%`;
    node.style.top = `${y * 100}%`;
  }

  const reflectSquare = value => 1 - Math.abs(((value % 2) + 2) % 2 - 1);

  function squareTrajectory(chance, roll, short) {
    const makeAxis = (finish, crossings) => {
      const cell = Math.random() < 0.5 ? -crossings : crossings;
      return cell + (cell % 2 ? 1 - finish : finish) - 0.5;
    };
    const won = roll < chance;
    const low = won ? 0 : chance;
    const high = won ? chance : 100;
    const inset = Math.min((high - low) * 0.14, 3.5);
    const diagonal = squareBoundary(Math.min(high - inset, Math.max(low + inset, roll)) / 100);
    const left = Math.max(0, diagonal - 1);
    const right = Math.min(1, diagonal);
    const finalX = left + (right - left) * (0.16 + Math.random() * 0.68);
    const finalY = diagonal - finalX;
    const dx = makeAxis(finalX, (short ? 3 : 6) + Math.floor(Math.random() * 3));
    const dy = makeAxis(finalY, (short ? 3 : 5) + Math.floor(Math.random() * 4));
    const point = fraction => [reflectSquare(0.5 + dx * fraction), reflectSquare(0.5 + dy * fraction)];
    const crossingTimes = delta => {
      const end = 0.5 + delta;
      const first = Math.floor(Math.min(end, 0.5)) + 1;
      return Array.from({ length: Math.max(0, Math.ceil(Math.max(end, 0.5)) - first) },
        (_, index) => (first + index - 0.5) / delta);
    };
    const hits = [...crossingTimes(dx), ...crossingTimes(dy)].sort((a, b) => a - b);
    return { point, hits, distance: Math.hypot(dx, dy) };
  }

  function spinSquare(chance, roll, duration) {
    const wrap = $('.ring-wrap', view);
    const marker = $('.up-square-mark', wrap);
    const impact = $('.up-square-impact', wrap);
    const path = squareTrajectory(chance, roll, prefs.fast);
    const boundary = squareBoundary(chance / 100);
    setSquareMark(marker, 0.5, 0.5);
    if (reduced) {
      return sleep(duration).then(() => setSquareMark(marker, ...path.point(1)));
    }

    return new Promise(resolve => {
      const start = performance.now();
      let nextHit = 0;
      let bounce;
      let lastSound = -Infinity;
      let previousTime = start;
      let previousPosition = 0;
      const frame = now => {
        if (!wrap.isConnected) {
          bounce?.cancel();
          resolve();
          return;
        }
        const progress = Math.max(0, Math.min(1, (now - start) / duration));
        const fraction = spinCurve(progress, 0);
        const [x, y] = path.point(fraction);
        setSquareMark(marker, x, y);
        const speed = path.distance * (fraction - previousPosition) / Math.max(1, now - previousTime);
        previousTime = now;
        previousPosition = fraction;
        wrap.classList.toggle('hot', speed < .0025 && x + y < boundary);
        wrap.classList.toggle('tense', speed < .0008 && progress > .4 && progress < 1);
        marker.style.setProperty('--square-trail', Math.min(1, speed * 310));
        while (path.hits[nextHit] <= fraction) {
          setSquareMark(impact, ...path.point(path.hits[nextHit++]));
          bounce?.cancel();
          bounce = impact.animate([{ opacity: 1, scale: .35 }, { opacity: 0, scale: 2.4 }], { duration: 270, easing: 'ease-out' });
          if (now - lastSound > 30) { sfx.tick(); lastSound = now; }
        }
        if (progress < 1) requestAnimationFrame(frame);
        else {
          setSquareMark(marker, ...path.point(1));
          wrap.classList.remove('hot', 'tense');
          marker.style.removeProperty('--square-trail');
          resolve();
        }
      };
      requestAnimationFrame(frame);
    });
  }

  function animateUpgrade(chance, roll, duration, turns, gold = false) {
    if (!prefs.squareUpgrade) return spinPointer(spinTo(ptrAngle(chance, roll), turns), duration, { pct: chance });
    setSquareChance(chance, gold);
    return spinSquare(chance, roll, duration);
  }

  // Стрелка крутится через Web Animations (на видеокарте — не дёргается, даже если телефон занят).
  // В кадре JS только читает угол: яркость хвоста, подсветка зоны, «сердцебиение» на финише.
  function spinPointer(toAngle, dur, zone) {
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
            if (gap >= 0.022) {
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
        if (tail) {
          const op = Math.round(Math.min(1, speed / 1.1) * 20) / 20;
          if (op !== tailOp) { tailOp = op; tail.style.opacity = op; }
        }
        // зона светится, когда стрелка медленно идёт по ней (на скорости не мигаем)
        if (zone) {
          const inZone = (((a - zs) % 360) + 360) % 360 < zsize;
          const h = speed < 0.45 && inZone;
          if (h !== hot) { hot = h; setCls('hot', h); }
        }
        // последние секунды: центр круга «бьётся», как сердце
        const t2 = speed < 0.12 && pr != null && pr > 0.4;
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
    const burst = $('#goldBurst');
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
    rc.className = 'ring-center ' + cls;
    $('#pct').textContent = big;
    $('#rlbl').textContent = small;
  }
  // Золото: в слоте цели — брейнрот, который уже твой на этом множителе (один, дороже цели)
  function slotOutMult(item, mult) {
    const slot = $('#slotOut');
    if (!slot || !item) return;
    slot.classList.add('full', 'gold');
    slot.innerHTML = `<div class="imgs one">${itemPicture(item, true)}<span class="mult-tag">×${mult}</span></div><div>${esc(item.name)}</div>${price(item.price)}`;
    slot.classList.remove('pop');
    void slot.offsetWidth;
    slot.classList.add('pop');
  }
  function goldFlash(kind = 'hit') {
    const wrap = $('.ring-wrap');
    if (!wrap) return;
    wrap.classList.remove('g-hit', 'g-up', 'g-lose');
    void wrap.offsetWidth;
    wrap.classList.add(kind === 'hit' ? 'g-hit' : kind === 'up' ? 'g-up' : 'g-lose');
    const burst = $('#goldBurst');
    if (burst && kind !== 'lose' && !reduced) {
      burst.innerHTML = Array.from({ length: kind === 'hit' ? 26 : 16 }, (_, i) => {
        const ang = (i / (kind === 'hit' ? 26 : 16)) * 360 + Math.random() * 10;
        const dist = 120 + Math.random() * 90;
        return `<i style="--a:${ang}deg;--d:${dist}px;--s:${0.6 + Math.random() * 0.8};animation-delay:${Math.random() * 120}ms"></i>`;
      }).join('');
    }
  }

  async function runUpgrade(event) {
    if (!up.target || up.spinning) return;
    const buttonSide = pressedButtonSide(event);
    const t = state.render;
    up.spinning = true;
    drawUpgrade();
    const wrap = $('.ring-wrap');
    const arc = $('#arc');
    const goldArc = $('#goldArc');
    wrap.classList.remove('gold-on', 'gold-mode', 'g-hit', 'g-up', 'g-lose', 'u-win', 'u-lose');
    lockNav(true);
    let r;
    try {
      r = await api('/api/upgrade', { method: 'POST', body: { ids: up.selected, targetId: up.target.id, key: newKey(), buttonSide } });
      if (r.target) {
        up.target = r.target;
        drawUpgrade({ lists: false });
      }
    } catch (e) {
      lockNav(false);
      up.spinning = false;
      drawUpgrade();
      return fail(e);
    }
    const fast = prefs.fast;
    const won = (r.inventoryIds || []).length ? r.inventoryIds : r.inventoryId ? [r.inventoryId] : [];
    try {
      // Золотая зона: появляется сразу при старте прокрута, в середине зелёной (внизу). Размер — настоящий шанс попасть в неё
      if (r.gold) {
        goldArc.setAttribute('stroke-dasharray', zoneDash(r.chance, (r.gold.from + r.gold.to) / 2, r.gold.to - r.gold.from));
        wrap.style.setProperty('--square-gold-from', `${squareBoundary(r.gold.from / 100) * 50}%`);
        wrap.style.setProperty('--square-gold-to', `${squareBoundary(r.gold.to / 100) * 50}%`);
        wrap.classList.add('gold-on');
        sfx.chime(0.7);
      }
      sfx.start();
      const dur = reduced ? 700 : fast ? 3200 : 10500;
      await animateUpgrade(r.chance, r.roll, dur, reduced ? 1 : fast ? 6 : 16);
      if (stale(t)) return;

      if (r.gold?.hit) {
        // ЗОЛОТО: брейнрот ×2, дальше удвоения сами, пока везёт
        const g = r.gold;
        let mult = 2;
        const prizeAt = (m) => g.prizes?.find((x) => x.mult === m)?.item || r.prize;
        goldFlash('hit');
        sfx.gold(0);
        haptic('success');
        setCenter('×2', 'ЗОЛОТО!', 'gold');
        slotOutMult(prizeAt(2), 2);
        await sleep(fast ? 1100 : 2300);
        for (const st of g.ladder) {
          if (stale(t)) return;
          // круг становится золотым: зона = шанс удвоения, тоже внизу
          wrap.classList.add('gold-mode');
          wrap.classList.remove('gold-on', 'g-hit', 'g-up', 'g-lose');
          arc.style.stroke = 'url(#goldGrad)';
          arc.setAttribute('stroke-dasharray', zoneDash(g.step));
          setCenter(`×${mult}`, `${fmt(g.step)}% на ×${mult * 2}`, 'gold');
          await sleep(fast ? 350 : 900);
          sfx.start();
          await animateUpgrade(g.step, st.roll, reduced ? 500 : fast ? 1700 : 4600, reduced ? 1 : fast ? 2 : 4, true);
          if (stale(t)) return;
          if (st.won) {
            mult *= 2;
            goldFlash('up');
            sfx.gold(Math.log2(mult) - 1);
            haptic('success');
            setCenter(`×${mult}`, mult >= g.max ? 'Максимум!' : 'Удвоение!', 'gold');
            slotOutMult(prizeAt(mult), mult);
          } else {
            goldFlash('lose');
            sfx.upLose();
            haptic('warning');
            setCenter(`×${mult}`, 'Остаётся', 'gold lost');
          }
          await sleep(fast ? 900 : 1700);
        }
        if (!g.ladder.length || g.ladder[g.ladder.length - 1].won) setCenter(`×${mult}`, 'Максимум!', 'gold won');
        toast(`Золото ×${mult}! ${r.prize?.name || r.target.name} уже в инвентаре`);
        if (r.prize?.rarity === 'og') ogFx.boom(wrap);
        await sleep(fast ? 900 : 1600);
      } else {
        setCenter(`${fmt(r.chance)}%`, r.won ? 'Победа' : 'Проигрыш', r.won ? 'won' : 'lost');
        upFlash(r.won);
        if (r.won && r.target?.rarity === 'og') ogFx.boom(wrap);
        else if (r.won) sfx.upWin();
        else sfx.upLose();
        haptic(r.won ? 'success' : 'error');
        if (r.won) toast(`Апгрейд удался! ${r.target.name} уже в инвентаре`);
        await sleep(fast ? 1100 : 2200);
      }
      lockNav(false);
      if (stale(t)) return;
      wrap.classList.remove('gold-on', 'gold-mode', 'g-hit', 'g-up', 'g-lose', 'u-win', 'u-lose');
      $('#slotOut')?.classList.remove('gold', 'pop');
      setCenter('', '');
      up.selected = won.slice(0, state.cfg.upgrade.maxItems);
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
        up.selected = won.slice(0, state.cfg.upgrade.maxItems);
      }
    }
  }

  // =====================================================================
  //                               МИСТЕРИ
  // =====================================================================
  // Кладёшь одного брейнрота → он превращается в случайного другого (от 1/N до N× стоимости).
  // Результат решает сервер; анимация — только показ. Победы/поражения не пишем: просто открываем, что выпало.
  const mys = { inv: [], sel: null, info: null, busy: false };

  // =====================================================================
  //                         КОЛОР ДАЙС
  // 4 кубика по 6 цветов: выбираешь цвет и ставку, выплата за число кубиков твоего цвета.
  // =====================================================================
  function previewItemReward(pool, total) {
    let best = null;
    for (const item of pool) {
      if (item.price <= total && (!best || item.price > best.price || item.price === best.price && item.id < best.id)) {
        best = item;
      }
    }
    return { item: best, coins: Math.round((total - (best?.price || 0)) * 100) / 100, total };
  }

  async function renderGriffinNest() {
    const render = state.render;
    view.innerHTML = '<div class="skeleton"></div>';
    try {
      const settings = await api('/api/tower');
      if (stale(render)) return;
      if (!settings.enabled && !settings.game) {
        view.innerHTML = '<div class="empty">Гнездо Грифона сейчас закрыто</div>';
        return;
      }
      let game = settings.game;
      let history = settings.history;
      let busy = false;
      let shaking;
      const root = h(`<div class="tw-wrap">
        <section class="tw-stage">
          <div class="tw-wing l" aria-hidden="true"></div><div class="tw-wing r" aria-hidden="true"></div>
          <header class="tw-head"><div class="tw-title"><b>Гнездо Грифона</b><span>Найди золотое яйцо — поднимайся выше</span></div><div class="tw-peak" data-peak></div></header>
          <div class="tw-tower"><div class="nest-floors" aria-label="Этажи гнезда"></div><img class="tw-masc" src="/img/sticker-luck.webp" alt=""></div>
          <div class="tw-res" role="status"></div>
        </section>
        <form class="tw-panel">
          <input type="hidden" name="diff">
          <div class="tw-seg">${settings.diffs.map(diff =>
            `<button type="button" data-diff="${esc(diff.id)}"><b>${esc(diff.name)}</b><small>${diff.eggs} из ${diff.nests}</small></button>`).join('')}</div>
          <label class="tw-bet"><span class="tw-bet-l">Ставка</span><span class="tw-bet-in"><input name="bet" type="number" inputmode="decimal" step="0.01" required></span></label>
          <div class="tw-chips">${['1/2', '×2', '+10', '+100', 'Макс'].map((label, i) => `<button type="button" data-chip="${i}">${label}</button>`).join('')}</div>
          <div class="nest-limits tw-lim muted"></div>
          <button type="submit" class="btn tw-go"></button>
          <div class="tw-info"></div>
          <div class="tw-hist-h">Твои башни</div><div class="nest-history tw-hist"></div>
        </form>
      </div>`);
      view.replaceChildren(root);
      const form = $('form', root);
      const difficulty = form.elements.diff;
      const bet = form.elements.bet;
      const button = $('button[type=submit]', form);
      const floors = $('.nest-floors', root);
      if (game && settings.diffs.some(diff => diff.id === game.diff)) difficulty.value = game.diff;
      else if (settings.diffs.some(diff => diff.id === 'medium')) difficulty.value = 'medium';
      bet.value = game?.bet ?? settings.min;

      const draw = () => {
        const active = game?.status === 'active';
        const diff = settings.diffs.find(option => option.id === difficulty.value) || settings.diffs[0];
        const board = game || diff;
        const current = game?.floor ?? 0;
        const show = game?.picks || [];
        floors.innerHTML = board.shape.map((count, floor) => {
          const open = active && floor === current;
          const chosen = show[floor];
          const lost = game?.status === 'lost' && floor === current;
          const cells = Array.from({ length: count }, (_, nest) => {
            const revealed = chosen === nest;
            const label = revealed ? lost ? 'Пусто' : 'Золотое яйцо' : `Гнездо ${nest + 1}`;
            return `<button type="button" class="tw-nest ${revealed ? 'tw-pk' : ''} ${shaking?.floor === floor && shaking.nest === nest ? 'shaking' : ''}"
              data-nest="${nest}" aria-label="${label}" ${open && !busy ? '' : 'disabled'}>
              <img class="tw-nimg" src="/img/tower/nest.webp" alt="">
              ${revealed ? `<img class="tw-egg ${lost ? 'bad' : 'gold'}" src="/img/tower/${lost ? 'egg-broken' : 'egg'}.webp" alt="">` : ''}
            </button>`;
          }).join('');
          const harder = board.eggsBy[floor] / count < diff.eggs / diff.nests;
          return `<div data-floor="${floor}" class="tw-row ${open ? 'cur' : lost ? 'lost' : floor < current ? 'done' : active ? 'lock' : game ? 'over' : 'idle'}${harder ? ' hardf' : ''}"><span class="tw-m"><small>${floor + 1}${harder ? ` · <em>${board.eggsBy[floor]} из ${count}</em>` : ''}</small>×${fmt(board.mults[floor])}</span>
            <div class="tw-nests n${count}">${cells}</div></div>`;
        }).reverse().join('');
        const stage = $('.tw-stage', root);
        stage.classList.toggle('playing', active);
        const mascot = $('.tw-masc', root);
        const row = floors.children[board.shape.length - 1 - Math.min(current, board.shape.length - 1)];
        if (row) mascot.style.transform = `translate3d(0,${row.offsetTop + (row.offsetHeight - mascot.offsetHeight) / 2}px,0)`;
        mascot.classList.toggle('gone', game?.status === 'lost');
        mascot.classList.toggle('top', game?.status === 'won' && current === board.shape.length);
        bet.disabled = active || busy;
        $$('[data-diff]', form).forEach(item => {
          item.disabled = active || busy;
          item.classList.toggle('on', item.dataset.diff === difficulty.value);
        });
        $$('[data-chip]', form).forEach(item => { item.disabled = active || busy; });
        const odds = board.shape.reduce((chance, count, index) => chance * board.eggsBy[index] / count, 1);
        $('[data-peak]', root).innerHTML = `<span>Вершина · 1 из ${fmt(Math.round(1 / odds))}</span><b>×${fmt(board.mults.at(-1))}</b>`;
        bet.min = settings.min;
        bet.max = diff.maxBet;
        $('.nest-limits', root).textContent = `${fmt(settings.min)}–${fmt(diff.maxBet)} BG · максимум ${fmt(settings.maxWin)} BG за раунд`;
        button.disabled = busy || (active ? current === 0 : !settings.enabled);
        button.innerHTML = active ? current ? `Забрать ${price(game.cashout)}` : 'Выбери гнездо на 1-м этаже' : game ? 'Играть ещё' : 'Начать';
        button.classList.toggle('cash', active && current > 0);
        button.classList.toggle('wait', active && current === 0);
        const displayReward = multiplier => price(Math.min(settings.maxWin, Math.floor(Number(bet.value) * multiplier * 100) / 100));
        $('.tw-info', root).innerHTML = active
          ? `<div><span>Ставка</span><b>${price(game.bet)}</b></div><div><span>Этаж</span><b>${current} / ${board.shape.length}</b></div><div><span>Следующий ×${fmt(board.mults[current])}</span><b>${displayReward(board.mults[current])}</b></div>`
          : `<div><span>1-й этаж ×${fmt(diff.mults[0])}</span><b>${displayReward(diff.mults[0])}</b></div><div><span>Вершина ×${fmt(diff.mults.at(-1))}</span><b>${displayReward(diff.mults.at(-1))}</b></div><div><span>Шанс пройти этаж</span><b>${Math.round(diff.eggs / diff.nests * 100)}%</b></div>`;
        const result = $('.tw-res', root);
        const lost = game?.status === 'lost';
        const paid = game?.status === 'won' || game?.status === 'cashed';
        result.className = `tw-res${lost ? ' lose show' : paid ? ' win show' : ''}`;
        result.innerHTML = lost
          ? `<b>Пустое гнездо</b><span>Ставка ${fmt(game.bet)} BG сгорела на ${current + 1}-м этаже</span>`
          : paid ? `<b>${current === board.shape.length ? 'Вершина!' : 'Забрал'} +${fmt(game.payout)} BG</b><span>×${fmt(board.mults[current - 1])} · ${current}-й этаж</span>` : '';
        $('.nest-history', root).innerHTML = history.length ? `<h3>Последние раунды</h3><ul>${history.slice(0, 5).map(result =>
          `<li><span>${result.floor} / ${result.shape.length}</span><b>${result.payout ? '+' + fmt(result.payout) : '−' + fmt(result.bet)} BG</b></li>`).join('')}</ul>` : '';
      };

      const play = async (action, values) => {
        if (busy) return;
        if (prefs.sound) {
          sfx.unlock();
          if (action === 'pick') sfx.clack();
        }
        busy = true;
        shaking = action === 'pick' ? values : undefined;
        draw();
        try {
          const motion = !matchMedia('(prefers-reduced-motion: reduce)').matches;
          const delay = shaking && motion ? sleep(420) : null;
          const [response] = await Promise.all([
            api('/api/tower/' + action, { method: 'POST', body: { ...values, key: newKey() } }),
            delay,
          ]);
          if (stale(render)) return;
          if (shaking) {
            const row = $(`[data-floor="${shaking.floor}"]`, floors);
            const cell = $(`[data-nest="${shaking.nest}"]`, row);
            const lost = response.game.status === 'lost';
            cell.classList.remove('shaking');
            cell.classList.add('tw-pk');
            cell.insertAdjacentHTML('beforeend', `<img class="tw-egg ${lost ? 'bad' : 'gold'} pop" src="/img/tower/${lost ? 'egg-broken' : 'egg'}.webp" alt="">`);
            row.classList.add(lost ? 'boom' : 'ok');
            if (prefs.sound) {
              if (lost) sfx.upLose();
              else sfx.chime(Math.min(1, (shaking.floor + 1) / settings.floors));
            }
            haptic(lost ? 'error' : 'success');
            if (motion) await sleep(lost ? 650 : 380);
          }
          setBalance(response.balance);
          if (stale(render)) return;
          game = response.game;
          if (prefs.sound) {
            if (action === 'start') sfx.clack();
            if (game.status === 'won' || game.status === 'cashed') sfx.upWin();
          }
          if (game.status !== 'active') {
            history = [game, ...history.filter(result => result.id !== game.id)];
            const id = game.id;
            setTimeout(() => {
              if (stale(render) || busy || game?.id !== id) return;
              game = null;
              const tower = $('.tw-tower', root);
              tower.classList.add('fresh');
              draw();
              setTimeout(() => tower.classList.remove('fresh'), 400);
            }, 2200);
          }
        } catch (error) {
          if (!stale(render)) {
            fail(error);
            if (error.code === 'floor_changed' || error.code === 'round_active') return renderGriffinNest();
          }
        } finally {
          shaking = undefined;
          busy = false;
          if (!stale(render) && root.isConnected) draw();
        }
      };
      form.onclick = event => {
        const option = event.target.closest('[data-diff]');
        const chip = event.target.closest('[data-chip]');
        if (option) { difficulty.value = option.dataset.diff; game = null; draw(); }
        if (chip) {
          const amount = Number(bet.value);
          const max = Math.min(Number(bet.max), state.me.balance);
          bet.value = Math.max(settings.min, Math.min(max, Math.floor([amount / 2, amount * 2, amount + 10, amount + 100, max][Number(chip.dataset.chip)] * 100) / 100));
          draw();
        }
      };
      bet.oninput = draw;
      form.onsubmit = event => {
        event.preventDefault();
        if (game?.status === 'active') play('cashout', { gameId: game.id });
        else play('start', { bet: Number(bet.value), diff: difficulty.value });
      };
      floors.onclick = event => {
        const cell = event.target.closest('[data-nest]');
        if (cell && game?.status === 'active') {
          play('pick', { gameId: game.id, floor: game.floor, nest: Number(cell.dataset.nest) });
        }
      };
      draw();
    } catch (error) {
      if (!stale(render)) {
        const message = document.createElement('div');
        message.className = 'empty';
        message.textContent = error.message;
        view.replaceChildren(message);
      }
    }
  }

  async function renderCrash() {
    if (!prefs.customContent) {
      view.innerHTML = '<div class="empty">Включи кастомный контент в настройках, чтобы открыть Краш.</div>';
      return;
    }
    const render = state.render;
    view.innerHTML = '<div class="skeleton"></div>';
    let round, inventory, shop;
    try {
      [round, inventory, shop] = await Promise.all([
        api('/api/crash/current'), api('/api/inventory'), api('/api/shop'),
      ]);
    } catch (error) {
      if (!stale(render)) view.innerHTML = `<div class="empty">${esc(error.message)}</div>`;
      return;
    }
    if (stale(render)) return;

    const root = h(`<section class="crash-wrap">
      <header class="section-head"><h1>Краш</h1><div class="crash-history" aria-label="Последние раунды"></div></header>
      <div class="crash-stage" data-mode="idle">
        <canvas aria-hidden="true"></canvas><div class="crash-flash" aria-hidden="true"></div>
        <div class="crash-readout"><span class="crash-status" role="status"></span><strong>1,00×</strong></div>
        <span class="crash-clock" aria-hidden="true">0,0 с</span>
      </div>
      <div class="crash-controls">
        <div class="crash-stake"><span>Ставка</span><div></div></div>
        <div class="crash-value"><span>Выплата</span>
          <div class="crash-payout"><div class="crash-prize" hidden></div><div class="crash-coins">—</div></div>
        </div>
        <button class="btn crash-play" type="button">Начать</button>
      </div>
      <section class="crash-inventory"><div class="section-head"><h2>Мои брейнроты</h2></div><div class="crash-items"></div></section>
    </section>`);
    view.replaceChildren(root);
    const stage = $('.crash-stage', root);
    const canvas = $('canvas', stage);
    const status = $('.crash-status', root);
    const multiplier = $('strong', stage);
    const clock = $('.crash-clock', stage);
    const button = $('.crash-play', root);
    const inventoryBox = $('.crash-items', root);
    const stakeBox = $('.crash-stake div', root);
    const prizeBox = $('.crash-prize', root);
    const coinsBox = $('.crash-coins', root);
    const rate = round.rate;
    const points = new Intl.NumberFormat('ru-RU', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    let game = round.game;
    let recent = round.recent;
    let selected = null;
    let busy = false;
    let revealingOg = false;
    let polling = false;
    let sampleAt = performance.now();
    let lastPaint = -Infinity;
    let lastMode = '';
    let graphKey = '';
    let quoteKey;
    let displayedPrize;
    let displayedCoins;
    const active = () => game?.status === 'active';
    const bet = () => inventory.find(row => row.id === selected)?.item;
    const currentStake = () => active() || !selected ? game?.stake : bet();
    const showRound = () => active() || !selected && Boolean(game);

    function drawInventory() {
      const rows = inventory.filter(item => item.status === 'owned' && !item.test && !item.item.coins);
      inventoryBox.innerHTML = rows.length ? `<div class="items">${rows.map(row => `
        <button class="item rar-${esc(row.item.rarity)}" data-crash-item="${row.id}" type="button">
          ${ogTag(row.item)}${itemPicture(row.item)}<div class="n">${esc(nm(row.item))}</div>${price(row.item.price)}
        </button>`).join('')}</div>` : '<div class="empty">Пока нечего поставить. <a href="#/">К кейсам</a></div>';
      markInventory();
    }

    function markInventory() {
      $$('[data-crash-item]', inventoryBox).forEach(card => {
        card.disabled = busy || revealingOg || active();
        const chosen = Number(card.dataset.crashItem) === selected;
        card.classList.toggle('sel', chosen);
        card.setAttribute('aria-pressed', String(chosen));
      });
    }

    function drawSummary() {
      const stake = currentStake();
      stakeBox.innerHTML = stake ? `${itemPicture(stake)}<b>${nmi(stake)}</b>` : '<b>Выбери предмет</b>';
      $('.crash-history', root).innerHTML = recent.slice(0, 8).map(row =>
        `<span class="crash-chip ${row.status === 'cashed' ? 'cashed' : 'lost'}" title="${row.status === 'cashed' ? 'Выход' : 'Краш'}">${points.format(row.multiplier)}×</span>`).join('');
      markInventory();
    }

    function drawPayout(multiplier) {
      const mode = showRound() ? game.status : 'idle';
      const stake = currentStake();
      const total = stake ? Math.round(stake.price * multiplier * 100) / 100 : null;
      const key = `${mode}:${game?.id || ''}:${total}`;
      if (key === quoteKey) return;
      quoteKey = key;

      const payout = mode === 'cashed' ? game.payout : mode === 'lost' ? { coins: 0 }
        : total != null ? previewItemReward(shop.items, total) : null;
      const item = payout?.item;
      const prize = item?.id ?? null;
      if (prize !== displayedPrize) {
        displayedPrize = prize;
        prizeBox.hidden = !item;
        prizeBox.innerHTML = item ? `${itemPicture(item)}<b>${nmi(item)}</b>` : '';
      }

      const coins = payout ? item ? (payout.coins > 0 ? `+ ${fmt(payout.coins)} BG доплатой` : '') : price(payout.coins) : '—';
      if (coins !== displayedCoins) {
        displayedCoins = coins;
        coinsBox.hidden = !coins;
        coinsBox.innerHTML = coins;
      }
    }

    async function finishRound(next) {
      const ended = active() && next.status !== 'active';
      const won = next.status === 'cashed';
      game = next;
      sampleAt = performance.now();
      if (won || game.status === 'lost') recent = [game, ...recent.filter(row => row.id !== game.id)].slice(0, 8);
      if (ended) {
        const ogPayout = won && next.payout?.item?.rarity === 'og';
        if (ogPayout) {
          revealingOg = true;
          lockNav(true);
          markInventory();
          try {
            await ogFx.boom(stage);
          } finally {
            revealingOg = false;
            lockNav(false);
          }
          if (stale(render)) return;
        } else {
          haptic(won ? 'success' : 'error');
          if (won) sfx.upWin();
          else sfx.upLose();
          stage.classList.remove('crash-impact');
          void stage.offsetWidth;
          stage.classList.add('crash-impact');
        }
      }
      drawSummary();
    }

    async function move() {
      if (button.disabled) return;
      const collecting = active();
      const id = collecting ? game.id : selected;
      busy = true;
      button.disabled = true;
      markInventory();
      try {
        const response = await api(collecting ? '/api/crash/cashout' : '/api/crash/start',
          { method: 'POST', body: collecting ? { gameId: id, key: newKey() } : { ids: [id], key: newKey() } });
        if (response.balance != null) setBalance(response.balance);
        if (stale(render)) return;
        if (!collecting) {
          inventory = inventory.filter(row => row.id !== id);
          selected = null;
        }
        await finishRound(response.game);
        if (stale(render)) return;
        drawInventory();
        if (response.game.payout?.inventoryId) {
          inventory = await api('/api/inventory');
          if (!stale(render)) drawInventory();
        }
      } catch (error) {
        if (!stale(render)) fail(error);
      } finally {
        busy = false;
        if (!stale(render)) markInventory();
      }
    }

    inventoryBox.onclick = event => {
      const card = event.target.closest('[data-crash-item]');
      if (!card || busy || revealingOg || active()) return;
      const id = Number(card.dataset.crashItem);
      selected = id === selected ? null : id;
      tick();
      drawSummary();
    };
    button.onclick = move;

    const poll = setInterval(async () => {
      if (!active() || busy || polling || document.hidden) return;
      polling = true;
      const id = game.id;
      try {
        const { game: fresh } = await api('/api/crash/current');
        if (!stale(render) && !busy && active() && game.id === id && fresh?.id === id) {
          if (fresh.status !== 'active') await finishRound(fresh);
          else {
            const now = performance.now();
            game.elapsed = Math.max(fresh.elapsed, game.elapsed + (now - sampleAt) / 1000);
            sampleAt = now;
          }
        }
      } catch {} finally { polling = false; }
    }, 600);
    state.timers.push(poll);

    function frame(now) {
      if (stale(render) || !root.isConnected) return;
      requestAnimationFrame(frame);
      if (now - lastPaint < (reduced ? 120 : 30)) return;
      lastPaint = now;
      const show = showRound();
      const elapsed = show ? game.elapsed + (active() ? (now - sampleAt) / 1000 : 0) : 0;
      const value = active() ? Math.min(50, Math.floor(100 * Math.exp(rate * Math.max(0, elapsed))) / 100) : show ? game.multiplier : 1;
      const mode = active() ? elapsed < 0 ? 'countdown' : 'running' : show ? game.status : 'idle';
      if (lastMode !== mode) {
        lastMode = mode;
        stage.dataset.mode = mode;
        status.textContent = { idle: 'Забери выплату до обвала', countdown: 'Стартуем…', running: 'Множитель растёт',
          lost: 'Краш', cashed: 'Выплата забрана' }[mode];
      }
      multiplier.textContent = points.format(value) + '×';
      clock.textContent = Math.max(0, elapsed).toFixed(1).replace('.', ',') + ' с';
      if (!revealingOg) drawPayout(value);
      const action = active() ? 'Забрать' : 'Начать';
      if (button.textContent !== action) button.textContent = action;
      button.disabled = busy || revealingOg || (active() ? value <= 1 : !bet());
      const color = getComputedStyle(status).color;
      const nextGraph = `${color}:${elapsed}:${canvas.clientWidth}:${canvas.clientHeight}`;
      if (nextGraph !== graphKey) {
        graphKey = nextGraph;
        drawCrashGraph(canvas, Math.max(0, elapsed), value, rate, color);
      }
    }
    drawInventory();
    drawSummary();
    requestAnimationFrame(frame);
  }

  function drawCrashGraph(canvas, elapsed, value, rate, color) {
    const { clientWidth: w, clientHeight: h } = canvas;
    if (!w || !h) return;
    const dpr = Math.min(2, devicePixelRatio || 1);
    if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
    }
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);
    const left = 20, bottom = h - 25;
    const width = w - 40, height = h * .60;
    const xMax = Math.max(5, elapsed * 1.14);
    const yMax = Math.max(1, (value - 1) * 1.28);
    const x = t => left + t / xMax * width;
    const y = m => bottom - (m - 1) / yMax * height;
    const end = Math.min(elapsed, Math.log(50) / rate);
    const endX = x(end), endY = y(value);
    const line = new Path2D();
    line.moveTo(left, bottom);
    for (let i = 1; i < 65; i++) {
      const t = end * i / 65;
      line.lineTo(x(t), y(Math.min(value, Math.exp(rate * t))));
    }
    line.lineTo(endX, endY);
    const area = new Path2D(line);
    area.lineTo(endX, bottom);
    area.closePath();
    const fade = ctx.createLinearGradient(0, endY, 0, bottom + 1);
    fade.addColorStop(0, color);
    fade.addColorStop(1, 'transparent');
    ctx.fillStyle = fade;
    ctx.globalAlpha = .33;
    ctx.fill(area);
    ctx.globalAlpha = 1;
    ctx.lineWidth = 2.5;
    ctx.lineJoin = 'round';
    ctx.strokeStyle = color;
    ctx.shadowBlur = 13;
    ctx.shadowColor = color;
    ctx.stroke(line);
    ctx.beginPath();
    ctx.arc(endX, endY, 4.5, 0, Math.PI * 2);
    ctx.fillStyle = color;
    ctx.fill();
  }

  const minesUI = { game: null, inv: [], pool: [], selected: null, busy: false, tab: 'mine', shopQuery: '' };
  const mineGlyph = (bomb) => bomb
    ? '<svg viewBox="0 0 32 32" aria-hidden="true"><circle cx="14" cy="19" r="9" fill="currentColor"/><path d="m20 12 4-4m-2-3 4 4m-1-8 1 3m3 2 3-1" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><path d="m9 17 2-3" stroke="#fff" stroke-width="2" stroke-linecap="round"/></svg>'
    : '<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M8 5h16l6 9-14 15L2 14z" fill="currentColor"/><path d="M2 14h28M8 5l8 24L24 5" fill="none" stroke="#103d2c" stroke-width="1.5"/></svg>';

  const minesFx = (() => {
    let canvas=null, frame=0, timer=0, board=null;
    function clear(){
      cancelAnimationFrame(frame);frame=0;clearTimeout(timer);timer=0;
      canvas?.remove();canvas=null;
      board?.classList.remove('mines-loss-burst','mines-win-burst');board=null;
    }
    function play(kind,anchor){
      clear();
      board=$('#minesBoard');
      board?.classList.add(kind==='loss'?'mines-loss-burst':'mines-win-burst');
      if(reduced){timer=setTimeout(clear,650);return;}
      canvas=document.createElement('canvas');canvas.className='mines-fx';canvas.setAttribute('aria-hidden','true');
      const W=innerWidth,H=innerHeight,dpr=Math.min(devicePixelRatio||1,1.5);
      canvas.width=Math.round(W*dpr);canvas.height=Math.round(H*dpr);
      document.body.append(canvas);
      const ctx=canvas.getContext('2d');
      if(!ctx){clear();return;}
      ctx.setTransform(dpr,0,0,dpr,0,0);
      const rect=anchor?.getBoundingClientRect();
      const cx=rect?rect.left+rect.width/2:W/2;
      const cy=Math.max(36,Math.min(H-36,rect?rect.top+rect.height/2:H*.4));
      const loss=kind==='loss',duration=loss?1250:2400;
      const colors=loss?['#ffc66f','#ff824b','#f24d43','#a9a4a0']:['#8ef5c0','#34e08a','#e9b43a','#f6e8b9','#e6efe9'];
      const count=W<700?55:110;
      const particles=Array.from({length:count},(_,i)=>{
        const angle=loss?Math.random()*Math.PI*2:(i%2?-Math.PI*.72:-Math.PI*.28)+(Math.random()-.5)*.7;
        const speed=loss?150+Math.random()*420:380+Math.random()*390;
        return {x:loss?cx:(i%2?W*.82:W*.18),y:loss?cy:Math.min(H*.72,cy),vx:Math.cos(angle)*speed,
          vy:Math.sin(angle)*speed,size:loss?3+Math.random()*6:4+Math.random()*7,
          rotation:Math.random()*Math.PI,spin:(Math.random()-.5)*12,color:colors[i%colors.length]};
      });
      const started=performance.now();let previous=started;
      function step(now){
        if(!canvas?.isConnected){clear();return;}
        const age=now-started,dt=Math.min(.04,(now-previous)/1000);previous=now;
        ctx.clearRect(0,0,W,H);
        if(loss){
          const p=Math.min(1,age/450);
          ctx.globalAlpha=(1-p)*.28;ctx.fillStyle='#ff663d';ctx.fillRect(0,0,W,H);
          ctx.globalAlpha=(1-p)*.8;ctx.strokeStyle='#ffc679';ctx.lineWidth=3*(1-p)+1;
          ctx.beginPath();ctx.arc(cx,cy,12+p*180,0,Math.PI*2);ctx.stroke();
          ctx.globalAlpha=(1-p)*.35;ctx.fillStyle='#ffba71';ctx.beginPath();ctx.arc(cx,cy,8+p*70,0,Math.PI*2);ctx.fill();
        }
        for(const particle of particles){
          particle.vx*=Math.pow(.985,dt*60);particle.vy+=(loss?650:500)*dt;
          particle.x+=particle.vx*dt;particle.y+=particle.vy*dt;particle.rotation+=particle.spin*dt;
          ctx.globalAlpha=Math.min(1,Math.max(0,(duration-age)/(loss?550:750)));
          ctx.save();ctx.translate(particle.x,particle.y);ctx.rotate(particle.rotation);ctx.fillStyle=particle.color;
          ctx.fillRect(-particle.size/2,-particle.size/2,particle.size,loss?particle.size:Math.max(2,particle.size*.42));ctx.restore();
        }
        ctx.globalAlpha=1;
        if(age<duration)frame=requestAnimationFrame(step);else clear();
      }
      frame=requestAnimationFrame(step);
    }
    return {clear,loss:anchor=>play('loss',anchor),win:anchor=>play('win',anchor)};
  })();

  async function renderMines() {
    const t=state.render;
    view.innerHTML='<div class="skeleton"></div>';
    try {
      const [current,inv,shop]=await Promise.all([api('/api/mines/current'),api('/api/inventory'),api('/api/shop')]);
      if (stale(t)) return;
      minesUI.game=current.game;
      minesUI.inv=inv.filter(i=>i.status==='owned'&&!i.test);
      minesUI.pool=shop.items;
      minesUI.busy=false;
      minesUI.selected=null;
      minesUI.tab='mine';minesUI.shopQuery='';
      if (current.game) prefs.minesCount=current.game.mines;
      view.innerHTML=`<section class="mines-wrap"><div class="section-head"><h1>Мины</h1><span class="muted" id="minesStatus">Выбери ставку</span></div>
        <div class="mines-board" id="minesBoard" role="group" aria-label="Поле мин 5 на 5">${Array.from({length:25},(_,i)=>`<button class="mine-tile" data-tile="${i}" aria-label="Клетка ${i+1}"><span class="mine-flip"><span class="mine-front"><i></i></span><span class="mine-back"></span></span></button>`).join('')}</div>
        <div class="mines-stats"><div class="mines-stat"><label for="minesCount">Количество мин</label><input id="minesCount" type="number" min="1" max="24" step="1" inputmode="numeric" value="${prefs.minesCount}"></div><div class="mines-stat"><span>Множитель</span><b id="minesMult">×1</b></div><div class="mines-stat mines-return"><span>Получишь</span><div id="minesReward"></div></div></div>
        <button class="btn" id="minesGo">Начать</button>
        <div class="mines-stake" id="minesStake"></div>
        <div class="mines-bet-panels" id="minesBetPanels" data-tab="mine">
          <div class="seg mines-bet-tabs" role="group" aria-label="Предметы для ставки"><button data-mines-tab="mine" class="on">Мои брейнроты</button><button data-mines-tab="shop">Магазин</button></div>
          <div class="up-col mines-mine-panel"><div class="section-head col-head"><h2>Мои брейнроты</h2><span class="muted" id="minesMineN"></span></div><div id="minesInv"></div></div>
          <div class="up-col mines-shop-panel"><div class="section-head col-head"><h2>Брейнроты</h2><span class="muted">купить за баланс</span></div><div class="seg up-rseg"><button class="on" disabled>🛒 Магазин</button></div>
            <input class="up-search" id="minesShopSearch" placeholder="Поиск брейнрота" autocomplete="off"><div id="minesShop"></div></div>
        </div></section>`;
      $$('[data-mines-tab]').forEach(button=>button.onclick=()=>{
        minesUI.tab=button.dataset.minesTab;drawMinesPanels();tick();
      });
      $('#minesShopSearch').oninput=()=>{minesUI.shopQuery=$('#minesShopSearch').value;drawMinesShop();};
      $$('#minesBoard [data-tile]').forEach(button=>button.onclick=()=>{
        if (!minesUI.game || minesUI.game.status!=='active' || minesUI.busy) return;
        minesMove('/api/mines/reveal',{gameId:minesUI.game.id,tile:Number(button.dataset.tile)});
      });
      $('#minesCount').oninput=()=>{
        const n=Number($('#minesCount').value);
        if(Number.isInteger(n)&&n>=1&&n<=24){prefs.minesCount=n;savePrefs();}
        drawMinesSummary();
      };
      $('#minesGo').onclick=()=>{
        if(minesUI.busy)return;
        const game=minesUI.game;
        if(game?.status==='active')return minesMove('/api/mines/cashout',{gameId:game.id});
        const item=minesUI.inv.find(i=>i.id===minesUI.selected);
        const n=Number($('#minesCount').value);
        if(!item||!Number.isInteger(n)||n<1||n>24)return;
        minesMove('/api/mines/start',{ids:[item.id],mines:n});
      };
      drawMinesInventory();drawMinesShop();drawMinesPanels();drawMinesBoard();drawMinesSummary();
    } catch(e){if(!stale(t)){view.innerHTML='<div class="empty">Не удалось открыть мины</div>';fail(e);}}
  }

  function drawMinesInventory(){
    const box=$('#minesInv');if(!box)return;
    $('#minesMineN').textContent=minesUI.inv.length?`${minesUI.inv.length} шт.`:'';
    const disabled=minesUI.game?.status==='active'||minesUI.busy;
    const signature=minesUI.inv.map(i=>i.id).join(',');
    if(box.dataset.sig!==signature||!box.firstChild){
      box.dataset.sig=signature;
      box.innerHTML=minesUI.inv.length?`<div class="items">${minesUI.inv.map(i=>`<button class="item rar-${esc(i.item.rarity)}" data-mine-item="${i.id}">${ogTag(i.item)}${boughtTag(i)}${itemPicture(i.item)}<div class="n">${esc(nm(i.item))}</div>${price(i.item.price)}</button>`).join('')}</div>`:'<div class="empty">Пока нечего поставить. Открой кейс или купи брейнрота справа<a class="btn" href="#/">К кейсам</a></div>';
      box.onclick=event=>{
        const button=event.target.closest('[data-mine-item]');if(!button)return;
        if(minesUI.busy||minesUI.game?.status==='active')return;
        const id=Number(button.dataset.mineItem);minesUI.selected=minesUI.selected===id?null:id;
        tick();drawMinesInventory();drawMinesSummary();
      };
    }
    $$('[data-mine-item]',box).forEach(button=>{
      button.disabled=disabled;
      button.classList.toggle('sel',minesUI.selected===Number(button.dataset.mineItem));
    });
  }

  function drawMinesPanels(){
    const panels=$('#minesBetPanels');if(!panels)return;
    panels.dataset.tab=minesUI.tab;
    $$('[data-mines-tab]',panels).forEach(button=>button.classList.toggle('on',button.dataset.minesTab===minesUI.tab));
  }

  function drawMinesShop(){
    const box=$('#minesShop');if(!box)return;
    const query=minesUI.shopQuery.trim().toLowerCase();
    const list=minesUI.pool.filter(i=>i.name.toLowerCase().includes(query)).sort((a,b)=>a.price-b.price||a.id-b.id);
    const signature=query+'|'+list.map(i=>`${i.id}:${i.price}`).join(',');
    if(box.dataset.sig!==signature||!box.firstChild){
      box.dataset.sig=signature;
      box.innerHTML=`<div class="shop-warn">⚠️ <b>Брейнротов из магазина нельзя вывести.</b> Купленного можно поставить в апгрейд, сыграть в мистери или продать за ту же цену. А то, что выиграешь в апгрейде, выводится как обычно.</div><div class="items">${list.map(it=>`<button class="item rar-${esc(it.rarity)}" data-mine-buy="${it.id}">${ogTag(it)}${itemPicture(it)}<div class="n">${esc(nm(it))}</div>${price(it.price)}<small class="buy-lbl">Купить</small></button>`).join('')||'<div class="empty">Ничего не нашлось</div>'}</div>`;
    }
    $$('[data-mine-buy]',box).forEach(button=>button.disabled=minesUI.busy||minesUI.game?.status==='active');
    box.onclick=event=>{
      const button=event.target.closest('[data-mine-buy]');if(!button)return;
      buyMinesShop(minesUI.pool.find(i=>i.id===Number(button.dataset.mineBuy)));
    };
  }

  async function buyMinesShop(it){
    if(!it||minesUI.busy||minesUI.game?.status==='active')return;
    if(state.me.balance<it.price){toast('Недостаточно BG на балансе','err');return openDeposit();}
    const ok=await confirmBox(`Купить «${nmt(it)}» за ${fmt(it.price)} BG?\n\nКупленного брейнрота вывести нельзя — его можно поставить в мины, апгрейд, сыграть в мистери или продать за ту же цену.`,{ok:'Купить'});
    if(!ok||minesUI.busy||minesUI.game?.status==='active')return;
    const t=state.render;minesUI.busy=true;drawMinesBoard();drawMinesSummary();drawMinesInventory();drawMinesShop();
    try{
      const r=await api('/api/shop/buy',{method:'POST',body:{itemId:it.id,key:newKey()}});
      setBalance(r.balance);haptic('success');
      minesUI.inv=(await api('/api/inventory')).filter(i=>i.status==='owned'&&!i.test);
      minesUI.selected=r.inventoryId;minesUI.tab='mine';
      toast(`${r.item?.name||it.name} в инвентаре — выбран для ставки`);
    }catch(e){fail(e);}
    finally{minesUI.busy=false;if(!stale(t)){drawMinesBoard();drawMinesSummary();drawMinesInventory();drawMinesShop();drawMinesPanels();}}
  }

  /* Inventory and shop use the same item cards and purchase API as the upgrader. */

  function drawMinesBoard(){
    const game=minesUI.game;const active=game?.status==='active';
    $$('#minesBoard [data-tile]').forEach(button=>{
      const tile=Number(button.dataset.tile);
      const opened=game?.revealed.includes(tile);
      const bomb=game?.bombs.includes(tile);
      const flip=!!game&&(opened||game.status!=='active');
      $('.mine-back',button).innerHTML=mineGlyph(bomb);
      button.classList.toggle('bomb',!!bomb);
      button.classList.toggle('mine-dim',flip&&!opened&&tile!==game?.payout?.bomb);
      button.disabled=!active||opened||minesUI.busy;
      button.setAttribute('aria-label',flip?(bomb?'Мина':'Алмаз'):`Клетка ${tile+1}`);
      requestAnimationFrame(()=>button.classList.toggle('flipped',flip));
    });
  }

  function drawMinesSummary(){
    if(!$('#minesGo'))return;
    const game=minesUI.game;const active=game?.status==='active';
    const item=active?game.stake:minesUI.inv.find(i=>i.id===minesUI.selected)?.item;
    let reward=game&&!minesUI.selected?game.reward:null;
    if (!reward && item) reward = previewItemReward(minesUI.pool, item.price);
    $('#minesCount').disabled=active||minesUI.busy;
    $('#minesMult').textContent='×'+fmt(game&&!minesUI.selected?game.multiplier:1);
    $('#minesReward').innerHTML=reward?`${reward.item?`<div class="mines-prize">${itemPicture(reward.item)}<span>${esc(reward.item.name)}</span></div>`:''}<b>${price(reward.total)}</b>${reward.item && reward.coins>0?`<small>+ ${fmt(reward.coins)} BG доплатой</small>`:''}`:'<span class="muted">Выбери ставку</span>';
    $('#minesStake').innerHTML=item?`Ставка: <b>${esc(item.name)}</b> · ${price(item.price)}`:'';
    $('#minesStatus').textContent=active?`Открыто ${game.revealed.length} из ${25-game.mines}`:game?.status==='lost'?'Мина — ставка проиграна':game?.status==='cashed'?(game.payout?.item?'Награда в инвентаре':'BG зачислены на баланс'):'Выбери ставку';
    const go=$('#minesGo');go.textContent=minesUI.busy?'Подожди':active?'Забрать '+fmt(game.reward.total)+' BG':game?'Начать новую игру':'Начать';
    const n=Number($('#minesCount').value);
    go.disabled=minesUI.busy||(!active&&(!item||!Number.isInteger(n)||n<1||n>24));
  }

  async function minesMove(path,body){
    if(minesUI.busy)return;
    const t=state.render;minesFx.clear();minesUI.busy=true;drawMinesBoard();drawMinesSummary();drawMinesInventory();drawMinesShop();
    try{
      const r=await api(path,{method:'POST',body:{...body,key:newKey()}});
      minesUI.game=r.game;minesUI.selected=null;
      if(r.balance!==undefined)setBalance(r.balance);
      if(!stale(t)){drawMinesBoard();drawMinesSummary();}
      if(!stale(t)&&r.game.status==='lost'){
        await sleep(reduced?0:240);
        if(!stale(t)){haptic('error');sfx.upLose();minesFx.loss($(`#minesBoard [data-tile="${r.game.payout.bomb}"]`));}
      }else if(!stale(t)&&r.game.status==='cashed'){
        haptic('success');
        const anchor=$('#minesBoard');
        if(r.game.payout.item?.rarity==='og'){
          lockNav(true);
          try{ogFx.build(reduced ? 0 : (prefs.fast ? 0.65 : 1.2),anchor);await sleep(reduced?0:prefs.fast?650:1200);await ogFx.boom(anchor);}
          finally{lockNav(false);}
        }else{sfx.upWin();}
        if(!stale(t)){minesFx.win(anchor);toast('Получено '+fmt(r.game.payout.total)+' BG'+(r.game.payout.item ? (r.game.payout.coins ? ' предметом и доплатой' : ' предметом') : ' на баланс'));}
      }else if(!stale(t))tick();
      minesUI.inv=(await api('/api/inventory')).filter(i=>i.status==='owned'&&!i.test);
    }catch(e){fail(e);try{minesUI.game=(await api('/api/mines/current')).game;}catch{}}
    finally{minesUI.busy=false;if(!stale(t)){drawMinesBoard();drawMinesSummary();drawMinesInventory();drawMinesShop();}}
  }

  const dice = { color: 0, sel: [], inv: [], busy: false };
  const RAINBOW = 6;
  const diceFace = (c, cls = '') => `<div class="cd-die ${cls}" style="--c:${esc(c.hex)}"><i></i></div>`;
  // цвет грани: 0–5 — цвета, 6 — разноцветная
  const faceOf = (d) => (d === RAINBOW ? { hex: '#ffffff', rainbow: true } : state.cfg.dice.colors[d]);
  const setFace = (el, d) => { const f = faceOf(d); el.style.setProperty('--c', f.hex); el.classList.toggle('rainbow', !!f.rainbow); };
  const multText = (m) => (m === 2 ? 'твой брейнрот + ещё такой же' : `твой брейнрот + ещё ${m - 1} таких же`);

  // =====================================================================
  //                 ХЭЛЛОУИН (включается настройкой в админке)
  // =====================================================================
  // Всё оформление — отдельным слоем поверх страниц (клики проходят насквозь) и паутинки в углах карточек.
  // Выключили настройку «Хэллоуин-оформление» — при следующем заходе сайт обычный.
  const HW_WEB = '<svg viewBox="0 0 120 120" aria-hidden="true"><path d="M0 0L118.0 0.0M0 0L108.2 29.0M0 0L95.0 59.4M0 0L72.0 85.8M0 0L42.0 103.8M0 0L11.7 111.4M0 0L0.0 118.0M20.0 0.0Q16.1 2.1 19.3 5.2Q14.9 6.5 17.0 10.6Q12.2 10.6 12.9 15.3Q8.3 13.9 7.5 18.5Q3.9 15.8 2.1 19.9Q0.9 16.4 0.0 20.0M38.0 0.0Q30.6 4.0 36.7 9.8Q28.3 12.3 32.2 20.1Q23.2 20.2 24.4 29.1Q15.9 26.4 14.2 35.2Q7.5 29.9 4.0 37.8Q1.6 31.1 0.0 38.0M58.0 0.0Q46.7 6.2 56.0 15.0Q43.1 18.8 49.2 30.7Q35.5 30.8 37.3 44.4Q24.2 40.3 21.7 53.8Q11.4 45.7 6.1 57.7Q2.5 47.4 0.0 58.0M80.0 0.0Q64.5 8.5 77.3 20.7Q59.5 25.9 67.8 42.4Q48.9 42.5 51.4 61.3Q33.4 55.5 30.0 74.2Q15.7 63.0 8.4 79.6Q3.4 65.4 0.0 80.0M104.0 0.0Q83.8 11.0 100.5 26.9Q77.3 33.6 88.2 55.1Q63.6 55.3 66.8 79.7Q43.4 72.2 39.0 96.4Q20.4 81.9 10.9 103.4Q4.5 85.0 0.0 104.0"/></svg>';
  const HW_BAT = '<svg viewBox="0 0 64 20" aria-hidden="true"><path d="M32,9 34,4 35,1 36,5 39,6 44,3 52,1 63,4 58,8 56,13 52,11 48,12 46,16 42,14 38,16 35,13 33,15 32,19 32,19 31,15 29,13 26,16 22,14 18,16 16,12 12,11 8,13 6,8 1,4 12,1 20,3 25,6 28,5 29,1 30,4 32,9Z"/></svg>';
  const HW_SPIDER = '<svg viewBox="0 0 40 40" aria-hidden="true"><g stroke="#9aa59f" stroke-width="2.2" fill="none" stroke-linecap="round"><path d="M14 18 6 12 3 4M14 21 4 20 1 14M14 24 5 28 2 35M15 26 9 34 8 39M26 18 34 12 37 4M26 21 36 20 39 14M26 24 35 28 38 35M25 26 31 34 32 39"/></g><ellipse cx="20" cy="17" rx="5" ry="5" fill="#4a524f"/><ellipse cx="20" cy="27" rx="7.5" ry="8.5" fill="#56605c"/><circle cx="18" cy="16" r="1.3" fill="#ff5d5d"/><circle cx="22" cy="16" r="1.3" fill="#ff5d5d"/></svg>';
  const HW_PUMPKIN = '<svg viewBox="0 0 64 58" aria-hidden="true"><path d="M30 12c0-5 1-9 5-11l2 3c-3 2-3 5-3 8z" fill="#5d7a2a"/><ellipse cx="18" cy="35" rx="15" ry="20" fill="#d9600a"/><ellipse cx="46" cy="35" rx="15" ry="20" fill="#d9600a"/><ellipse cx="32" cy="35" rx="15" ry="21" fill="#ff8a1f"/><ellipse cx="25" cy="34" rx="5" ry="18" fill="#f07714" opacity=".7"/><ellipse cx="39" cy="34" rx="5" ry="18" fill="#f07714" opacity=".7"/><path d="M17 28l7-7 4 9zM47 28l-7-7-4 9z" fill="#ffd84a"/><path d="M15 39c6 7 28 7 34 0l-4 2-3-3-4 4-4-4-4 4-4-4-3 3z" fill="#ffd84a"/></svg>';
  // куда вешаем паутинку и в какой угол
  const HW_SPOTS = [['.case-card', ['tr']], ['.case-head', ['tl', 'tr']], ['.cd-stage', ['tl', 'tr']], ['.cd-panel', ['tr']], ['.ring-wrap', ['tl', 'tr']], ['.slot', ['tr']], ['.mys-stage', ['tl', 'tr']], ['.gw-empty', ['tl', 'br']], ['.promo-card', ['tr']]];
  let hwObs = null;
  let hwQueued = false;
  function hwDecorate() {
    hwQueued = false;
    for (const [sel, corners] of HW_SPOTS) {
      for (const el of document.querySelectorAll(sel)) {
        if (el.querySelector(':scope > .hw-web')) continue;
        if (getComputedStyle(el).position === 'static') el.style.position = 'relative';
        el.insertAdjacentHTML('beforeend', corners.map((k) => `<span class="hw-web ${k}">${HW_WEB}</span>`).join(''));
      }
    }
  }
  function halloween(on) {
    document.documentElement.classList.toggle('halloween', on);
    on = on && !liteMode();
    if (!on) {
      hwObs?.disconnect();
      hwObs = null;
      $('#hwLayer')?.remove();
      $$('.hw-web, .hw-pumpkin').forEach((el) => el.remove());
      return;
    }
    if (!$('#hwLayer')) {
      const bats = [1, 2, 3].map((i) => `<div class="hw-bat b${i}"><i>${HW_BAT}</i></div>`).join('');
      const spiders = [1, 2].map((i) => `<div class="hw-hang s${i}"><b></b>${HW_SPIDER}</div>`).join('');
      document.body.insertAdjacentHTML('beforeend', `<div id="hwLayer" aria-hidden="true">
        <span class="hw-corner l">${HW_WEB}</span><span class="hw-corner r">${HW_WEB}</span>
        ${spiders}${bats}<div class="hw-fog"></div><span class="hw-pk l">${HW_PUMPKIN}</span><span class="hw-pk r">${HW_PUMPKIN}</span></div>`);
    }
    const logo = document.querySelector('.topbar a[aria-label="На главную"]');
    if (logo && !logo.querySelector('.hw-pumpkin')) logo.insertAdjacentHTML('beforeend', `<span class="hw-pumpkin">${HW_PUMPKIN}</span>`);
    hwDecorate();
    if (!hwObs) {
      hwObs = new MutationObserver(() => { if (!hwQueued) { hwQueued = true; requestAnimationFrame(hwDecorate); } });
      hwObs.observe(view, { childList: true, subtree: true });
    }
  }

  // Падающие листья — отдельным слоем поверх страниц (клики проходят насквозь), листик в углу карточек кейсов, кленовый лист у логотипа.
  const AU_COLORS = ['#e8732a', '#c8401f', '#f0b429', '#b5541c', '#d9902f'];
  const AU_MAPLE = (c) => `<svg viewBox="0 0 64 64" aria-hidden="true"><path d="M32 2 37 14 45 10 43 22 53 20 47 29 55 32 42 39 44 46 33 43 33 58 31 58 31 43 20 46 22 39 9 32 17 29 11 20 21 22 19 10 27 14Z" fill="${c}"/><path d="M32 12V50M32 30 22 22M32 30 42 22M32 38 18 32M32 38 46 32" stroke="rgba(0,0,0,.18)" stroke-width="1.4" fill="none" stroke-linecap="round"/></svg>`;
  const AU_OAK = (c) => `<svg viewBox="0 0 64 64" aria-hidden="true"><path d="M32 4C40 8 38 13 44 14 50 15 47 21 51 24 56 28 49 32 51 37 53 43 45 43 43 48 41 53 35 52 33 58H31C29 52 23 53 21 48 19 43 11 43 13 37 15 32 8 28 13 24 17 21 14 15 20 14 26 13 24 8 32 4Z" fill="${c}"/><path d="M32 10V56M32 24 24 19M32 24 40 19M32 34 21 30M32 34 43 30M32 44 25 41M32 44 39 41" stroke="rgba(0,0,0,.18)" stroke-width="1.4" fill="none" stroke-linecap="round"/></svg>`;
  const AU_BIRCH = (c) => `<svg viewBox="0 0 64 64" aria-hidden="true"><path d="M32 3C46 14 50 30 44 44 40 53 35 57 33 61H31C29 57 24 53 20 44 14 30 18 14 32 3Z" fill="${c}"/><path d="M32 8V58M32 22 25 17M32 22 39 17M32 33 23 27M32 33 41 27M32 44 25 39M32 44 39 39" stroke="rgba(0,0,0,.2)" stroke-width="1.4" fill="none" stroke-linecap="round"/></svg>`;
  const AU_SHAPES = [AU_MAPLE, AU_OAK, AU_BIRCH];
  // Осеннее дерево: ствол с ветками + пышная крона: тёмная основа → средний слой → светлый → блики (смещены влево-вверх, как от солнца).
  // Кружки раскиданы псевдослучайно, но по seed — дерево всегда одинаковое.
  const AU_TREE = (pal, seed = 7) => {
    let z = seed;
    const r = () => ((z = (z * 16807) % 2147483647) / 2147483647);
    const blob = (cx, cy, rx, ry, n, rmin, rmax, col) => Array.from({ length: n }, () => {
      const a = r() * Math.PI * 2;
      const d = Math.sqrt(r());
      return `<circle cx="${(cx + Math.cos(a) * rx * d).toFixed(1)}" cy="${(cy + Math.sin(a) * ry * d).toFixed(1)}" r="${(rmin + r() * (rmax - rmin)).toFixed(1)}" fill="${col}"/>`;
    }).join('');
    return `<svg viewBox="0 0 200 300" preserveAspectRatio="xMidYMax meet" aria-hidden="true">
    <ellipse cx="100" cy="297" rx="62" ry="5" fill="${pal[1]}" opacity=".35"/>
    <path d="M88 300C92 258 94 228 88 200 82 180 66 168 48 158L54 150C72 160 85 168 93 180 95 158 93 132 97 106H106C109 132 107 156 109 180 117 164 132 154 150 146L155 154C137 164 122 176 115 198 108 228 110 258 114 300Z" fill="#3b2417"/>
    ${blob(100, 94, 66, 58, 16, 22, 30, pal[0])}${blob(94, 86, 56, 48, 14, 16, 24, pal[1])}${blob(86, 76, 44, 38, 12, 12, 18, pal[2])}${blob(80, 66, 34, 28, 10, 5, 10, pal[3])}
  </svg>`;
  };
  const AU_PAL = [['#8c2a12', '#c8401f', '#e8732a', '#f0b429'], ['#9a4a12', '#d9631e', '#f0a03a', '#ffd166'], ['#6e1f14', '#a8321c', '#d9542a', '#ef8f3a']];
  // сцена над кейсами на главной: закат, холмы, ряд деревьев, листья на земле и пара падающих листьев
  const AU_SCENE = () => {
    const tree = (x, h, k, n, d = '') => `<span class="as-tree${d}" style="left:${x}%;height:${h}%">${AU_TREE(AU_PAL[k], 5 + n * 6)}</span>`;
    const ground = Array.from({ length: 14 }, (_, i) => `<span class="as-gl" style="left:${(i * 7.3 + 2) % 98}%;bottom:${(i * 5) % 12}px;transform:rotate(${i * 47}deg)">${AU_SHAPES[i % 3](AU_COLORS[i % AU_COLORS.length])}</span>`).join('');
    const fall = [12, 38, 63, 86].map((x, i) => `<span class="as-fall" style="left:${x}%;animation-delay:-${i * 1.7}s;animation-duration:${6 + i}s">${AU_SHAPES[i % 3](AU_COLORS[(i + 1) % AU_COLORS.length])}</span>`).join('');
    return `<div class="au-scene" aria-hidden="true">
      <span class="as-sun"></span>
      <svg class="as-hills" viewBox="0 0 400 60" preserveAspectRatio="none"><path d="M0 40C40 22 80 30 120 24S200 8 250 20 330 34 400 18V60H0Z" fill="#3a1d14" opacity=".8"/><path d="M0 50C50 36 110 46 170 38S280 30 330 42 380 40 400 36V60H0Z" fill="#2a160f"/></svg>
      ${tree(-3, 96, 0, 1)}${tree(13, 64, 1, 2)}${tree(30, 48, 2, 3)}${tree(66, 52, 1, 4)}${tree(80, 72, 2, 5)}${tree(92, 92, 0, 6)}${tree(21, 40, 0, 7, ' d')}${tree(40, 34, 2, 8, ' d')}${tree(57, 38, 0, 9, ' d')}
      <span class="as-ground"></span>${ground}${fall}
    </div>`;
  };
  // фон всей страницы (под содержимым): тёплое «солнце», дальние холмы и тёмный осенний лес по низу экрана, туман
  const AU_BG = () => {
    const dark = [['#24100b', '#341710', '#432014', '#552a17'], ['#2a130d', '#3d1c10', '#512613', '#673319']];
    const row = [[-30, 70, 0], [70, 110, 1], [150, 60, 0], [240, 95, 1], [330, 55, 0], [420, 85, 1], [520, 60, 0], [600, 100, 1], [700, 65, 0], [790, 90, 1], [880, 115, 0], [960, 70, 1]];
    const trees = row.map(([x, h, k], n) => AU_TREE(dark[k], 3 + n * 13).replace('<svg ', `<svg x="${x}" y="${200 - h * 1.5}" width="${h}" height="${h * 1.5}" `)).join('');
    return `<div id="auBg" aria-hidden="true">
    <span class="ab-sun"></span>
    <svg class="ab-hills" viewBox="0 0 400 80" preserveAspectRatio="none"><path d="M0 44C60 20 110 34 170 26S280 6 340 24 390 30 400 26V80H0Z" fill="#2a1510" opacity=".55"/><path d="M0 60C70 44 120 56 200 48S320 40 400 52V80H0Z" fill="#1d100c" opacity=".8"/></svg>
    <svg class="ab-forest" viewBox="0 0 1000 200" preserveAspectRatio="xMidYMax slice">${trees}</svg>
    <span class="ab-fog"></span>
  </div>`;
  };
  const AU_SPOTS = [['.case-card', 'tr'], ['.promo-card', 'tr'], ['.gw-empty', 'tl'], ['.mys-stage', 'tr'], ['.cd-stage', 'tr'], ['.pass-banner', 'tr']];
  let auObs = null;
  let auQueued = false;
  function auDecorate() {
    auQueued = false;
    let k = 0;
    for (const [sel, corner] of AU_SPOTS) {
      for (const el of document.querySelectorAll(sel)) {
        k++;
        if (el.querySelector(':scope > .au-leaf')) continue;
        if (getComputedStyle(el).position === 'static') el.style.position = 'relative';
        const c = AU_COLORS[k % AU_COLORS.length];
        el.insertAdjacentHTML('beforeend', `<span class="au-leaf ${corner}">${AU_SHAPES[k % 3](c)}</span>`);
      }
    }
    // сцена с деревьями — над кейсами на главной (одна)
    const cases = view.querySelector('#cases');
    if (cases && !cases.previousElementSibling?.classList.contains('au-scene')) cases.insertAdjacentHTML('beforebegin', AU_SCENE());
  }
  function winter(on) {
    document.documentElement.classList.toggle('winter', on);
    document.getElementById('winter-layer')?.remove();
    if (!on) return;
    const layer = h(`<div id="winter-layer" aria-hidden="true">
      <span class="winter-moon"></span>
      <span class="winter-land">🌲　🌲　☃️　🌲　🎁</span>
      ${liteMode() ? '' : Array.from({length: 24}, (_, i) =>
        `<i style="--x:${(i * 37) % 100}%;--delay:-${i * 1.17}s;--duration:${12 + i % 9}s"></i>`).join('')}
    </div>`);
    document.body.prepend(layer);
  }

  function autumn(on) {
    document.documentElement.classList.toggle('autumn', on);
    on = on && !liteMode();
    if (!on) {
      auObs?.disconnect();
      auObs = null;
      $('#auLayer')?.remove();
      $('#auBg')?.remove();
      $$('.au-leaf, .au-logo, .au-scene').forEach((el) => el.remove());
      return;
    }
    if (!$('#auBg')) document.body.insertAdjacentHTML('afterbegin', AU_BG());
    if (!$('#auLayer')) {
      // 20 листьев: 3 формы, разные места, размеры, скорость, цвет и глубина (дальние — мельче, бледнее, медленнее).
      // На телефоне часть скрыта (.m-off), чтобы не мешать и не грузить. Задержки отрицательные — с первой секунды уже летят.
      const N = 20;
      const leaves = Array.from({ length: N }, (_, i) => {
        const far = i % 3 === 2;
        const c = AU_COLORS[(i * 2) % AU_COLORS.length];
        const left = (i * 37 + 5) % 97;
        const size = far ? 12 + (i % 4) * 2 : 18 + ((i * 7) % 15);
        const dur = far ? 26 + (i % 5) * 2 : 14 + ((i * 5) % 11);
        const spin = i % 4 === 1 ? ' spin' : '';
        return `<div class="au-fall${far ? ' far' : ''}${i >= 12 ? ' m-off' : ''}" style="left:${left}%;width:${size}px;animation-duration:${dur}s;animation-delay:-${((i * 3.1) % dur).toFixed(1)}s"><i class="${spin}" style="animation-duration:${2.6 + (i % 4) * 0.7}s">${AU_SHAPES[i % 3](c)}</i></div>`;
      }).join('');
      const pile = (side) => `<span class="au-pile ${side}">${AU_MAPLE(AU_COLORS[0])}${AU_OAK(AU_COLORS[2])}${AU_BIRCH(AU_COLORS[3])}${AU_MAPLE(AU_COLORS[1])}${AU_OAK(AU_COLORS[4])}</span>`;
      document.body.insertAdjacentHTML('beforeend', `<div id="auLayer" aria-hidden="true">${leaves}<div class="au-glow"></div>${pile('l')}${pile('r')}</div>`);
    }
    const logo = document.querySelector('.topbar a[aria-label="На главную"]');
    if (logo && !logo.querySelector('.au-logo')) logo.insertAdjacentHTML('beforeend', `<span class="au-logo">${AU_MAPLE('#e8732a')}</span>`);
    auDecorate();
    if (!auObs) {
      auObs = new MutationObserver(() => { if (!auQueued) { auQueued = true; requestAnimationFrame(auDecorate); } });
      auObs.observe(view, { childList: true, subtree: true });
    }
  }

  // =====================================================================
  //                             РОЗЫГРЫШИ
  // =====================================================================
  // Приз — брейнрот. Участвует тот, кто с начала розыгрыша пополнил баланс на нужную сумму; один раз, номер — по порядку.
  // Победителя в конце выбирает сервер, брейнрот сразу падает в инвентарь, бот пишет победителю.
  async function renderGiveaways() {
    const t = state.render;
    const hero = `<div class="gw-hero"><img class="gw-griffin" src="${mascot('gwLeft')}" alt=""><h1 class="gw-title">РОЗЫГРЫШИ</h1><img class="gw-griffin flip" src="${mascot('gwRight')}" alt=""></div>`;
    view.innerHTML = `<div class="gw-wrap">${hero}<div id="gwBody"><div class="skeleton" style="height:240px"></div></div></div>`;
    let data;
    try {
      data = await api('/api/giveaways');
    } catch (e) {
      return fail(e);
    }
    if (stale(t)) return;
    // часы сервера: таймер не зависит от неправильного времени на телефоне
    const skew = Date.now() - new Date(data.now).getTime();
    const left = (g) => new Date(g.endsAt).getTime() - (Date.now() - skew);
    // «9 д 23 ч 58 мин»; последний час — с секундами
    const dhm = (ms) => {
      const t = Math.max(0, Math.floor(ms / 1000));
      const d = Math.floor(t / 86400), h = Math.floor((t % 86400) / 3600), m = Math.floor((t % 3600) / 60), sec = t % 60;
      const u = (n, w) => `${n}<i>${w}</i>`;
      if (d) return u(d, 'дн') + u(h, 'ч') + u(m, 'мин');
      if (h) return u(h, 'ч') + u(m, 'мин');
      return u(m, 'мин') + u(sec, 'сек');
    };
    // паутина по четырём углам карточки и паучок на нитке
    const WEB = '<svg viewBox="0 0 120 120" aria-hidden="true"><path d="M0 0L118.0 0.0M0 0L108.2 29.0M0 0L95.0 59.4M0 0L72.0 85.8M0 0L42.0 103.8M0 0L11.7 111.4M0 0L0.0 118.0M20.0 0.0Q16.1 2.1 19.3 5.2Q14.9 6.5 17.0 10.6Q12.2 10.6 12.9 15.3Q8.3 13.9 7.5 18.5Q3.9 15.8 2.1 19.9Q0.9 16.4 0.0 20.0M38.0 0.0Q30.6 4.0 36.7 9.8Q28.3 12.3 32.2 20.1Q23.2 20.2 24.4 29.1Q15.9 26.4 14.2 35.2Q7.5 29.9 4.0 37.8Q1.6 31.1 0.0 38.0M58.0 0.0Q46.7 6.2 56.0 15.0Q43.1 18.8 49.2 30.7Q35.5 30.8 37.3 44.4Q24.2 40.3 21.7 53.8Q11.4 45.7 6.1 57.7Q2.5 47.4 0.0 58.0M80.0 0.0Q64.5 8.5 77.3 20.7Q59.5 25.9 67.8 42.4Q48.9 42.5 51.4 61.3Q33.4 55.5 30.0 74.2Q15.7 63.0 8.4 79.6Q3.4 65.4 0.0 80.0M104.0 0.0Q83.8 11.0 100.5 26.9Q77.3 33.6 88.2 55.1Q63.6 55.3 66.8 79.7Q43.4 72.2 39.0 96.4Q20.4 81.9 10.9 103.4Q4.5 85.0 0.0 104.0"/></svg>';
    const webs = ['tl', 'tr', 'bl', 'br'].map((k) => `<span class="gw-web ${k}">${WEB}</span>`).join('')
      + '<span class="gw-spider" aria-hidden="true"><i></i><svg viewBox="0 0 40 40"><g stroke="#9aa59f" stroke-width="2.2" fill="none" stroke-linecap="round"><path d="M14 18 6 12 3 4M14 21 4 20 1 14M14 24 5 28 2 35M15 26 9 34 8 39M26 18 34 12 37 4M26 21 36 20 39 14M26 24 35 28 38 35M25 26 31 34 32 39"/></g><ellipse cx="20" cy="17" rx="5" ry="5" fill="#4a524f"/><ellipse cx="20" cy="27" rx="7.5" ry="8.5" fill="#56605c"/><circle cx="18" cy="16" r="1.3" fill="#ff5d5d"/><circle cx="22" cy="16" r="1.3" fill="#ff5d5d"/></svg></span>';
    const card = (g) => {
      const joined = g.myNum != null;
      const need = g.needDeposit;
      const pct = need > 0 ? Math.min(100, Math.round((g.deposited / need) * 100)) : 100;
      const action = joined
        ? `<div class="gw-in">✅ Ты участвуешь — твой номер <b>№${fmt(g.myNum)}</b></div>`
        : g.canJoin
          ? `<button class="btn gw-join" data-join="${g.id}">Участвовать</button>`
          : `<button class="btn gw-join ghost" data-dep="${g.id}">Пополнить на ${fmt(Math.max(0, Math.round((need - g.deposited) * 100) / 100))} BG</button>`;
      return `
        <section class="gw-card rar-${esc(g.item.rarity)}" data-id="${g.id}">
          ${state.cfg.theme === 'halloween' ? webs : ''}
          ${g.daily ? '<span class="gw-daily">🐉 Ежедневный розыгрыш</span>' : ''}
          <div class="gw-prize">
            <div class="gw-glow"></div>
            ${itemPicture(g.item, true)}
            <div class="gw-name">${nmi(g.item)}</div>
            <div class="gw-price">${price(g.item.price)}</div>
          </div>
          <div class="gw-info">
            <div class="gw-timer"><span class="muted">До конца</span><b class="mono" data-left="${g.id}">${dhm(left(g))}</b></div>
            <div class="gw-stats">
              <div><span class="muted">Участников</span><b data-gw-count="${g.id}">${g.participants == null ? '—' : fmt(g.participants)}</b></div>
              <div><span class="muted">Твой номер</span><b>${joined ? '№' + fmt(g.myNum) : '—'}</b></div>
            </div>
            <div class="gw-need">
              ${need > 0
                ? `<div class="gw-need-t"><span>Для участия пополни баланс от <b>${price(need)}</b></span><span class="muted">${fmt(g.deposited)} / ${fmt(need)}</span></div>
                   <div class="gw-bar"><i style="width:${pct}%"></i></div>
                   <p class="muted">Считаются пополнения и BG по промокодам с начала розыгрыша</p>`
                : '<div class="gw-need-t"><span>Участие <b>бесплатное</b></span></div>'}
            </div>
            ${action}
          </div>
        </section>`;
    };
    const past = (g) => `
      <div class="gw-past rar-${esc(g.item.rarity)}">
        ${itemPicture(g.item)}
        <div class="gw-past-n"><b>${nmi(g.item)}</b>${price(g.item.price)}</div>
        <div class="gw-past-w">${g.participants == null ? '' : 'Участников: ' + fmt(g.participants) + ' · '}${g.winner ? `${g.winner.me ? '🎉 <b>Ты победил!</b>' : `Победил <b>${esc(g.winner.name)}</b>`} · №${fmt(g.winner.num)}` : '<span class="muted">Победителя нет</span>'}</div>
        ${g.drawCount > 0 ? `<button type="button" class="btn ghost small" data-gd-replay="${g.id}">🎲 Посмотреть розыгрыш</button>` : ''}
      </div>`;
    $('#gwBody').innerHTML = `<div class="gd-admin"><button class="btn ghost small" id="gdDemo">🎲 Тест кубика</button></div><div id="gdShowBox"></div>` + (data.active.length
      ? data.active.map(card).join('')
      : `<div class="gw-empty"><p>Сейчас розыгрышей нет.</p><span class="muted">Как только начнётся новый розыгрыш, он появится на этой странице.</span></div>`)
      + (data.finished.length ? `<h2>Прошедшие розыгрыши</h2><div class="gw-past-list">${data.finished.map(past).join('')}</div>` : '');
    const showBox = $('#gdShowBox', view);
    const play = (giveaway, demo = false, live = false) => {
      const winner = demo ? { num: 1 + Math.floor(Math.random() * 38), name: 'Тестовый игрок' } : giveaway.winner;
      const participants = demo ? 38 : giveaway.drawCount;
      const order = Array.from({ length: participants }, (_, i) => i + 1).filter(num => num !== winner.num);
      let drawSeed = Number(giveaway.id) >>> 0;
      for (let i = order.length - 1; i > 0; i--) {
        drawSeed = (Math.imul(drawSeed, 1664525) + 1013904223) >>> 0;
        const j = demo ? Math.floor(Math.random() * (i + 1)) : drawSeed % (i + 1);
        [order[i], order[j]] = [order[j], order[i]];
      }
      const plan = gdPlan(participants);
      const show = { id: giveaway.id, demo, item: giveaway.item, participants, myNum: demo ? 7 : giveaway.myNum,
        startAt: live ? giveaway.endsAt : new Date(Date.now() - skew).toISOString(), ...plan, order, winner };
      showBox.innerHTML = gdCard(show);
      gdRun(show, { t, skew });
      showBox.scrollIntoView({ block: 'nearest' });
    };
    $('#gdDemo', view).onclick = () => play({
      id: 'demo', item: data.active[0]?.item || data.finished[0]?.item || { name: 'Тестовый приз' },
    }, true);
    $$('[data-gd-replay]', view).forEach(button => {
      button.onclick = () => play(data.finished.find(g => String(g.id) === button.dataset.gdReplay));
    });
    const latest = data.finished.find(g => g.drawCount &&
      Date.now() - skew - Date.parse(g.endsAt) < gdPlan(g.drawCount).end);
    if (latest && !sessionStorage.getItem('bg_giveaway_show_' + latest.id)) {
      sessionStorage.setItem('bg_giveaway_show_' + latest.id, '1');
      play(latest, false, true);
    }
    $$('[data-join]', view).forEach((b) => (b.onclick = async () => {
      b.disabled = true;
      try {
        const r = await api(`/api/giveaways/${b.dataset.join}/join`, { method: 'POST', body: {} });
        haptic('success');
        toast(r.already ? `Ты уже участвуешь — №${r.num}` : `Ты в розыгрыше! Твой номер — №${r.num}`);
      } catch (e) {
        fail(e);
      }
      if (!stale(t)) renderGiveaways();
    }));
    $$('[data-dep]', view).forEach((b) => (b.onclick = () => openDeposit()));
    // таймеры; закончился — через пару секунд обновляем (сервер подведёт итоги)
    let reloading = false;
    let countRefreshAt = Date.now() + 3000;
    if (gwTimer) clearInterval(gwTimer);
    gwTimer = setInterval(() => {
      if (stale(t)) return;
      if (data.active.length && !document.hidden && Date.now() >= countRefreshAt) {
        countRefreshAt = Date.now() + 15000;
        api('/api/giveaways').then(result => {
          if (stale(t)) return;
          for (const giveaway of result.active) {
            const count = $(`[data-gw-count="${giveaway.id}"]`, view);
            if (count) count.textContent = giveaway.participants == null ? '—' : fmt(giveaway.participants);
          }
        }).catch(() => {});
      }
      for (const g of data.active) {
        const el = $(`[data-left="${g.id}"]`);
        const ms = left(g);
        if (el) el.innerHTML = ms > 0 ? dhm(ms) : 'итоги…';
        if (ms <= -3000 && !reloading) { reloading = true; setTimeout(() => !stale(t) && renderGiveaways(), 2000); }
      }
    }, 1000);
    state.timers.push(gwTimer);
  }
  let gwTimer = null;

  function gdPlan(n) {
    const fastCount = Math.max(0, n - 10);
    const fast = fastCount ? Math.min(2500, Math.max(700, Math.floor(90000 / fastCount))) : 2500;
    const at = [];
    let tm = 4000;
    for (let k = 1; k < n; k++) { tm += n - k + 1 > 10 ? fast : 5500; at.push(tm); }
    return { at, end: tm + 3000, fast };
  }
  const GD_FACES = ['f1', 'f2', 'f3', 'f4', 'f5', 'f6'];
  function gdCard(sh) {
    const chips = Array.from({ length: sh.participants }, (_, i) => `<span class="gd-chip${sh.myNum === i + 1 ? ' me' : ''}" data-n="${i + 1}">${i + 1}</span>`).join('');
    return `
      <section class="gd-card" data-show="${sh.id}">
        <div class="gd-head">
          ${sh.item.image ? `<img src="${itemImg(sh.item.image)}" alt="">` : ''}
          <div><b>${sh.demo ? 'Тест кубика' : 'Итоги розыгрыша'}</b><span class="muted">${nmi(sh.item)} · ${fmt(sh.participants)} участников${sh.myNum ? ` · твой номер <b>№${fmt(sh.myNum)}</b>` : ''}</span></div>
        </div>
        <div class="gd-stage">
          <div class="gd-scene"><div class="gd-cube">${GD_FACES.map((f) => `<div class="gd-f ${f}"><span>?</span></div>`).join('')}</div></div>
          <div class="gd-status">Кубик скоро начнёт…</div>
        </div>
        <div class="gd-counts"><span>В игре: <b class="gd-in">${fmt(sh.participants)}</b></span><span>Выбыли: <b class="gd-outn">0</b></span></div>
        <div class="gd-winner" hidden></div>
        <div class="gd-grid">${chips}</div>
      </section>`;
  }
  function gdRun(sh, { t, skew }) {
    const box = $(`[data-show="${sh.id}"]`);
    if (!box) return;
    const cube = $('.gd-cube', box), status = $('.gd-status', box), win = $('.gd-winner', box);
    const n = sh.participants;
    const start = new Date(sh.startAt).getTime();
    const out = new Set();
    const landed = new Set(); // номера, на которые кубик уже «упал» (выбывание отметится через миг)
    const el = () => Date.now() - skew - start;
    let landUntil = 0, lastFace = 0, faceK = 0, winnerShown = false;
    const remaining = () => { const r = []; for (let k = 1; k <= n; k++) if (!out.has(k)) r.push(k); return r; };
    const slowNow = () => n - out.size <= 10;
    const counts = () => { $('.gd-in', box).textContent = fmt(n - out.size); $('.gd-outn', box).textContent = fmt(out.size); };
    const markOut = (k, anim) => {
      if (out.has(k)) return;
      out.add(k);
      const c = $(`.gd-chip[data-n="${k}"]`, box);
      if (c) { c.classList.add('out'); if (anim) c.classList.add('boom'); }
      counts();
    };
    const front = (num, cls = '') => {
      cube.className = 'gd-cube ' + cls;
      $('.gd-f.f1 span', cube).textContent = num;
    };
    const land = (num) => {
      const slow = slowNow();
      front(num, 'land');
      status.innerHTML = sh.myNum === num ? `Выпал <b>№${num}</b> — это ты, увы 😢` : `Выпал <b>№${num}</b> — выбывает`;
      landed.add(num);
      setTimeout(() => markOut(num, true), 450);
      landUntil = Date.now() + (slow ? 2600 : Math.min(1100, sh.fast * 0.6));
    };
    const showWinner = (w) => {
      if (winnerShown || !w) return;
      winnerShown = true;
      for (let k = 1; k <= n; k++) if (k !== w.num) markOut(k, false);
      front(w.num, 'winner');
      $(`.gd-chip[data-n="${w.num}"]`, box)?.classList.add('win');
      status.innerHTML = w.me ? '🎉 <b>Ты победил!</b> Приз уже в твоём инвентаре' : `🏆 Остался один — <b>№${w.num}</b>`;
      win.innerHTML = `
        <div class="gd-w-ava">${esc((w.name || '?')[0])}</div>
        <div class="gd-w-info">
          <div class="gd-w-t">🏆 Победитель — №${fmt(w.num)}</div>
          <div class="gd-w-name">${esc(w.name)}</div>
          ${/^[A-Za-z0-9_]{1,32}$/.test(w.username || '') ? `<a class="gd-w-user" href="https://t.me/${w.username}" target="_blank" rel="noopener">@${w.username}</a>` : ''}
          <div class="muted">Приз «${nmi(sh.item)}»${sh.demo ? '' : ' уже в его инвентаре'}</div>
        </div>`;
      if (typeof w.photo === 'string' && w.photo.startsWith('https://')) {
        const avatar = $('.gd-w-ava', win);
        const image = new Image();
        image.alt = '';
        image.referrerPolicy = 'no-referrer';
        image.onload = () => avatar.replaceChildren(image);
        image.src = w.photo;
      }
      win.hidden = false;
      if (w.me) haptic('success');
    };
    const advance = () => {
      const elapsed = el();
      const count = sh.at.filter(time => time <= elapsed).length;
      for (let i = 0; i < count - 1; i++) {
        if (!landed.has(sh.order[i])) markOut(sh.order[i], false);
      }
      return count ? sh.order[count - 1] : null;
    };
    const timer = setInterval(() => {
      if (stale(t) || !document.body.contains(box)) { clearInterval(timer); return; }
      const e = el();
      if (e < 0) { status.textContent = 'Кубик скоро начнёт…'; return; }
      const next = advance();
      if (next != null && !out.has(next) && !landed.has(next)) land(next);
      if (e >= sh.end) {
        showWinner(sh.winner);
        clearInterval(timer);
        return;
      }
      // кубик крутится, на гранях мелькают номера тех, кто ещё в игре
      if (Date.now() < landUntil || winnerShown) return;
      const slow = slowNow();
      const want = 'gd-cube ' + (slow ? 'spin slow' : 'spin');
      if (cube.className !== want) cube.className = want;
      if (e < 4000) status.textContent = 'Кубик разгоняется…';
      else status.innerHTML = slow ? `Осталось <b>${n - out.size}</b> — кубик замедляется…` : 'Кубик выбирает, кто выбывает…';
      if (Date.now() - lastFace > (slow ? 320 : 140)) {
        lastFace = Date.now();
        const r = remaining();
        if (r.length) $(`.gd-f.${GD_FACES[faceK++ % 6]} span`, cube).textContent = r[Math.floor(Math.random() * r.length)];
      }
    }, 100);
    state.timers.push(timer);
  }


  const PASS_FIRE = '<i class="pf pf1"></i><i class="pf pf2"></i><i class="pf pf3"></i><i class="pf pf4"></i><i class="pf pf5"></i>';
  async function renderPass(tabArg) {
    const t = state.render;
    view.innerHTML = '<div class="gp-wrap"><div class="skeleton" style="height:180px"></div><div class="skeleton" style="height:140px;margin-top:12px"></div></div>';
    let d;
    try {
      d = await api('/api/pass');
    } catch (e) {
      return fail(e);
    }
    if (stale(t)) return;
    if (!d.enabled) {
      view.innerHTML = '<div class="empty">Grader Pass сейчас выключен<a class="btn" href="#/">К кейсам</a></div>';
      return;
    }
    const tab = tabArg || state.passTab || 'daily';
    const left = (iso) => {
      if (!iso) return '—';
      const ms = Math.max(0, new Date(iso).getTime() - Date.now());
      const dd = Math.floor(ms / 864e5), h = Math.floor((ms % 864e5) / 36e5), m = Math.floor((ms % 36e5) / 6e4);
      return dd ? `${dd} д ${h} ч` : h ? `${h} ч ${m} мин` : `${m} мин`;
    };
    const pct = !d.maxLevel ? 0 : d.level >= d.maxLevel ? 100 : Math.min(100, Math.round((d.levelXp / d.levelNeed) * 100));
    const rewardIcon = (r) => (r.kind === 'case'
      ? `<img src="${esc(r.image || '/img/chest.svg')}" alt="">`
      : '<img class="gp-coin" src="/img/coin.webp" alt="">');
    const rewardName = (r) => (r.kind === 'case' ? `${esc(r.name)}${r.count > 1 ? ` ×${r.count}` : ''}` : `${fmt(r.amount)} BG`);
    const lvl = (l) => {
      const st = l.claimed ? 'claimed' : l.canClaim ? 'ready' : 'locked';
      return `<div class="gp-lvl ${st}${l.level === d.level + 1 ? ' next' : ''}${l.reward.badge ? ' final' : ''}" data-lvl="${l.level}">
        <div class="gp-lnum">${l.level}</div>
        <div class="gp-rw">${rewardIcon(l.reward)}</div>
        <div class="gp-rname">${rewardName(l.reward)}</div>
        ${l.reward.badge ? '<div class="gp-badge">🔥 значок сезона</div>' : ''}
        ${l.claimed ? '<div class="gp-state ok">✓ забрано</div>' : l.canClaim ? `<button class="btn small gp-claim" data-claim="${l.level}">Забрать</button>` : `<div class="gp-state">${l.unavailable ? 'Кейс недоступен' : `🔒 ${fmt(l.xp)} XP`}</div>`}
      </div>`;
    };
    const quest = (q) => {
      const p = Math.min(100, Math.round((q.progress / q.goal) * 100));
      return `<div class="gp-q${q.done ? ' done' : ''}">
        <div class="gp-qtop"><span class="gp-qt">${q.done ? '✅ ' : ''}${esc(q.title)}</span><span class="gp-xp">+${q.xp} XP</span></div>
        <div class="gp-bar"><i style="width:${p}%"></i></div>
        <div class="gp-qp muted">${fmt(q.progress)} / ${fmt(q.goal)}${q.unit ? ' ' + esc(q.unit) : ''}</div>
      </div>`;
    };
    const qs = tab === 'weekly' ? d.weekly : d.daily;
    const ready = d.levels.filter((l) => l.canClaim).length;
    view.innerHTML = `<div class="gp-wrap">
      <section class="gp-hero">
        <span class="gp-fire">${PASS_FIRE}<img class="gp-griffin" src="/img/pass-griffin.webp" alt=""></span>
        <div class="gp-head">
          <div class="gp-brand">GRADER PASS</div>
          <div class="gp-season">${esc(d.season.name)} 🍂</div>
          ${d.badge ? '<div class="gp-badge">🔥 Значок сезона получен</div>' : ''}
          <div class="gp-ends muted">${d.season.over ? `Сезон закончился · забрать награды — ещё ${left(d.season.claimUntil)}` : d.season.started ? (d.season.end ? `До конца сезона ${left(d.season.end)}` : 'Сезон открыт') : 'Сезон скоро начнётся'}</div>
        </div>
      </section>
      <section class="gp-progress">
        <div class="gp-level"><span class="muted">Уровень</span><b>${d.level}</b><span class="muted">из ${d.maxLevel}</span></div>
        <div class="grow">
          <div class="gp-bar big"><i style="width:${pct}%"></i></div>
          <div class="gp-xpline"><span>${!d.maxLevel ? 'Награды пока недоступны' : d.level >= d.maxLevel ? 'Все уровни пройдены! 🔥' : `${fmt(d.levelXp)} / ${fmt(d.levelNeed)} XP до ${d.level + 1}-го уровня`}</span><span class="muted">всего ${fmt(d.xp)} XP</span></div>
        </div>
      </section>
      ${ready ? `<div class="gp-ready">🎁 Можно забрать наград: <b>${ready}</b></div>` : ''}
      <h2>Награды</h2>
      ${d.rewardsUnavailable ? '<div class="empty">Награды из оригинала ещё не импортированы</div>' : ''}
      <div class="gp-track" id="gpTrack">${d.levels.map(lvl).join('')}</div>
      <div class="gp-tabs"><button class="${tab === 'daily' ? 'on' : ''}" data-tab="daily">Ежедневные</button><button class="${tab === 'weekly' ? 'on' : ''}" data-tab="weekly">Недельные</button></div>
      <section class="gp-quests">
        ${!qs && d.tasksUnavailable ? '<div class="empty">Задания из оригинала ещё не импортированы</div>' : qs ? `<div class="gp-reset muted">${tab === 'weekly' ? 'Новые задания через' : 'Обновятся через'} ${left(qs.endsAt)}</div>${qs.quests.map(quest).join('') || '<div class="empty">Нет заданий</div>'}` : '<div class="empty">Задания появятся, когда начнётся сезон</div>'}
      </section>
      <div class="note gp-note">⭐ Ещё опыт: <b>1 XP за каждые 10 BG</b> в кейсах, апгрейде, Колор Дайсе и Мистери (бесплатные кейсы не считаются).<br>Брейнротов из наград пасса нельзя вывести — их можно продать, поставить в апгрейд, мистери или дайс.</div>
    </div>`;
    // прокрутить ленту к текущему уровню
    const cur = $(`#gpTrack [data-lvl="${Math.min(d.maxLevel, Math.max(1, d.level))}"]`);
    if (cur) { const tr = $('#gpTrack'); tr.scrollLeft = Math.max(0, cur.getBoundingClientRect().left - tr.getBoundingClientRect().left - 8); }
    $$('[data-tab]', view).forEach((b) => (b.onclick = () => { state.passTab = b.dataset.tab; renderPass(b.dataset.tab); }));
    $$('[data-claim]', view).forEach((b) => (b.onclick = async () => {
      b.disabled = true;
      try {
        const r = await api('/api/pass/claim', { method: 'POST', body: { level: Number(b.dataset.claim), key: newKey() } });
        haptic('success');
        const items = r.got.map((g) => (g.kind === 'coins' ? `<div class="line"><img class="gp-coin" src="/img/coin.webp" alt=""><div class="grow"><b>${fmt(g.amount)} BG</b><span class="muted"> на баланс</span></div></div>`
          : `<div class="line">${itemPicture(g.item)}<div class="grow"><b>${esc(g.item.name)}</b></div>${price(g.item.price)}</div>`)).join('');
        const hasItems = r.got.some((g) => g.kind === 'item');
        openSheet(`Награда ${r.level}-го уровня`, h(`<div class="gp-got">${r.case ? `<p class="muted center">Из кейса «${esc(r.case.name)}»:</p>` : ''}${items}${r.badge ? '<p class="center">🔥 <b>Значок сезона</b> — ты прошёл весь Осенний сезон!</p>' : ''}${hasItems ? '<p class="hint center">Брейнроты — в инвентаре. Вывести их нельзя, но можно продать, поставить в апгрейд или мистери.</p>' : ''}</div>`));
        if (typeof r.balance === 'number') setBalance(r.balance);
      } catch (e) {
        fail(e);
      }
      if (!stale(t)) renderPass(state.passTab);
    }));
  }

  async function renderDice() {
    const t = state.render;
    const cfg = state.cfg.dice;
    if (!cfg?.enabled) {
      view.innerHTML = '<div class="empty">Колор Дайс скоро вернётся</div>';
      return;
    }
    const colors = cfg.colors;
    // правила: «N из 4 — выплата», проигрыш красным, выигрыш зелёным, внизу бонус за разноцветный кубик
    const ruleRow = (label, mult, extra = '') => `<div class="cd-rule ${mult > 0 ? 'win' : 'lose'} ${extra}"><span class="cd-rule-k">${label}</span><b>${mult > 0 ? '×' + fmt(mult) : 'проигрыш'}</b></div>`;
    const rulesHtml = [ruleRow('Ни одного совпадения', 0), ...cfg.table.map((r) => ruleRow(`${r.hits} из 4`, r.mult))].join('')
      + (cfg.rainbow ? ruleRow('<i class="cd-rbdot rbw"></i>БОНУС', cfg.rainbow.mult, 'rb') : '')
      + `<p class="cd-rule-note">Выиграл — твой брейнрот остаётся и к нему добавляются такие же (×2 — ещё один, ×3 — ещё два…). Проиграл — сгорает.</p>`;
    view.innerHTML = `
      <div class="cd-wrap">
        <aside class="cd-panel cd-rules">
          <div class="cd-panel-h">Правила</div>
          <div class="cd-rules-list">${rulesHtml}</div>
        </aside>
        <div class="cd-center">
          <section class="cd-stage">
            <div class="cd-top">
              <div class="cd-dice" id="cdDice">${[0, 1, 2, 3].map((i) => diceFace(colors[(dice.color + i) % 6], 'idle')).join('')}</div>
              <div class="cd-slot hidden" id="cdSlot"></div>
            </div>
            <div class="cd-result hidden" id="cdRes"></div>
          </section>
          <div class="cd-colors" id="cdColors">${colors.map((c, index) => `<button class="cd-color" data-c="${index}" style="--c:${esc(c.hex)}" aria-label="${esc(c.name)}"><i></i><span>${esc(c.name)}</span></button>`).join('')}</div>
          <div class="up-ctrl cd-ctrl">${speedSoundHtml()}</div>
          <button class="btn cd-go" id="cdGo" disabled>Крутить Колор Дайс</button>
          <p class="hint center cd-note">Выбери брейнрота и цвет, желаю удачи <img class="cd-luck" src="${mascot('luck')}" alt=""></p>
        </div>
        <aside class="cd-panel cd-histbox">
          <div class="cd-panel-h">Твои броски</div>
          <div id="cdHist" class="cd-hist"><div class="skeleton" style="height:60px"></div></div>
        </aside>
        <div class="cd-invbox">
          <div class="section-head"><h2>Выбери брейнрота</h2><span class="muted" id="cdSelN"></span></div>
          <div id="cdInv"><div class="skeleton" style="height:120px"></div></div>
        </div>
      </div>`;
    const markColor = () => $$('.cd-color', view).forEach((b) => b.classList.toggle('on', Number(b.dataset.c) === dice.color));
    markColor();
    $$('.cd-color', view).forEach((b) => (b.onclick = () => { if (dice.busy) return; dice.color = Number(b.dataset.c); haptic('success'); markColor(); }));
    $('#cdGo').onclick = rollDice;
    bindSpeedSound(view);
    loadDiceHist(t);
    await loadDiceInv(t);
  }

  async function loadDiceInv(t) {
    try {
      const inventory = await api('/api/inventory');
      if (stale(t)) return;
      dice.inv = inventory.filter((i) => i.status === 'owned' && !i.test && !i.item.coins);
    } catch (e) {
      return fail(e);
    }
    dice.sel = dice.sel.filter((id) => dice.inv.some((i) => i.id === id));
    drawDiceInv();
  }

  function drawDiceInv() {
    const cfg = state.cfg.dice;
    const box = $('#cdInv');
    if (!box) return;
    const sum = dice.inv.filter((i) => dice.sel.includes(i.id)).reduce((a, i) => a + i.item.price, 0);
    const full = dice.sel.length >= cfg.maxItems;
    box.innerHTML = dice.inv.length
      ? `<div class="items">${[...dice.inv].sort((a, b) => b.item.price - a.item.price).map((i) => {
          const on = dice.sel.includes(i.id);
          const off = !on && (full || sum + i.item.price > cfg.max);
          return `<button class="item rar-${esc(i.item.rarity)} ${on ? 'sel' : ''} ${off ? 'dim' : ''}" data-id="${i.id}">${ogTag(i.item)}${boughtTag(i)}${itemPicture(i.item)}<div class="n">${esc(nm(i.item))}</div>${price(i.item.price)}</button>`;
        }).join('')}</div>`
      : '<div class="empty">У тебя пока нет брейнротов. Открой кейс или купи в апгрейдере — и возвращайся</div>';
    box.onclick = (ev) => {
      const b = ev.target.closest('.item[data-id]');
      if (!b || dice.busy) return;
      const id = Number(b.dataset.id);
      if (dice.sel.includes(id)) dice.sel = dice.sel.filter((x) => x !== id);
      else {
        const it = dice.inv.find((x) => x.id === id);
        if (dice.sel.length >= cfg.maxItems) return toast(`Можно поставить до ${cfg.maxItems} брейнротов`, 'err');
        if (sum + it.item.price > cfg.max) return toast(`Ставка — до ${fmt(cfg.max)} BG вместе`, 'err');
        dice.sel.push(id);
      }
      haptic('success');
      drawDiceInv();
    };
    drawDiceSlot();
  }

  function drawDiceSlot() {
    const cfg = state.cfg.dice;
    const slot = $('#cdSlot');
    if (!slot) return;
    const chosen = dice.inv.filter((i) => dice.sel.includes(i.id));
    const sum = chosen.reduce((a, i) => a + i.item.price, 0);
    slot.classList.toggle('full', chosen.length > 0);
    slot.classList.toggle('hidden', !chosen.length); // пустой слот не показываем — выбор и так внизу
    slot.innerHTML = chosen.length
      ? `<div class="cd-slot-imgs">${chosen.map((i) => `${itemPicture(i.item)}`).join('')}</div><div class="cd-slot-sum">${price(sum)}</div>`
      : '';
    slot.onclick = () => $('#cdInv')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    const n = $('#cdSelN');
    if (n) n.textContent = chosen.length ? `${chosen.length} из ${cfg.maxItems}` : `до ${cfg.maxItems} шт.`;
    const go = $('#cdGo');
    if (go) go.disabled = dice.busy || !chosen.length || sum < cfg.min || sum > cfg.max;
  }

  async function loadDiceHist(t) {
    let list = [];
    try { list = await api('/api/dice/my'); } catch {}
    if (t && stale(t)) return;
    const box = $('#cdHist');
    if (!box) return;
    const colors = state.cfg.dice.colors;
    box.innerHTML = list.length
      ? list.map((r) => {
          const rb = r.dice.includes(RAINBOW);
          const win = r.net > 0;
          const label = rb ? '<i class="cd-rbdot rbw"></i>БОНУС' : `${r.hits} из 4`;
          return `<div class="cd-h2 ${rb && win ? 'rb' : win ? 'win' : 'lose'}"><span class="cd-hc" style="--c:${esc(colors[r.color].hex)}"></span><span class="cd-h2-k">${label}</span><span class="cd-h2-v">${win ? `×${fmt(r.mult)}` : 'проигрыш'}</span></div>`;
        }).join('')
      : '<div class="empty">Здесь появятся твои броски</div>';
  }

  async function rollDice() {
    if (dice.busy) return;
    if (!dice.sel.length) return toast('Выбери брейнрота для ставки', 'err');
    dice.busy = true;
    lockNav(true);
    try {
      await animateDiceRoll();
    } finally {
      dice.busy = false;
      lockNav(false);
      drawDiceSlot();
    }
  }

  async function animateDiceRoll() {
    const cfg = state.cfg.dice;
    const t = state.render;
    const go = $('#cdGo');
    go.disabled = true;
    const colors = cfg.colors;
    const box = $('#cdDice');
    const res = $('#cdRes');
    res.className = 'cd-result';
    res.textContent = 'Крутим…';
    // ⚡ «Быстро» — короткий прокрут; обычный — медленнее, кубики останавливаются по одному
    const fast = !!prefs.fast;
    const T = fast ? { step: 70, min: 350, gap: 110, slow: [] } : { step: 130, min: 1300, gap: 450, slow: [] };
    box.classList.toggle('fast', fast);
    box.innerHTML = [0, 1, 2, 3].map(() => diceFace(colors[0], 'spin')).join('');
    const dies = $$('.cd-die', box);
    const face = dies.map((_, i) => (i * 2) % 6);
    let k = 0;
    // каждый крутящийся кубик листает цвета; изредка мелькает разноцветный
    const flick = setInterval(() => {
      dies.forEach((d, i) => {
        if (!d.classList.contains('spin')) return;
        face[i] = (face[i] + 1 + ((k + i) % 2)) % 6;
        setFace(d, (k + i * 3) % 17 === 16 ? RAINBOW : face[i]);
      });
      k++;
      if (!fast && k % 2 === 0) sfx.tick(0.4);
    }, T.step);
    try { sfx.whoosh(); } catch {}
    let r;
    try {
      [r] = await Promise.all([api('/api/dice', { method: 'POST', body: { color: dice.color, ids: dice.sel, key: newKey() } }), sleep(T.min)]);
    } catch (e) {
      clearInterval(flick);
      if (!stale(t)) {
        box.innerHTML = [0, 1, 2, 3].map((i) => diceFace(colors[(dice.color + i) % 6], 'idle')).join('');
        res.className = 'cd-result hidden';
        await loadDiceInv(t);
      }
      return fail(e);
    }
    if (stale(t)) { clearInterval(flick); return; }
    // кубики останавливаются по одному: перед остановкой цвета мелькают всё медленнее
    for (let i = 0; i < 4; i++) {
      const d = dies[i];
      if (stale(t)) break;
      d.classList.add('slowing');
      for (const ms of T.slow) {
        d.classList.remove('spin');
        face[i] = (face[i] + 1) % 6;
        setFace(d, face[i]);
        try { sfx.tick(0.6); } catch {}
        await sleep(ms);
      }
      d.classList.remove('spin', 'slowing');
      setFace(d, r.dice[i]);
      const good = r.rainbow ? r.dice[i] === RAINBOW : r.dice[i] === r.color;
      d.classList.add('land', good ? 'hit' : 'miss');
      try { sfx.clack(); } catch {}
      if (i < 3) await sleep(T.gap);
    }
    clearInterval(flick);
    if (stale(t)) return;
    const got = r.wonIds?.length || 0;
    if (r.mult > 0) {
      res.className = `cd-result win ${r.rainbow ? 'rb' : ''}`;
      res.innerHTML = `${r.rainbow ? '🌈 Разноцветный кубик' : `${r.hits} ${plural(r.hits, 'кубик', 'кубика', 'кубиков')} твоего цвета`} — <b>×${fmt(r.mult)}</b>! ${got ? `+${got} ${plural(got, 'брейнрот', 'брейнрота', 'брейнротов')} в инвентарь` : ''}`;
      haptic('success');
      try { sfx.chime(r.rainbow ? 1 : 0.5); } catch {}
      toast(`${r.rainbow ? '🌈 ' : ''}×${fmt(r.mult)}! +${got} ${plural(got, 'брейнрот', 'брейнрота', 'брейнротов')} в инвентарь`);
    } else {
      res.className = 'cd-result lose';
      res.innerHTML = r.hits ? `${r.hits} ${plural(r.hits, 'кубик', 'кубика', 'кубиков')} твоего цвета — не повезло, брейнроты сгорели` : 'Твоего цвета нет — не повезло, брейнроты сгорели';
      haptic('error');
      dice.sel = [];
    }
    loadDiceHist(t);
    await loadDiceInv(t);
  }

  const SPARKS = Array.from({ length: 16 }, (_, i) => `<b style="--x:${(i * 37) % 100}%;--d:${((i * 0.53) % 3.2).toFixed(2)}s;--s:${3 + (i % 3)}px"></b>`).join('');
  const multLabel = () => fmt(state.cfg.mystery?.mult || 3);
  const MYS_POOL_EMPTY = '<div class="mys-pool-empty"><div class="section-head"><h2>Что может выпасть</h2></div><div class="empty">Выбери своего брейнрота — здесь появится всё, во что он может превратиться</div></div>';

  async function renderMystery(qs) {
    const t = state.render;
    const cfg = state.cfg.mystery || { enabled: false };
    mys.busy = false;
    mys.info = null;
    const pre = Number(qs.get('item'));
    mys.sel = Number.isSafeInteger(pre) && pre > 0 ? pre : mys.sel;
    view.innerHTML = `
      <div class="mys-wrap">
      <div class="mys-mine"><div class="section-head"><h2>Твои брейнроты</h2></div>
      <div id="mysList"><div class="skeleton" style="height:120px"></div></div></div>
      <div class="mys-left">
      <div class="mys-slot" id="mysSlot"></div>
      <section class="mys-stage" id="mysStage">
        <div class="mys-rings" aria-hidden="true"><i></i><i></i><i></i></div>
        <div class="mys-sparks" aria-hidden="true">${SPARKS}</div>
        <div class="mys-core" id="mysCore"><div class="mys-q" aria-hidden="true">?</div><img class="mys-img hidden" id="mysImg" alt=""></div>
        <div class="mys-flash" aria-hidden="true"></div>
      </section>
      <div class="mys-capbox"><div class="mys-cap" id="mysCap"></div>
      <div class="mys-range" id="mysRange"></div>
      <div id="mysAfter"></div></div>
      <div class="up-ctrl">${speedSoundHtml()}</div>
      <button class="btn mys-go" id="mysGo" disabled><span class="mys-go-q" aria-hidden="true">?</span> Мистери</button>
      <p class="hint center mys-about">Твой брейнрот превратится в случайного другого — стоимостью от ⅓ до ${multLabel()}× от своей. <button class="link-btn" id="mysHelp">Как это работает</button></p>
      </div>
      <div class="mys-right">
      <div id="mysPool">${MYS_POOL_EMPTY}</div>
      </div></div>`;
    bindSpeedSound(view);
    $('#mysHelp').onclick = mysHelp;
    $('#mysGo').onclick = playMys;
    if (!cfg.enabled) {
      $('#mysCap').innerHTML = '<b>Мистери скоро вернётся</b>';
      $('#mysList').innerHTML = '';
      return;
    }
    try {
      mys.inv = (await api('/api/inventory')).filter((i) => i.status === 'owned' && !i.test);
    } catch (e) {
      return fail(e);
    }
    if (stale(t)) return;
    if (mys.sel && !mys.inv.some((i) => i.id === mys.sel)) mys.sel = null;
    drawMysList();
    await selectMys(mys.sel);
  }

  const mysFits = (price) => {
    const c = state.cfg.mystery;
    return price >= c.minInput && price <= c.maxInput;
  };

  function drawMysList() {
    const box = $('#mysList');
    if (!box) return;
    if (!mys.inv.length) {
      box.innerHTML = '<div class="empty">Пока нечего положить. Открой кейс, и брейнрот появится здесь<a class="btn" href="#/">К кейсам</a></div>';
      return;
    }
    // Подходящие — сначала, по цене; неподходящие (слишком дорогие или дешёвые) — тусклые в конце
    const list = [...mys.inv].sort((a, b) => (mysFits(b.item.price) - mysFits(a.item.price)) || b.item.price - a.item.price);
    box.innerHTML = `<div class="items">${list
      .map((i) => {
        const fits = mysFits(i.item.price);
        // почему нельзя положить — прямо на карточке, а не просто «тусклая»
        const why = fits ? '' : `<small class="mys-why">${i.item.price < state.cfg.mystery.minInput ? `дешевле ${fmt(state.cfg.mystery.minInput)} BG` : `дороже ${fmt(state.cfg.mystery.maxInput)} BG`}</small>`;
        return `<button class="item rar-${esc(i.item.rarity)} ${mys.sel === i.id ? 'sel' : ''} ${fits ? '' : 'dim'}" data-id="${i.id}">${ogTag(i.item)}${itemPicture(i.item)}<div class="n">${esc(nm(i.item))}</div>${price(i.item.price)}${why}</button>`;
      })
      .join('')}</div>`;
    $$('.item', box).forEach((b) => (b.onclick = () => {
      if (mys.busy) return;
      const id = Number(b.dataset.id);
      tick();
      selectMys(mys.sel === id ? null : id);
    }));
  }

  async function selectMys(id) {
    mys.sel = id || null;
    mys.info = null;
    $('#mysAfter').innerHTML = '';
    $('#mysGo').innerHTML = '<span class="mys-go-q" aria-hidden="true">?</span> Мистери';
    $('#mysStage')?.classList.remove('revealed');
    $$('#mysList .item').forEach((b) => b.classList.toggle('sel', Number(b.dataset.id) === mys.sel));
    const it = mys.inv.find((i) => i.id === mys.sel);
    showMysItem(it?.item || null);
    const slot = $('#mysSlot');
    if (slot) slot.innerHTML = it
      ? `${itemPicture(it.item)}<b>${nmi(it.item)}</b>${price(it.item.price)}`
      : '<div class="t">Твой брейнрот</div><div class="t">выбери его в списке «Твои брейнроты»</div>';
    $('#mysRange').innerHTML = '';
    $('#mysPool').innerHTML = MYS_POOL_EMPTY;
    $('#mysGo').disabled = true;
    if (!it) return;
    try {
      const info = await api('/api/mystery/info', { method: 'POST', body: { id: it.id } });
      if (mys.sel !== it.id) return;
      mys.info = info;
      if (info.ok) {
        $('#mysRange').innerHTML = `<span>Может выпасть</span> от ${price(info.min)} до ${price(info.max)}`;
        drawMysPool(info.items);
        $('#mysGo').disabled = false;
      } else {
        $('#mysRange').innerHTML = `<span class="warn-t">${esc(info.reason)}</span>`;
      }
    } catch (e) {
      fail(e);
    }
  }

  // Витрина «Что может выпасть» для выбранного брейнрота — как «Что внутри» у кейса
  function drawMysPool(items) {
    const box = $('#mysPool');
    if (!box) return;
    if (!items?.length) { box.innerHTML = ''; return; }
    // Сначала 6 самых дорогих, остальные — по кнопке, чтобы список своих брейнротов не уезжал далеко вниз
    const SHOW = 6;
    const draw = (all) => {
      const list = all ? items : items.slice(0, SHOW);
      box.innerHTML = `<div class="section-head"><h2>Что может выпасть</h2><span class="muted">${items.length} ${plural(items.length, 'брейнрот', 'брейнрота', 'брейнротов')}</span></div>
        <div class="items mys-pool">${list.map((i) => itemCard(i)).join('')}</div>
        ${items.length > SHOW ? `<button class="btn ghost small" id="mysPoolMore" style="margin-top:8px">${all ? 'Свернуть' : `Показать все ${items.length}`}</button>` : ''}`;
      const more = $('#mysPoolMore', box);
      if (more) more.onclick = () => { tick(); draw(!all); };
    };
    draw(false);
  }

  function showMysItem(item, { result = false } = {}) {
    const img = $('#mysImg');
    const core = $('#mysCore');
    if (!img) return;
    core.className = `mys-core ${item ? 'has' : ''} ${item ? 'rar-' + esc(item.rarity) : ''}`;
    if (item) {
      img.src = itemImg(item.image);
      img.classList.remove('hidden');
      $('#mysCap').innerHTML = `<b>${esc(item.name)}</b>${price(item.price)}`;
    } else {
      img.classList.add('hidden');
      img.removeAttribute('src');
      $('#mysCap').innerHTML = '<span class="muted">Выбери своего брейнрота</span>';
    }
    if (result) core.classList.add('result');
  }

  function mysHelp() {
    const m = multLabel();
    openSheet('Как работает мистери', h(`
      <div class="mys-help">
        <p>1. Выбери одного своего брейнрота и нажми «Мистери».</p>
        <p>2. Он превратится в случайного другого брейнрота стоимостью <b>от ⅓ до ${m}×</b> от своей. Например, брейнрот за 150 BG может стать брейнротом от ${fmt(Math.round(150 / (state.cfg.mystery?.mult || 3)))} до ${fmt(Math.round(150 * (state.cfg.mystery?.mult || 3)))} BG.</p>
        <p>3. Какой выпадет — решает сервер в момент нажатия, анимация лишь показывает результат.</p>
        <p>Положить можно брейнрота стоимостью ${state.cfg.mystery?.floor ? `от ${fmt(state.cfg.mystery.floor)} ` : ''}${state.cfg.mystery?.cap ? `до ${fmt(state.cfg.mystery.cap)} BG` : 'BG'}.</p>
      </div>`));
  }

  async function playMys() {
    if (mys.busy || !mys.sel || !mys.info?.ok) return;
    const fast = prefs.fast;
    const stage = $('#mysStage');
    const go = $('#mysGo');
    const inputId = mys.sel;
    mys.busy = true;
    go.disabled = true;
    $('#mysAfter').innerHTML = '';
    lockNav(true);
    sfx.unlock();
    // Зарядка начинается сразу, параллельно с запросом
    stage.classList.remove('revealed');
    stage.classList.add('charging');
    const charge = fast ? 500 : 1300;
    sfx.charge(charge / 1000);
    try { TG?.HapticFeedback?.impactOccurred('light'); } catch {}
    const t0 = performance.now();
    let r;
    try {
      r = await api('/api/mystery', { method: 'POST', body: { id: inputId, key: newKey() } });
    } catch (e) {
      stage.classList.remove('charging');
      mys.busy = false;
      lockNav(false);
      go.disabled = false;
      return fail(e);
    }
    await sleep(Math.max(0, charge - (performance.now() - t0)));
    // Перебор: картинки мелькают всё медленнее
    stage.classList.remove('charging');
    stage.classList.add('shuffling');
    const frames = [...r.shuffle];
    const steps = fast ? 9 : 22;
    const img = $('#mysImg');
    $('#mysCap').innerHTML = '<span class="mys-dots">?  ?  ?</span>';
    const gaps = Array.from({ length: steps }, (_, i) => (fast ? 40 : 55) + Math.pow(i / steps, 2.2) * (fast ? 170 : 430));
    const isOg = r.item.rarity === 'og';
    let left = gaps.reduce((a, b) => a + b, 0);
    const lead = Math.min(3000, left * 0.6);
    let built = false;
    for (let i = 0; i < steps; i++) {
      // Выпадет OG: последние ~3 секунды перебора экран трясётся всё сильнее
      if (isOg && !built && left <= lead) {
        built = true;
        ogFx.build(left / 1000, stage);
      }
      img.src = itemImg(frames[i % frames.length]);
      img.classList.remove('hidden');
      sfx.chime(i / steps);
      if (i % 3 === 0) tick();
      await sleep(gaps[i]);
      left -= gaps[i];
    }
    // Вспышка — и результат
    stage.classList.remove('shuffling');
    stage.classList.add('revealed');
    showMysItem(r.item, { result: true });
    if (isOg) ogFx.boom(stage);
    else sfx.win(r.item.rarity);
    try { TG?.HapticFeedback?.impactOccurred('heavy'); } catch {}
    // Обновляем список: старого брейнрота нет, новый — выбран
    mys.inv = mys.inv.filter((i) => i.id !== inputId);
    mys.inv.unshift({ id: r.inventoryId, status: 'owned', item: r.item });
    mys.sel = r.inventoryId;
    drawMysList();
    $('#mysRange').innerHTML = '';
    $('#mysPool').innerHTML = MYS_POOL_EMPTY;
    $('#mysAfter').innerHTML = `
      <div class="btn-row">
        <button class="btn ghost" data-a="sell">Продать за ${price(r.item.price)}</button>
        <button class="btn ghost" data-a="upgrade">Апгрейд</button>
      </div>`;
    $('[data-a=upgrade]', $('#mysAfter')).onclick = () => (location.hash = `#/upgrade?item=${r.inventoryId}`);
    $('[data-a=sell]', $('#mysAfter')).onclick = async (ev) => {
      const b = ev.currentTarget;
      if (b.disabled) return;
      b.disabled = true;
      try {
        const s = await api('/api/inventory/sell', { method: 'POST', body: { ids: [r.inventoryId], key: newKey() } });
        setBalance(s.balance);
        haptic('success');
        toast(`Продано за ${fmt(r.item.price)} BG`);
        mys.inv = mys.inv.filter((i) => i.id !== r.inventoryId);
        drawMysList();
        selectMys(null);
      } catch (e) {
        b.disabled = false;
        fail(e);
      }
    };
    mys.busy = false;
    lockNav(false);
    // Можно сразу ещё раз — уже с новым брейнротом
    try {
      const info = await api('/api/mystery/info', { method: 'POST', body: { id: r.inventoryId } });
      if (mys.sel !== r.inventoryId) return;
      mys.info = info;
      if (info.ok) {
        $('#mysRange').innerHTML = `<span>Может выпасть</span> от ${price(info.min)} до ${price(info.max)}`;
        drawMysPool(info.items);
      }
      go.disabled = !info.ok;
      go.innerHTML = info.ok ? '<span class="mys-go-q" aria-hidden="true">?</span> Ещё раз' : '<span class="mys-go-q" aria-hidden="true">?</span> Мистери';
    } catch {}
  }

  // =====================================================================
  //                               ПРОФИЛЬ
  // =====================================================================
  async function renderProfile() {
    const t = state.render;
    view.innerHTML = '<div class="skeleton"></div>';
    let me, inv, wd;
    try {
      [me, inv, wd] = await Promise.all([refreshMe(), api('/api/inventory'), api('/api/withdraw')]);
    } catch (e) {
      return fail(e);
    }
    if (stale(t)) return;
    const name = me.firstName || me.username || 'Игрок';
    view.innerHTML = `
      <div class="prof-wrap"><div class="prof-left">
      <section class="panel">
        <div class="me">
          <div class="avatar" id="bigAva"></div>
          <div class="who">
            <b>${esc(name)}</b>
            <div class="muted">${me.username ? '@' + esc(me.username) : ''}</div>
            <button class="idline" id="copyId">ID ${me.id}</button>
          </div>
        </div>
        <div class="bal-row">
          <div class="bal-big">${COIN}${fmt(me.balance)}</div>
          <button class="btn small" id="pTopup" style="width:auto;padding:0 18px">Пополнить</button>
        </div>
        <div class="stats">
          <div class="stat"><b>${me.stats.cases}</b><span>кейсов</span></div>
          <div class="stat"><b>${me.stats.upgrades}</b><span>апгрейдов</span></div>
          <div class="stat"><b>${fmt(me.stats.withdrawn)}</b><span>выведено BG</span></div>
        </div>
      </section>

      <a class="panel go-panel" href="#/referrals">
        ${svgIcon('friends')}
        <span class="grow"><b>Рефералы</b><span class="muted">Приглашай друзей и получай долю от их проигрышей</span></span>
        <span class="chev" aria-hidden="true">›</span>
      </a>

      <section class="panel promo-enter">
        <h3>Промокод</h3>
        <div class="reflink"><input id="pCode" maxlength="20" placeholder="Введи промокод" autocomplete="off" autocapitalize="characters" spellcheck="false"><button class="btn small" id="pAct">Активировать</button></div>
      </section>
      ${me.isPartner ? `<a class="panel go-panel" href="#/partner">${svgIcon('friends')}<span class="grow"><b>Кабинет партнёра</b><span class="muted">Статистика друзей, доход и твои промокоды</span></span><span class="chev" aria-hidden="true">›</span></a>` : ''}
      </div>
      <div class="prof-right">
      <div class="section-head"><h2>Инвентарь</h2>${inv.some((i) => i.status === 'owned' && !i.test) ? '<button class="link-btn" id="sellAll">Продать всё</button>' : ''}</div>
      ${inv.some(i => i.withdrawable) && !smHidden('pay') ? '<button class="btn ghost" id="bulkWithdraw">Вывести предметы</button>' : ''}
      <div id="invBox"></div>
      <div id="wdHistory"></div>
      </div></div>`;
    fillAvatar($('#bigAva'));
    const pAct = async () => {
      const code = $('#pCode').value.trim();
      if (!code) return;
      $('#pAct').disabled = true;
      try {
        const r = await api('/api/promo', { method: 'POST', body: { code } });
        haptic('success');
        if (r.type === 'coins') { setBalance(r.balance); toast(`Промокод активирован: +${fmt(r.reward)} BG`); }
        else toast('Код друга применён: бонус к этому пополнению');
        $('#pCode').value = '';
        refreshMe().catch(() => {});
      } catch (e) { fail(e); }
      $('#pAct').disabled = false;
    };
    $('#pAct').onclick = pAct;
    $('#pCode').addEventListener('keydown', (e) => { if (e.key === 'Enter') pAct(); });
    $('#pTopup').onclick = () => openDeposit();
    $('#copyId').onclick = () => copy(String(me.id), 'ID скопирован');
    const sa = $('#sellAll');
    if (sa) {
      sa.onclick = async () => {
        const owned = inv.filter((i) => i.status === 'owned' && !i.test);
        const sum = owned.reduce((a, i) => a + i.item.price, 0);
        if (!(await confirmBox(`Продать ${owned.length} брейнротов за ${fmt(sum)} BG?`, { ok: 'Продать' }))) return;
        try {
          const r = await api('/api/inventory/sell-all', { method: 'POST', body: { key: newKey() } });
          setBalance(r.balance);
          toast(`Продано за ${fmt(r.total)} BG`);
          renderProfile();
        } catch (e) {
          fail(e);
        }
      };
    }
    drawInventory(inv);
    drawWdHistory(wd);
    if ($('#bulkWithdraw')) $('#bulkWithdraw').onclick = () => withdrawSheet(inv);
    // Пока что-то на выводе — обновляем статусы сами
    if (inv.some((i) => i.withdraw)) {
      every(15000, async () => {
        try {
          const fresh = await api('/api/inventory');
          if (!stale(t)) drawInventory(fresh);
        } catch {}
      });
    }
  }

  // =====================================================================
  //                               РЕФЕРАЛЫ
  // =====================================================================
  const signed = (n) => (n > 0 ? '+' : n < 0 ? '−' : '') + fmt(Math.abs(n));
  // «в пятницу, 16 октября, в 17:00 МСК» и «Каждую пятницу в 17:00 МСК»
  const WEEKDAY = {
    понедельник: ['в понедельник', 'Каждый понедельник'],
    вторник: ['во вторник', 'Каждый вторник'],
    среда: ['в среду', 'Каждую среду'],
    четверг: ['в четверг', 'Каждый четверг'],
    пятница: ['в пятницу', 'Каждую пятницу'],
    суббота: ['в субботу', 'Каждую субботу'],
    воскресенье: ['в воскресенье', 'Каждое воскресенье'],
  };
  function refHelp() {
    openSheet('Реферальная статистика', h('<p>Код, ссылка, баланс и доход задаются во вкладке «Рефералы» в админке.</p>'));
  }

  async function renderReferrals() {
    const t = state.render;
    view.innerHTML = '<div class="skeleton"></div>';
    let r;
    try {
      r = await api('/api/referrals');
    } catch (e) {
      return fail(e);
    }
    if (stale(t)) return;
    const pre = r.preliminary;
    const neg = r.refBalance < 0;
    view.innerHTML = `
      <h1 class="page-title">Рефералы</h1>

      <section class="panel ref-code">
        <span class="muted">Твой код</span>
        <button class="ref-code-big" id="copyCode" aria-label="Скопировать код">${esc(r.code)}</button>
        <p class="hint">Бонус другу <b>+${fmt(r.bonusPercent)}%</b> · Твой процент <b>${fmt(r.percent)}%</b></p>
        ${r.link ? `<div class="reflink"><input id="refLink" readonly value="${esc(r.link)}"><button class="btn small" id="copyRef">Копировать</button></div>
        <button class="btn ghost small" id="shareRef" style="margin-top:8px">Отправить ссылку друзьям</button>` : ''}
        ${r.caseLink ? '<button class="btn ghost small" id="copyRefCase">Скопировать ссылку на реферальный кейс</button>' : ''}
        ${!r.isPartner && r.partnerContact ? '<button class="btn ghost small" id="howPartner" style="margin-top:8px">Как стать партнёром?</button>' : ''}
        ${r.isPartner ? '<a class="btn small" href="#/partner" style="margin-top:8px">Кабинет партнёра</a>' : ''}
      </section>

      <section class="ref-income">
        <div class="ref-income-head">
          <span>Предварительный доход</span>
          <button class="help" id="refHelp" aria-label="Как считается доход">?</button>
        </div>
        <div class="ref-income-sum ${pre < 0 ? 'neg' : ''}">${COIN}${signed(pre)}</div>
        <span class="ref-income-when">Задаётся в админке</span>
      </section>

      <section class="panel">
        <span class="muted">Реферальный баланс</span>
        <div class="bal-big ${neg ? 'neg' : ''}">${COIN}${neg ? signed(r.refBalance) : fmt(r.refBalance)}</div>
        <button class="btn" id="refTransfer" ${r.refBalance > 0 ? '' : 'disabled'}>Перевести на баланс</button>
        <div class="stats two">
          <div class="stat"><b>${r.count}</b><span>${plural(r.count, 'друг', 'друга', 'друзей')}</span></div>
          <div class="stat"><b>${fmt(r.earned)}</b><span>BG заработано</span></div>
        </div>
      </section>

      <h2>Друзья</h2>
      ${r.referrals.length
        ? `<div class="panel ref-list">${r.referrals.map((f) => `<div class="line"><div class="grow"><b>${esc(f.name)}</b><span class="muted">с ${new Date(f.joinedAt).toLocaleDateString('ru-RU')}</span></div>${price(f.earned)}</div>`).join('')}</div>`
        : '<div class="empty">Список друзей пуст</div>'}

      ${r.history.length ? `<h2>История</h2><div class="panel ref-list">${r.history.map((x) => `<div class="line"><div class="grow"><b>${x.kind === 'week' ? 'Доход за неделю' : x.kind === 'transfer' ? 'Перевод на баланс' : 'Корректировка'}</b><span class="muted">${new Date(x.at).toLocaleString('ru-RU', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' })}</span></div><span class="price ${x.amount < 0 ? 'neg' : ''}">${COIN}${signed(x.amount)}</span></div>`).join('')}</div>` : ''}`;

    $('#refTransfer').onclick = async event => {
      const button = event.currentTarget;
      button.disabled = true;
      try {
        const result = await api('/api/referrals/transfer', { method: 'POST', body: { key: newKey() } });
        setBalance(result.balance);
        haptic('success');
        toast(`Переведено на баланс: ${fmt(result.transferred)} BG`);
        if (!stale(t)) renderReferrals();
      } catch (error) {
        fail(error);
        button.disabled = false;
      }
    };
    const caseLink = $('#copyRefCase');
    if (caseLink) caseLink.onclick = () => copy(r.caseLink, 'Ссылка на реферальный кейс скопирована');
    $('#refHelp').onclick = () => refHelp(r);
    if ($('#howPartner')) $('#howPartner').onclick = () => partnerHow(r.partnerContact);
    $('#copyCode').onclick = () => copy(r.code, 'Код скопирован');
    if (r.link) {
      $('#copyRef').onclick = () => copy(r.link, 'Ссылка скопирована');
      $('#shareRef').onclick = () => {
        const url = `https://t.me/share/url?url=${encodeURIComponent(r.link)}&text=${encodeURIComponent(`Залетай в Brainrot Grader: с моим кодом ${r.code} +${fmt(r.bonusPercent)}% к пополнению`)}`;
        try { TG?.openTelegramLink ? TG.openTelegramLink(url) : window.open(url, '_blank'); } catch { window.open(url, '_blank'); }
      };
    }
  }

  function partnerHow(contact) {
    const nick = String(contact).replace(/^@/, '');
    const body = h(`
      <div class="partner-how">
        <p>Партнёры получают повышенный процент с друзей и могут создавать свои промокоды на монеты.</p>
        <p><b>Чтобы стать партнёром:</b></p>
        <ol>
          <li>Напиши в личные сообщения <b>@${esc(nick)}</b></li>
          <li>Пришли ссылку на свой <b>TikTok</b></li>
          <li>И ссылки на свои <b>Telegram-каналы</b></li>
        </ol>
        <p class="muted">Мы посмотрим твои площадки и ответим в Telegram.</p>
        <button class="btn" id="partnerWrite">Написать @${esc(nick)}</button>
      </div>`);
    openSheet('Как стать партнёром', body);
    $('#partnerWrite', body).onclick = () => {
      const url = `https://t.me/${encodeURIComponent(nick)}`;
      try { TG?.openTelegramLink ? TG.openTelegramLink(url) : window.open(url, '_blank'); } catch { window.open(url, '_blank'); }
    };
  }

  // =====================================================================
  //                         СЕРИЯ ЗАХОДОВ
  // =====================================================================
  // Зелёный пиксельный огонёк с «BG» внутри. off — серый (серии нет)
  function streakFlame(px, { off = false, bg = true } = {}) {
    const rows = ['....11....', '...121....', '...1221...', '..12221.1.', '.1223221..', '.12233221.', '1223333221', '1233443321', '1234444321', '.12344321.', '..123321..', '...1111...'];
    const col = off ? { 1: '#2a332f', 2: '#46524c', 3: '#66746d', 4: '#8b9c94' } : { 1: '#0b5a30', 2: '#1fbf6a', 3: '#34e08a', 4: '#c9ffe2' };
    let r = '';
    rows.forEach((row, y) => [...row].forEach((ch, x) => { if (col[ch]) r += `<rect x="${x}" y="${y}" width="1" height="1" fill="${col[ch]}"/>`; }));
    // «BG» поверх пламени — пиксельным шрифтом сайта
    const t = bg && px >= 34 ? `<text x="5" y="9.6" text-anchor="middle" font-family="Pixelify Sans, monospace" font-weight="700" font-size="3.4" fill="${off ? '#1b211f' : '#04331a'}" letter-spacing="-0.1">BG</text>` : '';
    return `<svg class="s-flame${off ? ' off' : ''}" width="${px}" height="${Math.round(px * 1.2)}" viewBox="0 0 10 12" shape-rendering="crispEdges" aria-hidden="true">${r}${t}</svg>`;
  }

  // Раз за сессию на странице кабинета: размеры окна и блоков — в логи сервера (ищем, почему у кого-то узко)
  function sendDiag() {
    try {
      if (sessionStorage.getItem('bg_diag')) return;
      sessionStorage.setItem('bg_diag', '1');
    } catch {}
    const w = (el) => (el ? Math.round(el.getBoundingClientRect().width) : -1);
    const v = $('#view');
    const cs = v ? getComputedStyle(v) : null;
    const pm = v?.parentElement ? getComputedStyle(v.parentElement) : null;
    api('/api/diag', { method: 'POST', body: {
      page: v?.dataset.page || '', iw: innerWidth, ih: innerHeight, dpr: devicePixelRatio, cw: document.documentElement.clientWidth,
      view: w(v), main: w(v?.parentElement), grid: w($('.pc-grid')), viewDisplay: cs?.display, viewMax: cs?.maxWidth, viewPad: cs?.paddingLeft + ' ' + cs?.paddingRight,
      viewMargin: cs?.marginLeft + ' ' + cs?.marginRight, mainDisplay: pm?.display, mainPad: pm?.paddingLeft + ' ' + pm?.paddingRight, mainMargin: pm?.marginLeft,
      build: document.querySelector('meta[name="bg-build"]')?.content || 'нет', css: [...document.styleSheets].map((x) => x.href || '').join(' ').slice(0, 200),
      tg: TG?.platform + ' ' + TG?.version, ua: navigator.userAgent,
    } }).catch(() => {});
  }

  async function streakCheckin() {
    if (state.guideActive || ownerDialog?.open || adminHost?.open) return;
    try {
      const r = await api('/api/streak/checkin', { method: 'POST', body: {} });
      state.streak = r;
      drawStreakPill();
      if (!state.locked && !ownerDialog?.open && !adminHost?.open && r.enabled && r.fresh && r.pending.some((p) => !p.claimed)) openStreak();
    } catch {}
  }
  function drawStreakPill() {
    const el = $('#streakPill');
    const r = state.streak;
    if (!el) return;
    if (!r?.enabled) return el.classList.add('hidden');
    el.classList.remove('hidden');
    el.classList.toggle('has-reward', r.pending.some((p) => !p.claimed));
    el.innerHTML = `${streakFlame(16, { off: !r.count, bg: false })}<b>${r.count}</b>`;
    el.onclick = async () => { await streakCheckin(); openStreak(); };
  }

  function streakRewardIcon(t) {
    if (t.kind === 'coins') return `<img class="s-ico" src="/img/coin.webp" alt="">`;
    return `<img class="s-ico${t.kind === 'case' ? ' case' : ''}" src="${itemImg(t.image)}" alt="">`;
  }
  const streakRewardLabel = (t) => (t.kind === 'coins' ? `${fmt(t.amount)} BG` : t.kind === 'case' ? 'Кейс' : esc(t.name));

  function openStreak() {
    const r = state.streak;
    if (!r?.enabled) return;
    const n = r.count;
    const from = Math.max(1, Math.min(n - 3, r.days - 6));
    const win = r.track.slice(from - 1, from + 6);
    const big = r.track.filter((t) => t.kind !== 'coins' && t.day >= Math.max(1,n-6) && t.day <= n+60);
    const pending = r.pending.filter((p) => !p.claimed).sort((a, b) => b.day - a.day);
    const body = h(`<div class="streak-sheet">
      <div class="s-head">${streakFlame(78)}<div class="s-num">${n}</div><div class="s-lbl">${plural(n, 'день', 'дня', 'дней')} подряд</div>
        ${r.broken ? '<p class="s-sub warn-t">Серия прервалась — пропустил день. Начинаем заново</p>' : `<p class="s-sub">Заходи каждый день и забирай награды. ${r.resetOnMiss ? 'Пропустишь день — серия начнётся сначала.' : 'При пропуске дня прогресс сохраняется.'} Рекорд: ${r.best}</p>`}</div>
      <div class="s-week">${win.map((t) => `<div class="s-day ${t.day < n ? 'done' : t.day === n ? 'today' : ''} ${t.kind !== 'coins' ? 'big' : ''}">
        ${t.day === n ? '<span class="s-tag">СЕГОДНЯ</span>' : ''}<span class="s-dn">День ${t.day}</span>
        <div class="s-ic">${t.day < n ? '✓' : streakRewardIcon(t)}</div><div class="s-rw">${COIN}${fmt(t.kind === 'coins' ? t.amount : t.price)}</div></div>`).join('')}</div>
      <div id="sClaim"></div>
      ${big.length ? '<h3 class="s-h">Большие награды</h3>' : ''}
      <div class="s-big">${big.map((t) => `<div class="s-bigrow ${t.day <= n ? 'past' : ''}"><span class="s-bd">День ${t.day}</span>${streakRewardIcon(t)}<div class="grow"><b>${t.kind === 'case' ? 'Кейс «' + esc(t.name) + '»' : esc(t.name)}</b><span class="muted">${price(t.price)} · награда за вход</span></div></div>`).join('')}</div>
      <p class="hint">Новый день начинается в 00:00 по Москве. На получение каждой награды есть до 24 часов. После последнего дня список наград повторяется, а серия продолжает расти.</p>
    </div>`);
    const s = openSheet('Серия заходов', body);
    const claims = $('#sClaim', body);
    if (!pending.length) claims.innerHTML = '<div class="s-next">Возвращайся завтра за новой наградой 🔥</div>';
    for (const reward of pending) {
      const box = document.createElement('div');
      box.className = 's-claim';
      claims.append(box);
      drawStreakClaim(reward, s, box, pending.length > 1);
    }
  }

  function drawStreakClaim(p, sheet, box, labeled) {
    const left = Math.max(0, new Date(p.expiresAt) - Date.now());
    const what = p.kind === 'coins' ? `${fmt(p.amount)} BG` : p.kind === 'case' ? `кейс «${esc(p.name)}»` : `«${esc(p.name)}»`;
    const tag = labeled ? `<div class="s-day">Награда дня ${p.day}</div>` : '';
    if (p.canClaim) {
      box.innerHTML = `${tag}<button class="btn s-btn" data-claim-streak>Забрать ${what}</button><p class="hint center">Осталось ${hms(left)}</p>`;
    } else {
      box.innerHTML = `${tag}<div class="s-need">Чтобы забрать ${what}, пополни баланс от <b>${fmt(p.need)} BG</b> — пополнено ${fmt(p.deposited)} BG. Осталось ${hms(left)}</div>
        <div class="btn-row"><button class="btn s-btn" data-streak-deposit>Пополнить</button><button class="btn ghost" data-streak-check>Я пополнил — проверить</button></div>`;
      $('[data-streak-deposit]', box).onclick = () => { sheet.close(); openDeposit(); };
      $('[data-streak-check]', box).onclick = async () => { await streakCheckin(); sheet.close(); openStreak(); };
      return;
    }
    $('[data-claim-streak]', box).onclick = async (ev) => {
      const button = ev.currentTarget;
      button.disabled = true;
      try {
        const res = await api('/api/streak/claim', { method: 'POST', body: { id: p.id, key: newKey() } });
        setBalance(res.balance);
        haptic('success');
        sfx.win?.(res.item?.rarity || 'rare');
        p.claimed = true;
        state.streak.pending = state.streak.pending.filter((x) => x.id !== p.id);
        drawStreakPill();
        box.innerHTML = res.kind === 'coins'
          ? `<div class="s-got">${streakFlame(40)}<b>+${fmt(res.amount)} BG</b><span class="muted">${res.fromCase ? 'выпало из наградного кейса · ' : ''}уже на балансе</span></div>`
          : `<div class="s-got item rar-${esc(res.item.rarity)}">${itemPicture(res.item)}<b>${esc(res.item.name)}</b>${price(res.item.price)}<span class="muted">${res.fromCase ? 'выпал из наградного кейса · ' : ''}уже в инвентаре. Вывести нельзя — можно продать, апгрейд или мистери</span></div>`;
      } catch (e) {
        fail(e);
        if (e.code === 'need_deposit') { await streakCheckin(); }
        button.disabled = false;
      }
    };
  }

  // =====================================================================
  //                          КАБИНЕТ ПАРТНЁРА
  // =====================================================================
  // =====================================================================
  //                         ВОПРОСЫ (FAQ)
  // =====================================================================
  // Цифры — из текущих настроек сайта, поэтому ответы не устаревают. #/faq?q=withdraw — открыть нужный вопрос
  function faqData() { return [{group:'Кейсы',items:[{id:'cases',q:'Как открыть кейс?',a:'<p>Выбери кейс и количество открытий. Полученные предметы появятся в инвентаре — их можно продать или использовать в играх.</p>'}]}];
    const c = state.cfg || {};
    const f = c.faq || {};
    const list = [
      { group: 'Пополнение', items: [
        { id: 'deposit', q: 'Как пополнить баланс?', a: `<p><b>Звёздами Telegram:</b> 1 ⭐ = ${fmt(c.starsRate)} BG, от ${fmt(c.starsMin)} звёзд.</p><p><b>Брейнротами из Steal a Brainrot:</b> создаёшь заявку — бот покажет ник нашего аккаунта, и у тебя ${fmt(f.depositWindow || 10)} мин, чтобы отправить трейд. Минимум — ${fmt(c.depositMinTotal)} BG за заявку, брейнроты от ${fmt(c.depositItemMin)} BG.</p>` },
        { id: 'friend', q: 'Что такое код друга?', a: `<p>Код друга даёт <b>+${fmt(c.refBonusPercent)}%</b> к каждому пополнению, где ты его ввёл. Привязать можно только один код.</p><p>Промокод с главной — разовый бонус к пополнению, он меняется каждые несколько часов.</p>` },
      ] },
      { group: 'Вывод', items: [
        { id: 'withdraw', q: 'Когда проходят выводы?', a: `<p>Каждые 2 дня, ${esc(c.withdrawWindow || '')}. Ставишь брейнрота на вывод из инвентаря — когда подойдёт очередь, бот напишет в Telegram. Зайди в игру за ${fmt(f.callMinutes || 10)} мин и нажми «Я в игре».</p>` },
        { id: 'withdraw-rules', q: 'Какие условия вывода?', a: `<p>Брейнрот от <b>${fmt(c.withdrawMin)} BG</b>.${c.withdrawNeed ? ` И за последние ${fmt(c.withdrawNeed.hours)} ч нужно пополнить баланс от <b>${fmt(c.withdrawNeed.min)} BG</b> — звёздами или брейнротами.` : ''}${c.withdrawBig ? ` Крупные выводы (от <b>${fmt(c.withdrawBig.from)} BG</b>) обрабатываются <b>до ${c.withdrawBig.days} дней</b>.` : ''}</p>` },
        { id: 'no-withdraw', q: 'Почему брейнрота нельзя вывести?', a: '<p>Купленных за баланс и полученных в награду за серию вывести нельзя — у них плашка «куплен» или «награда». Их можно продать, поставить в апгрейд или сыграть в мистери: то, что выиграешь, выводится как обычно.</p>' },
        { id: 'no-stock', q: 'Что если брейнрота нет на складе?', a: '<p>Предложим замену прямо сейчас или подождать — как только брейнрот появится у нас, вывод встанет в очередь и бот напишет.</p>' },
      ] },
      { group: 'Кейсы', items: [
        { id: 'odds', q: 'Какие шансы в кейсах?', a: '<p>В «Что внутри» видно всё, что может выпасть, — от дорогих к дешёвым. Что выпало, решает сервер в момент открытия, лента только показывает результат.</p>' },
        { id: 'free', q: 'Как открыть бесплатный кейс?', a: `<p>Подпишись на наш канал или добавь тег в имя в Telegram — условие написано на странице кейса. Открывать можно раз в ${fmt(f.freeHours || 24)} ч.</p>` },
      ] },
      { group: 'Апгрейдер', items: [
        ...(f.gold ? [{ id: 'gold', q: 'Что такое золото?', a: `<p>Иногда в середине зелёной зоны появляется золотая полоса — её размер на круге и есть шанс попасть в неё. Попал — вместо цели получаешь брейнрота примерно в <b>2 раза дороже</b>.</p>${f.gold.max >= 4 ? `<p>Дальше круг сам крутится ещё раз: ${fmt(f.gold.step)}% на ×4${f.gold.max >= 8 ? `, потом на ×8 и так далее (до ×${fmt(f.gold.max)})` : ''}. Не повезло — остаётся то, до чего дошёл, ты ничего не теряешь.</p>` : ''}` }] : []),
      ] },
      ...(c.dice?.enabled ? [{ group: 'Колор Дайс', items: [
        { id: 'dice', q: 'Как работает Колор Дайс?', a: `<p>Ставишь до ${fmt(c.dice.maxItems)} своих брейнротов и выбираешь цвет — бросаются 4 кубика, на каждом 6 цветов. Если выпало ${c.dice.table.filter((r) => r.mult > 0).map((r) => `${r.hits} ${plural(r.hits, 'кубик', 'кубика', 'кубиков')} твоего цвета — ×${fmt(r.mult)}`).join(', ')}: брейнроты остаются у тебя, и к каждому добавляются такие же. Проиграл — брейнроты сгорают.${c.dice.rainbow ? ` А если в броске выпал <b>разноцветный кубик</b> — сразу <b>×${fmt(c.dice.rainbow.mult)}</b>.` : ''} Результат определяет сервер.</p>` },
      ] }] : []),
      ...(c.mystery?.enabled ? [{ group: 'Мистери', items: [
        { id: 'mystery', q: 'Как работает мистери?', a: `<p>Кладёшь своего брейнрота — получаешь случайного другого: дешевле или дороже, от ⅓ до ×${fmt(c.mystery.mult)} его цены.</p>` },
      ] }] : []),
      ...(f.streak ? [{ group: 'Серия заходов', items: [
        { id: 'streak', q: 'Что такое серия заходов?', a: '<p>Заходи каждый день — огонёк в шапке растёт, и за дни подряд даются награды. Пропустил день — серия начинается заново. Каждую награду можно забрать в течение 24 часов после входа.</p>' },
      ] }] : []),
    ];
    return list.filter((g) => g.items.length);
  }
  function renderFaq(qs) {
    const data = faqData();
    const open = qs.get('q');
    view.innerHTML = `
      <div class="faq">
        <h1>Вопросы</h1>
        <input class="faq-search" id="faqQ" placeholder="Поиск по вопросам" autocomplete="off">
        <div id="faqList">${data.map((g) => `
          <section class="faq-group" data-g>
            <h2>${esc(g.group)}</h2>
            ${g.items.map((it) => `<details class="faq-item" id="faq-${it.id}" ${it.id === open ? 'open' : ''}><summary>${esc(it.q)}</summary><div class="faq-a">${it.a}</div></details>`).join('')}
          </section>`).join('')}
        </div>
        <div class="empty hidden" id="faqNone">Ничего не нашлось</div>
      </div>`;
    if (open) setTimeout(() => $('#faq-' + CSS.escape(open))?.scrollIntoView({ block: 'center' }), 50);
    $('#faqQ').oninput = (e) => {
      const v = e.target.value.trim().toLowerCase();
      let any = false;
      $$('.faq-group').forEach((g) => {
        let shown = 0;
        $$('.faq-item', g).forEach((d) => {
          const hit = !v || d.textContent.toLowerCase().includes(v);
          d.classList.toggle('hidden', !hit);
          if (hit) shown++;
          if (v && hit) d.open = true;
        });
        g.classList.toggle('hidden', !shown);
        any ||= shown > 0;
      });
      $('#faqNone').classList.toggle('hidden', any);
    };
  }

  async function renderPartner() {
    const t = state.render;
    view.innerHTML = '<div class="skeleton"></div>';
    let r;
    try { r = await api('/api/partner'); } catch (e) {
      if (e.code === 'not_partner') { location.hash = '#/referrals'; return; }
      return fail(e);
    }
    if (stale(t)) return;
    const max = Math.max(1, ...r.days.map((d) => Math.max(d.deposits, d.lost)));
    const dd = (d) => new Date(d).toLocaleDateString('ru-RU', { day: '2-digit', month: '2-digit' });
    view.innerHTML = `
      <a class="back" href="#/referrals">‹ Рефералы</a>
      <h1 class="page-title">Кабинет партнёра</h1>
      <div class="pc-grid">
        <div class="pc-stat"><span>Твой процент</span><b>${fmt(r.percent)}%</b><small>от проигрышей друзей</small></div>
        <div class="pc-stat accent"><span>Предварительный доход</span><b>${COIN}${signed(r.preliminary)}</b><small>задаётся в админке</small></div>
        <div class="pc-stat"><span>Реферальный баланс</span><b>${COIN}${fmt(r.refBalance)}</b><small>заработано всего ${fmt(r.earned)} BG</small></div>
        <div class="pc-stat"><span>Друзей</span><b>${fmt(r.friends)}</b><small>+${fmt(r.friendsDay)} за сутки · заходили ${fmt(r.activeDay)}</small></div>
        <div class="pc-stat"><span>Пополнили</span><b>${fmt(r.payers)}</b><small>из ${fmt(r.friends)} друзей</small></div>
        <div class="pc-stat"><span>Друзья пополнили на</span><b>${COIN}${fmt(r.deposits)}</b><small>за всё время</small></div>
      </div>

      <section class="panel">
        <div class="section-head" style="margin-top:0"><h3 style="margin:0">14 дней</h3><span class="muted"><i class="lg dep"></i> пополнили · <i class="lg lost"></i> проиграли</span></div>
        <div class="pc-chart">${r.days.map((d) => `<div class="pc-day" title="${dd(d.day)}: +${d.joined} друзей, пополнили ${fmt(d.deposits)} BG, проиграли ${fmt(d.lost)} BG">
          <div class="pc-bars"><i class="dep" style="height:${Math.round((Math.max(0, d.deposits) / max) * 100)}%"></i><i class="lost" style="height:${Math.round((Math.max(0, d.lost) / max) * 100)}%"></i></div>
          <span class="pc-j">${d.joined ? '+' + d.joined : ''}</span><span class="pc-d">${new Date(d.day).getDate()}</span></div>`).join('')}</div>
        <p class="hint">Цифра над датой — сколько друзей пришло в этот день. Показатели задаются в админке.</p>
      </section>

      <section class="panel ref-code">
        <span class="muted">Твой код и ссылка</span>
        <button class="ref-code-big" id="pcCode">${esc(r.code)}</button>
        <p class="hint">Бонус другу <b>+${fmt(r.bonusPercent)}%</b></p>
        ${r.link ? `<div class="reflink"><input readonly value="${esc(r.link)}"><button class="btn small" id="pcLink">Копировать</button></div>` : ''}
      </section>

      <section class="panel" id="partnerBox"><h3>Мои промокоды</h3><div class="skeleton" style="height:60px"></div></section>`;
    $('#pcCode').onclick = () => copy(r.code, 'Код скопирован');
    if ($('#pcLink')) $('#pcLink').onclick = () => copy(r.link, 'Ссылка скопирована');
    drawPartnerPromos();
  }

  // Партнёр: создание своих промокодов на монеты
  async function drawPartnerPromos() {
    const box = $('#partnerBox');
    if (!box) return;
    let d;
    try { d = await api('/api/promos'); } catch (e) { return fail(e); }
    if (!box.isConnected) return;
    const L = d.limits;
    // коды скрыты, пока не нажмёшь «Показать» — чтобы случайно не засветить на стриме
    const show = !!state.showCodes;
    const mask = (c) => (show ? esc(c) : '•'.repeat(Math.min(10, c.length)));
    box.innerHTML = `
      <div class="section-head" style="margin-top:0"><h3 style="margin:0">Мои промокоды</h3><button class="link-btn" id="ppShow">${show ? '🙈 Скрыть коды' : '👁 Показать коды'}</button></div>
      <p class="hint" style="margin-top:0">Ты партнёр: можешь создать промокод на монеты для своих подписчиков. Каждый игрок активирует его только один раз.</p>
      <label class="field"><span>Промокод (5–20 латинских букв или цифр)</span><input id="ppCode" maxlength="20" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="Например, VLADTV50"></label>
      <div class="btn-row" style="gap:8px">
        <label class="field" style="flex:1"><span>Активаций</span><input id="ppUses" type="number" inputmode="numeric" min="1" max="${L.maxUses}" value="10"></label>
        <label class="field" style="flex:1"><span>BG за активацию</span><input id="ppReward" type="number" inputmode="decimal" min="${L.minReward}" max="${L.maxReward}" value="5"></label>
      </div>
      <button class="btn" id="ppCreate" style="margin-top:12px"></button>
      <div id="ppList" style="margin-top:12px">${d.promos.length ? d.promos.map((p) => `
        <div class="line"><div class="grow"><b class="pp-code">${mask(p.code)}</b><span class="muted">${fmt(p.reward)} BG × ${p.maxUses} · использовано ${p.uses} из ${p.maxUses}${p.status === 'used_up' ? ' · закончился' : ''}</span></div>
        ${p.status === 'active' ? `<button class="link-btn" data-pdel="${p.id}" data-code="${show ? esc(p.code) : 'этот'}">Удалить</button>` : ''}</div>`).join('') : '<p class="hint">Промокодов пока нет</p>'}</div>`;
    $('#ppCreate').textContent = 'Создать промокод';
    $('#ppShow').onclick = () => { state.showCodes = !state.showCodes; drawPartnerPromos(); };
    $('#ppCreate').onclick = async (ev) => {
      const btn = ev.currentTarget;
      if (btn.disabled) return; // уже создаём — повторные нажатия игнорируем
      const code = $('#ppCode').value.trim().toUpperCase();
      if (!/^[A-Z0-9]{5,20}$/.test(code)) return toast('Промокод: 5–20 латинских букв или цифр', 'err');
      const uses = Math.floor(Number($('#ppUses').value));
      const reward = Number($('#ppReward').value);
      if (!(uses >= 1)) return toast('Укажи количество активаций', 'err');
      if (!(reward > 0)) return toast('Укажи, сколько монет даёт одна активация', 'err');
      btn.disabled = true;
      try {
        const ok = await confirmBox(
          `Создать промокод ${code}: ${uses} активаций по ${fmt(reward)} BG?`,
          { ok: 'Создать' },
        );
        if (!ok) return;
        const r = await api('/api/promos', { method: 'POST', body: { code, uses, reward, key: newKey() } });
        setBalance(r.balance);
        haptic('success');
        toast(`Промокод ${r.promo.code} создан`);
        drawPartnerPromos();
      } catch (e) {
        fail(e);
      } finally {
        btn.disabled = false;
      }
    };
    $$('[data-pdel]', box).forEach((b) => (b.onclick = async () => {
      if (b.disabled) return;
      b.disabled = true;
      try {
        const ok = await confirmBox(
          `Удалить промокод ${b.dataset.code}?`,
          { ok: 'Удалить' },
        );
        if (!ok) return;
        const r = await api(`/api/promos/${b.dataset.pdel}/delete`, { method: 'POST', body: {} });
        setBalance(r.balance);
        toast('Промокод удалён');
        drawPartnerPromos();
      } catch (e) {
        fail(e);
        drawPartnerPromos();
      } finally {
        b.disabled = false;
      }
    }));
  }

  // Тестовые брейнроты (только у админов): открыты на тест-деньги, вне статистики, вывести нельзя
  const testTag = '';
  function drawInventory(inv) {
    state.inv = inv;
    const box = $('#invBox');
    if (!box) return;
    if (!inv.length) {
      box.innerHTML = '<div class="empty">Здесь будут твои брейнроты<a class="btn" href="#/">Открыть кейс</a></div>';
      return;
    }
    box.innerHTML = `<div class="items">${inv
      .map((i) => {
        const w = i.withdraw;
        const layer = w?.status === 'queued'
          ? `<div class="wd-layer"><div class="spinner"></div>На выводе<button class="wd-cancel" data-cancel="${w.id}" aria-label="Отменить вывод">×</button></div>`
          : '';
        // div, а не button: внутри есть свои кнопки (отмена вывода, «Я в игре»)
        return `<div class="item rar-${esc(i.item.rarity)} ${w ? 'withdrawing' : ''} ${i.test ? 'is-test' : ''}" role="button" tabindex="0" data-id="${i.id}">${ogTag(i.item)}${i.test ? testTag : ''}${itemPicture(i.item)}<div class="n">${esc(nm(i.item))}</div>${price(i.item.price)}${layer}</div>`;
      })
      .join('')}</div>`;
    $$('.item', box).forEach((b) => {
      b.onclick = (ev) => {
        const cancelId = ev.target.closest('[data-cancel]')?.dataset.cancel;
        if (cancelId) return cancelWithdraw(Number(cancelId));
        const it = inv.find((x) => x.id === Number(b.dataset.id));
        if (it && it.status === 'owned') itemActions(it);
      };
    });
  }

  function drawWdHistory(wd) {
    const box = $('#wdHistory');
    const done = wd.requests.slice(0, 10);
    if (!box || !done.length) return;
    const label = { queued: 'На выводе', completed: 'Выведен', cancelled: 'Отменён', rejected: 'Отклонён' };
    box.innerHTML = `<div class="section-head"><h2>История выводов</h2></div>${done
      .map((r) => `<div class="line">${itemPicture(r.item)}<div class="grow"><b>${esc(r.item.name)}</b><span class="muted">${r.status === 'queued' && r.mode === 'wait' ? 'Ожидание предмета' : label[r.status] || r.status}${r.slot ? ' · ' + withdrawalTime(r.slot) : ''}${r.note ? ': ' + esc(r.note) : ''}</span>${r.status === 'queued' && r.exchange ? `<span class="muted">Замена: ${r.exchange.qty} × ${nmi(r.exchange.item)}${r.exchange.change ? ' + ' + fmt(r.exchange.change) + ' BG' : ''}</span>` : ''}</div>${price(r.item.price)}</div>`)
      .join('')}`;
  }

  function itemActions(it) {
    const canWithdraw = state.cfg.withdrawEnabled && it.withdrawable;
    const dx = state.cfg.dragonExchange;
    const canExchange = dx && !it.test && !it.item.customSession && !it.item.coins &&
      !['shop', 'pass', 'streak'].includes(it.source) && it.item.rarity !== 'og' &&
      it.item.id !== dx.dragon.id && it.item.price >= dx.from;
    const dragons = canExchange ? Math.floor(Math.round(it.item.price * 100) / Math.round(dx.dragon.price * 100)) : 0;
    const change = dragons ? (Math.round(it.item.price * 100) - dragons * Math.round(dx.dragon.price * 100)) / 100 : 0;
    const body = h(`
      <div>
        <div class="result-card rar-${esc(it.item.rarity)}" ${it.item.rarity === 'og' ? '' : 'style="box-shadow:none;border-color:var(--ridge-2)"'}>${ogTag(it.item)}
          ${itemPicture(it.item, true)}<b>${nmi(it.item)}</b>${price(it.item.price)}
        </div>
        <button class="btn" data-a="withdraw" ${canWithdraw ? '' : 'disabled'}>Вывести в Roblox</button>
        ${it.source === 'pass' ? '<p class="hint center">Награду Grader Pass можно продать или поставить в игре.</p>' : ''}
        ${dragons > 0 && dragons <= 1000 ? `<button class="btn ghost" data-a="dragons" style="margin-top:8px">🐉 Разменять на ${dragons} × ${esc(dx.dragon.name)}${change ? ` + ${fmt(change)} BG` : ''}</button>` : ''}
        <div class="btn-row" style="margin-top:8px">
          <button class="btn ghost" data-a="sell">Продать за ${price(it.item.price)}</button>
          <button class="btn ghost" data-a="upgrade">Апгрейд</button>
        </div>
      </div>`);
    const s = openSheet('Брейнрот', body);
    $('[data-a=sell]', body).onclick = async (ev) => {
      ev = { currentTarget: ev.currentTarget }; // после await у события пропадает currentTarget
      ev.currentTarget.disabled = true;
      try {
        const r = await api('/api/inventory/sell', { method: 'POST', body: { ids: [it.id], key: newKey() } });
        setBalance(r.balance);
        if (r.test) state.me.testBalance = r.testBalance;
        toast(r.test ? `Продано за ${fmt(r.total)} BG` : `Продано за ${fmt(r.total)} BG`);
        s.close();
        renderProfile();
      } catch (e) {
        ev.currentTarget.disabled = false;
        fail(e);
      }
    };
    $('[data-a=upgrade]', body).onclick = () => {
      s.close();
      location.hash = `#/upgrade?item=${it.id}`;
    };
    const exchange = $('[data-a=dragons]', body);
    if (exchange) exchange.onclick = async () => {
      const confirmed = await confirmBox(`Разменять «${it.item.name}» на ${dragons} × ${dx.dragon.name}${change ? ` и ${fmt(change)} BG` : ''}?`, { ok: 'Разменять', cancel: 'Отмена' });
      if (!confirmed) return;
      exchange.disabled = true;
      try {
        const result = await api('/api/inventory/exchange-dragons', { method: 'POST', body: { ids: [it.id], key: newKey() } });
        setBalance(result.balance);
        toast(`Получено ${result.dragons} × ${result.dragon.name}${result.change ? ` и ${fmt(result.change)} BG` : ''}`);
        s.close();
        renderProfile();
      } catch (error) {
        fail(error);
        exchange.disabled = false;
      }
    };
    $('[data-a=withdraw]', body).onclick = () => withdrawSheet(it);
  }

  const withdrawalTime = value => value ? new Intl.DateTimeFormat('ru', {
    day:'numeric', month:'long', hour:'2-digit', minute:'2-digit', timeZone:'Europe/Moscow'
  }).format(new Date(value)) + ' МСК' : '';
  async function withdrawSheet(inv, initialId) {
    if (payBlocked()) return;
    const items = (Array.isArray(inv) ? inv : [inv]).filter(item => item.withdrawable);
    if (!items.length) return;
    const chosen = new Set([initialId ?? items[0].id]);
    const form = h(`<form class="release-withdraw"><p class="muted">Заявки симулируются. Предметы можно вернуть отменой вывода.</p>
      <div class="row"><b data-wd-count></b><button class="link-btn" type="button" data-wd-all>Выбрать всех</button></div>
      <div class="release-withdraw-list">${items.map(row => `<label class="line"><input type="checkbox" value="${row.id}" ${chosen.has(row.id) ? 'checked' : ''}>${itemPicture(row.item)}<span class="grow">${esc(nm(row.item))}</span>${price(row.item.price)}</label>`).join('')}</div>
      <label class="field"><span>Твой ник в Roblox</span><input id="rbx" autocomplete="off" spellcheck="false" minlength="3" maxlength="20" pattern="[A-Za-z0-9_]{3,20}" required></label>
      <div data-withdraw-options></div><p data-wd-slot></p>
      <button class="btn" type="submit" disabled>Поставить на вывод</button></form>`);
    const panel = openSheet('Вывод', form);
    const render = state.render;
    const submit = $('button[type=submit]', form);
    const optionsBox = $('[data-withdraw-options]', form);
    const slotBox = $('[data-wd-slot]', form);
    let version = 0, previewSlot, key = newKey(), sending = false;
    const updateSlot = () => {
      const planned = $$('select', optionsBox).some(select => select.value !== 'wait');
      slotBox.textContent = planned && previewSlot ? 'Ближайшее время по симуляции: ' + withdrawalTime(previewSlot) : 'Время появится при наличии предмета';
    };
    const preview = async () => {
      const request = ++version;
      submit.disabled = true;
      optionsBox.replaceChildren();
      slotBox.textContent = '';
      $('[data-wd-count]', form).textContent = `Выбрано ${chosen.size}`;
      if (!chosen.size) return;
      try {
        const result = await api('/api/withdraw/options',{method:'POST', body:{ids:[...chosen]}});
        if (request !== version || sheet !== panel) return;
        previewSlot = result.slot;
        const exchangeText = option => `${option.qty} × ${esc(nm(option.item))}${option.change ? ' + ' + fmt(option.change) + ' BG' : ''}`;
        optionsBox.innerHTML = result.items.map(option => `<label class="field"><span>${esc(nm(items.find(item => item.id === option.inventoryId).item))}</span>
          <select name="${option.inventoryId}">
            ${option.inStock ? '<option value="direct">В наличии</option>' : ''}
            ${option.color ? `<option value="color">Обычные: ${exchangeText(option.color)}</option>` : ''}
            ${option.exchanges.map(entry => `<option value="replace:${entry.item.id}">Замена: ${exchangeText(entry)}</option>`).join('')}
            <option value="wait">Ждать появления на складе</option>
          </select></label>`).join('');
        submit.disabled = false;
        updateSlot();
      } catch (error) { if (request === version && sheet === panel) fail(error); }
    };
    form.onchange = event => {
      if (sending) return;
      key = newKey();
      if (event.target.matches('input[type=checkbox]')) {
        const id = Number(event.target.value);
        if (event.target.checked && chosen.size >= 100) { event.target.checked = false; return; }
        if (event.target.checked) chosen.add(id);
        else chosen.delete(id);
        preview();
      }
      if (event.target.matches('select')) updateSlot();
    };
    $('[data-wd-all]', form).onclick = () => {
      if (sending) return;
      const all = $$('input[type=checkbox]', form);
      const enable = chosen.size < Math.min(all.length, 100);
      chosen.clear();
      all.forEach((check, i) => {
        check.checked = enable && i < 100;
        if (check.checked) chosen.add(Number(check.value));
      });
      key = newKey();
      preview();
    };
    form.onsubmit = async event => {
      event.preventDefault();
      if (submit.disabled || sending) return;
      sending = true;
      const choices = Object.fromEntries($$('select', optionsBox).map(select => [select.name, select.value]));
      const controls = $$('input, select, button', form);
      controls.forEach(control => control.disabled = true);
      try {
        const result = await api('/api/withdraw', {method:'POST', body:{
          ids:[...chosen], robloxUsername:$('#rbx',form).value.trim(), choices, key
        }});
        const slot = result.requests.find(row => row.slot)?.slot;
        toast(slot ? 'Вывод поставлен на ' + withdrawalTime(slot) : 'Предметы в ожидании');
        if (!stale(render)) { panel.close(); renderProfile(); }
      } catch (error) {
        fail(error);
        controls.forEach(control => control.disabled = false);
      } finally { sending = false; }
    };
    preview();
  }

  async function cancelWithdraw(id) {
    const render = state.render;
    try {
      await api(`/api/withdraw/${id}/cancel`, { method: 'POST', body: {} });
      toast('Вывод отменён. Предмет снова доступен.');
      if (!stale(render)) renderProfile();
    } catch (error) {
      fail(error);
    }
  }

  async function copy(text, msg) {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const ta = h('<textarea style="position:fixed;opacity:0"></textarea>');
      ta.value = text;
      document.body.append(ta);
      ta.select();
      document.execCommand('copy');
      ta.remove();
    }
    toast(msg, 'ok', 2500);
  }

  // =====================================================================
  //                             ПОПОЛНЕНИЕ
  // =====================================================================
  const dep = { tab: 'stars', sel: new Map(), q: '', from: '', to: '', sort: 'desc', catalog: null, promo: '', request: null };

  const depositCode = () => `
    <label class="field"><span>Промокод или код друга</span><input id="dPromo" maxlength="20" autocomplete="off" autocapitalize="characters" spellcheck="false" value="${esc(dep.promo)}"></label>
    <p class="hint" style="margin-top:6px">Промокод с главной даёт бонус к пополнению.</p>`;

  function watchDepositCode(box, update) {
    const input = $('#dPromo', box);
    let bonus = state.home?.bonus;
    const recalc = () => {
      dep.promo = input.value;
      const active = bonus?.code && Date.now() < Date.parse(bonus.endsAt);
      input.placeholder = active ? `Например, ${bonus.code}` : '';
      const applies = active && !bonus.used && dep.promo.trim().toUpperCase() === bonus.code;
      update(applies ? bonus.percent : 0);
    };
    input.oninput = recalc;
    recalc();
    api('/api/home').then(home => {
      if (!input.isConnected) return;
      bonus = home.bonus;
      recalc();
    }).catch(() => {});
    return recalc;
  }

  function openDeposit(tab = dep.tab, { promo } = {}) {
    if (payBlocked()) return;
    if (promo !== undefined) dep.promo = promo;
    dep.catalog = null;
    const body = h(`<div><div class="seg" id="depSeg" style="margin-top:0"><button data-t="stars">Звёзды</button><button data-t="crypto">Крипта</button><button data-t="items">Брейнроты</button></div><div id="dep"></div></div>`);
    openSheet('Пополнение', body);
    $$('#depSeg button', body).forEach(b => { b.onclick = () => showDepTab(b.dataset.t); });
    showDepTab(tab);
  }

  function showDepTab(tab) {
    dep.tab = tab;
    $$('#depSeg button').forEach(b => b.classList.toggle('on', b.dataset.t === tab));
    if (tab === 'stars') starsTab();
    else if (tab === 'crypto') cryptoTab();
    else itemsTab();
  }

  function starsTab() {
    const cfg = state.cfg;
    const box = $('#dep');
    box.innerHTML = `
      <label class="field"><span>Сколько звёзд</span><input id="stars" type="number" inputmode="numeric" min="${cfg.starsMin}" max="${cfg.starsMax}" placeholder="Например, 100"></label>
      ${depositCode()}
      <div class="total"><span>Получишь</span><b>${COIN}<span id="get">0</span></b></div>
      <p class="hint" id="bonusHint"></p>
      <button class="btn" type="button" id="pay" disabled>Оплатить звёздами</button>
      <p class="hint center">1 ⭐ = ${fmt(cfg.starsRate)} BG, минимум ${cfg.starsMin} ⭐. Предпросмотр пополнения.</p>`;
    const input = $('#stars', box);
    input.oninput = watchDepositCode(box, percent => {
      const stars = Number(input.value);
      $('#get', box).textContent = fmt(Math.max(0, stars || 0) * cfg.starsRate * (1 + percent / 100));
      $('#bonusHint', box).textContent = percent ? `+${fmt(percent)}% по промокоду` : '';
      $('#pay', box).disabled = !Number.isInteger(stars) || stars < cfg.starsMin || stars > cfg.starsMax;
    });
  }

  async function cryptoTab() {
    const box = $('#dep');
    const pending = h('<div class="skeleton"></div>');
    box.replaceChildren(pending);
    let config;
    try {
      ({ config } = await api('/api/deposit/crypto/preview'));
    } catch {}
    if (!pending.isConnected) return;
    if (!config) {
      box.innerHTML = '<div class="empty">Курс криптопополнения недоступен</div><button class="btn ghost" type="button">Проверить снова</button>';
      $('button', box).onclick = cryptoTab;
      return;
    }
    box.innerHTML = `
      <label class="field"><span>Сумма, $</span><input id="usd" type="number" inputmode="decimal" min="${config.min}" max="${config.max}" step="0.01" placeholder="Например, 5"></label>
      ${depositCode()}
      <div class="total"><span>Получишь</span><b>${COIN}<span id="get">0</span></b></div>
      <p class="hint" id="bonusHint"></p>
      <button class="btn" type="button" id="pay" disabled>Оплатить криптой</button>
      <p class="hint center">1 $ = ${fmt(config.rate)} BG · от ${fmt(config.min)} до ${fmt(config.max)} $${config.assets.length ? ' · монеты: ' + esc(config.assets.join(', ')) : ''}</p>`;
    const input = $('#usd', box);
    input.oninput = watchDepositCode(box, percent => {
      const usd = Math.round(Number(input.value) * 100) / 100;
      $('#get', box).textContent = fmt(Math.max(0, usd) * config.rate * (1 + percent / 100));
      $('#bonusHint', box).textContent = percent ? `+${fmt(percent)}% по промокоду` : '';
      $('#pay', box).disabled = !input.value || !input.validity.valid;
    });
    $('#pay', box).onclick = () => toast('Оплата криптой недоступна в Modded');
  }

  async function itemsTab() {
    const box = $('#dep');
    if (!box) return;
    if (dep.request) return depositQueue(box);
    const pending = h('<div class="skeleton"></div>');
    box.replaceChildren(pending);
    try {
      const status = await api('/api/deposit/current');
      if (pending.isConnected) await catalogView(box, status.open);
    } catch (error) {
      if (pending.isConnected) fail(error);
    }
  }

  async function catalogView(box, open) {
    // приём на паузе — в очередь не встать
    if (open === false) {
      box.innerHTML = `<div class="empty dep-paused"><img src="${mascot('pause')}" alt="" style="width:150px;max-width:50%;height:auto;margin:0 auto 6px;display:block"><b>Упсс…</b><p>Сейчас пополнения брейнротами на паузе.<br>Приходи позже</p><button class="btn" id="dreload">Проверить снова</button></div>`;
      $("#dreload", box).onclick = () => itemsTab();
      return;
    }
    if (!dep.catalog) {
      const pending = h('<div class="skeleton"></div>');
      box.replaceChildren(pending);
      try {
        const result = await api('/api/deposit/catalog/preview');
        if (!pending.isConnected) return;
        dep.catalog = result.catalog;
        if (!dep.catalog) {
          const shop = await api('/api/shop');
          if (!pending.isConnected) return;
          dep.catalog = { items: shop.items, minTotal: 0 };
        }
      } catch (error) {
        if (pending.isConnected) fail(error);
        return;
      }
    }
    if (!box.isConnected || dep.tab !== 'items') return;
    const { items, minTotal } = dep.catalog;
    const byId = new Map(items.map(item => [item.id, item]));
    for (const id of dep.sel.keys()) {
      if (!byId.has(id)) dep.sel.delete(id);
    }
    box.innerHTML = `
      <p class="hint" style="margin-top:0">Выбери брейнротов, чтобы посмотреть сумму пополнения.</p>
      <input class="search" id="dq" placeholder="Поиск брейнрота" value="${esc(dep.q)}" style="margin-top:12px">
      <div class="filters">
        <input id="dfrom" inputmode="decimal" placeholder="Цена от" value="${esc(dep.from)}">
        <input id="dto" inputmode="decimal" placeholder="до" value="${esc(dep.to)}">
        <button class="sort" id="dsort"></button>
      </div>
      <div class="items" id="dgrid"></div>
      <div class="picked"><button class="btn" id="dnext" disabled></button></div>`;
    const draw = () => {
      const q = dep.q.toLowerCase();
      const from = Number(dep.from) || 0;
      const to = Number(dep.to) || Infinity;
      let list = items.filter((i) => `${i.name} ${nmt(i)}`.toLowerCase().includes(q) && i.price >= from && i.price <= to);
      list = list.sort((a, b) => (dep.sort === 'desc' ? b.price - a.price : a.price - b.price));
      $('#dsort').textContent = dep.sort === 'desc' ? 'Сначала дорогие' : 'Сначала дешёвые';
      $('#dgrid').innerHTML = list.length
        ? list
            .map((i) => {
              const n = dep.sel.get(i.id) || 0;
              return `<button class="item rar-${esc(i.rarity)} ${n ? 'sel' : ''}" data-id="${i.id}">${n ? `<span class="qty">${n}</span><span class="minus" data-minus="${i.id}">−</span>` : ''}${i.minQty && !n ? `<span class="min-qty">от ${i.minQty} шт.</span>` : ''}${i.minQty > 1 && !n ? `<span class="min-qty">от ${fmt(i.minQty)} шт.</span>` : ''}${ogTag(i)}${itemPicture(i)}<div class="n">${esc(nm(i))}</div>${price(i.price)}</button>`;
            })
            .join('')
        : '<div class="empty" style="grid-column:1/-1">Ничего не нашлось</div>';
      const count = [...dep.sel.values()].reduce((a, b) => a + b, 0);
      const sum = [...dep.sel.entries()].reduce((a, [id, n]) => a + byId.get(id).price * n, 0);
      const nb = $('#dnext');
      nb.innerHTML = count ? `Продолжить: ${count} шт. на ${price(sum)}` : 'Выбери брейнротов';
      nb.disabled = !count;
      nb.onclick = () => depositSummary(box, byId, open, minTotal);
      $$('#dgrid .item').forEach((b) => {
        b.onclick = (ev) => {
          const id = Number(b.dataset.id);
          const n = dep.sel.get(id) || 0;
          const minQty = byId.get(id).minQty || 1;
          if (ev.target.closest('[data-minus]')) {
            if (n <= minQty) dep.sel.delete(id);
            else dep.sel.set(id, n - 1);
          } else {
            dep.sel.set(id, n ? n + 1 : minQty);
          }
          tick();
          draw();
        };
      });
    };
    $('#dq').oninput = (e) => { dep.q = e.target.value; draw(); };
    $('#dfrom').oninput = (e) => { dep.from = e.target.value.replace(',', '.'); draw(); };
    $('#dto').oninput = (e) => { dep.to = e.target.value.replace(',', '.'); draw(); };
    $('#dsort').onclick = () => { dep.sort = dep.sort === 'desc' ? 'asc' : 'desc'; draw(); };
    draw();
  }

  const depositItemLines = lines => lines.map(({ item, qty }) => `
    <div class="line">${itemPicture(item)}<div class="grow"><b>${nmi(item)} ×${qty}</b></div>${price(item.price * qty)}</div>`
  ).join('');

  function depositSummary(box, byId, open, minTotal) {
    const lines = [...dep.sel].map(([id, qty]) => ({ item: byId.get(id), qty }));
    const sum = lines.reduce((total, { item, qty }) => total + item.price * qty, 0);
    const form = h(`<form>
      <button class="back" type="button" data-back>‹ Назад к выбору</button>
      ${depositItemLines(lines)}
      <div class="total"><span>Всего получишь</span><b>${COIN}<span id="get">${fmt(sum)}</span></b></div>
      <p class="hint" id="bonusHint"></p>
      <label class="field"><span>Твой ник в Roblox</span><input name="nickname" minlength="3" maxlength="20" pattern="[A-Za-z0-9_]{3,20}" placeholder="Например, Player_123" required></label>
      ${depositCode()}
      ${sum < minTotal ? `<p class="hint">Минимальное пополнение — ${fmt(minTotal)} BG</p>` : ''}
      <button class="btn" type="submit" ${sum < minTotal ? 'disabled' : ''}>Создать заявку</button>
    </form>`);
    box.replaceChildren(form);
    let total = sum;
    watchDepositCode(form, percent => {
      total = sum * (1 + percent / 100);
      $('#get', form).textContent = fmt(total);
      $('#bonusHint', form).textContent = percent ? `+${fmt(percent)}% по промокоду` : '';
    });
    $('[data-back]', form).onclick = () => catalogView(box, open);
    form.onsubmit = event => {
      event.preventDefault();
      if (sum < minTotal) return;
      dep.request = { status: 'queued', nickname: form.elements.nickname.value, lines, total, readyAt: Date.now() + depositStages.queued.delay };
      dep.sel.clear();
      depositQueue(box);
    };
  }

  const depositStages = {
    queued: { title: 'Ты в очереди', hint: '№1 · ты следующий', next: 'joining', delay: 2500 },
    joining: { title: 'Заходим на сервер', hint: 'Подключаемся к Steal a Brainrot', next: 'waiting', delay: 2500 },
    waiting: { title: 'Твоя очередь!', hint: 'Подтверди, что ты в игре', next: 'in_trade', action: 'Я в игре' },
    in_trade: { title: 'Проверяем трейд', hint: 'Проверяем предметы из заявки', next: 'ready', delay: 1700 },
    ready: { title: 'Жми READY', hint: 'Подтверди состав трейда', next: 'accept_wait', action: 'READY' },
    accept_wait: { title: 'Подожди', hint: 'Проверяем трейд перед подтверждением', next: 'accepting', delay: 1700 },
    accepting: { title: 'Жми ACCEPT', hint: 'Подтверди трейд', next: 'mut_review', action: 'ACCEPT' },
    mut_review: { title: 'Проверяем мутации', hint: 'Сверяем варианты брейнротов', next: 'completed', delay: 2300 },
    completed: { title: 'Предпросмотр завершён' },
    cancelled: { title: 'Заявка отменена' },
  };

  function depositQueue(box) {
    const request = dep.request;
    let stage = depositStages[request.status];
    while (stage.delay && Date.now() >= request.readyAt) {
      request.status = stage.next;
      stage = depositStages[request.status];
      request.readyAt += stage.delay || 0;
    }
    const closed = !stage.next;
    const panel = h(`<div>
      <div class="center"><div class="queue-num">${stage.title}</div>${stage.hint ? `<p class="hint">${stage.hint}</p>` : ''}</div>
      ${depositItemLines(request.lines)}
      <div class="total"><span>Ник: ${esc(request.nickname)}</span><b>${price(request.total)}</b></div>
      ${stage.action ? `<button class="btn" type="button" data-in-game>${stage.action}</button>` : ''}
      <button class="btn ghost" type="button" data-queue-action>${closed ? 'Новая заявка' : 'Отменить заявку'}</button>
    </div>`);
    box.replaceChildren(panel);
    if (stage.delay) setTimeout(() => {
      if (panel.isConnected && dep.request === request) depositQueue(box);
    }, Math.max(0, request.readyAt - Date.now()));
    $('[data-in-game]', panel)?.addEventListener('click', () => {
      request.status = stage.next;
      request.readyAt = Date.now() + (depositStages[request.status].delay || 0);
      depositQueue(box);
    });
    $('[data-queue-action]', panel).onclick = () => {
      if (closed) {
        dep.request = null;
        itemsTab();
      } else {
        request.status = 'cancelled';
        depositQueue(box);
      }
    };
  }

  // =====================================================================
  //                                СТАРТ
  // =====================================================================
  // ---------- Полный экран (Telegram 8.0+) ----------
  // На компьютере открываемся сразу во весь экран, на телефоне остаётся обычный вид.
  // Кнопка ⛶ в шапке переключает режим вручную (только на компьютере).
  function setupFullscreen() {
    if (!TG?.isVersionAtLeast?.('8.0') || !TG.requestFullscreen) return;
    const desktop = ['tdesktop', 'macos', 'weba', 'webk', 'web'].includes(TG.platform);
    if (!desktop) return;
    const btn = $('#fsBtn');
    btn.classList.remove('hidden');
    btn.onclick = () => {
      try { TG.isFullscreen ? TG.exitFullscreen() : TG.requestFullscreen(); } catch {}
    };
    try { if (!TG.isFullscreen) TG.requestFullscreen(); } catch {}
  }

  const legalDocs = {
    terms: ['Пользовательское соглашение', [
      'Brainrot Grader Modded — игровая песочница.',
      'BG и предметы используются внутри песочницы. Пополнения и вывод в Roblox не выполняются. Заявки на вывод можно отменить.',
      'Админка позволяет менять свой баланс, инвентарь и результаты поддерживаемых игр. Не используй чужие аккаунты и не мешай работе приложения.',
    ]],
    privacy: ['Политика конфиденциальности', [
      'Для входа приложение использует идентификатор и имя Telegram либо гостевой cookie. Сервер хранит игровые действия и инвентарь.',
      'В профиле из ленты видны имя, юзернейм и аватар Telegram, количество открытых кейсов и апгрейдов, лучший дроп и часть инвентаря. Баланс и ник Roblox из заявки остаются закрыты.',
      'По вопросам данных свяжись с @RODOMITS.',
    ]],
  };
  const legalLinks = () => '<div class="release-legal"><button class="link-btn" type="button" data-release-legal="terms">Пользовательское соглашение</button><button class="link-btn" type="button" data-release-legal="privacy">Политика конфиденциальности</button></div>';
  const siteFooter = () => `<footer class="release-footer" data-sm-skip>
    <nav class="release-footer-links" aria-label="Информация о сайте">
      ${legalLinks()}
      <a class="link-btn" href="https://t.me/RODOMITS" target="_blank" rel="noopener noreferrer" data-release-support>Контакты и поддержка</a>
    </nav>
    <p>© ${new Date().getFullYear()} Brainrot Grader Modded</p>
    <p>Неофициальная песочница по Steal a Brainrot. Roblox Corporation и авторы игры её не администрируют.</p>
  </footer>`;
  if (!modeRuntime) document.addEventListener('click', event => {
    const support = event.target.closest('[data-release-support]');
    if (support && TG?.initData && TG.openTelegramLink) {
      try {
        TG.openTelegramLink(support.href);
        event.preventDefault();
      } catch {}
    }
    const doc = legalDocs[event.target.closest('[data-release-legal]')?.dataset.releaseLegal];
    if (!doc) return;
    const dialog = h(`<dialog class="release-dialog"><h2>${esc(doc[0])}</h2>${doc[1].map(text => `<p>${esc(text)}</p>`).join('')}<form method="dialog"><button class="btn">Закрыть</button></form></dialog>`);
    document.body.append(dialog);
    dialog.onclose = () => dialog.remove();
    dialog.showModal();
  });
  async function boot() {
    applyStreamer();
    applyLite();
    if (TG) {
      try {
        TG.ready();
        TG.expand();
        TG.setHeaderColor?.('#0c1110');
        TG.setBackgroundColor?.('#0c1110');
        if (TG.isVersionAtLeast?.('7.7')) TG.disableVerticalSwipes();
        // Пункт «Настройки» в меню ⋮ Telegram
        if (TG.SettingsButton && TG.isVersionAtLeast?.('7.0')) {
          TG.SettingsButton.onClick(() => openSettings());
          TG.SettingsButton.show();
        } else TG.onEvent?.('settingsButtonClicked', () => openSettings());
        setupFullscreen();
        TG.BackButton?.onClick(() => {
          if (ownerDialog?.open) return ownerDialog.close();
          if (adminHost?.open && !state.guideActive) return adminHost.close();
          if (state.locked) return lockedNotice();
          if (menu) return closeMenu();
          if (sheet) return closeSheet();
          if (history.length > 1) history.back();
          else location.hash = '#/';
        });
      } catch {}
    }
    let welcome;
    try {
      // Guests need the cookie from /api/me before making parallel requests.
      const identity = TG?.initData ? api('/api/me') : await api('/api/me');
      [state.me, state.cfg, welcome] = await Promise.all([
        identity,
        api('/api/config'),
        TG?.initData ? api('/api/welcome').catch(() => ({})) : { show: true }
      ]);
      if (promptForUpdate(state.cfg.build)) return;
    } catch (e) {
      if (e.code !== 'site_closed') view.innerHTML = `<div class="empty">${esc(e.message)}</div>`;
      return;
    }
    adminModeStrip();
    applyLite();
    setInterval(()=>{if(!document.hidden&&!state.locked&&state.streak?.nextAt&&Date.now()>=new Date(state.streak.nextAt))streakCheckin();},60000);
    document.addEventListener('visibilitychange',()=>{if(!document.hidden&&!state.locked)streakCheckin();});
    setInterval(pollPresence, 5000);
    document.addEventListener('visibilitychange', pollPresence);
    pollPresence();
    setBalance(state.me.balance);
    fillAvatar($('#avatar'));
    $('#topup').onclick = () => openDeposit();
    $('#menuBtn').onclick = () => (menu ? closeMenu() : openMenu());
    setupDesktop();
    addEventListener('hashchange', route);
    route();
    if (welcome.returningShare) await showReturningShare();
    else if (welcome.show) await showModdedWelcome();
    await startModdedTour();
    streakCheckin();
  }

  function startModdedTour() {
    const key = 'bg_guide_v3:' + state.me.id;
    try { if (localStorage.getItem(key) === '1') return Promise.resolve(); } catch {}
    ownerDialog?.close();
    if (adminHost?.open) adminHost.close();
    state.guideActive = true;
    if (!prefs.showAdmin) document.documentElement.classList.remove('admin-concealed');
    const tour = h(`<div class="modded-tour">
      <div class="tour-shade"></div><div class="tour-spot"></div>
      <section class="tour-card" role="dialog" aria-label="Обучение">
        <div class="tour-message">
          <img alt="" width="82" height="82">
          <div class="tour-copy">
            <div class="tour-meta"><b>Griffin</b><span data-counter></span></div>
            <p aria-live="polite"></p>
          </div>
        </div>
        <div class="gp-bar tour-track" role="progressbar" aria-label="Прогресс обучения" aria-valuemin="0" aria-valuemax="9"><i></i></div>
        <div class="tour-actions"><button class="btn ghost" data-skip>Пропустить</button><button class="btn" data-next>Начать</button></div>
      </section>
    </div>`);
    const card = $('.tour-card', tour);
    const spot = $('.tour-spot', tour);
    const shade = $('.tour-shade', tour);
    const next = $('[data-next]', tour);
    const skip = $('[data-skip]', tour);
    const progress = $('.tour-track', tour);
    const counter = $('[data-counter]', tour);
    const copy = $('p', tour);
    const griffin = $('img', tour);
    const controls = new AbortController();
    const mobile = matchMedia('(max-width: 899px)');
    const portraits = {welcome:'/img/sticker-bg.webp', think:'/img/giveaway-griffin.webp',
      luck:'/img/pass-griffin.webp', celebrate:'/img/sticker-luck.webp'};
    let step = 1, skips = 0, frame = 0, selectedCase, hasSetBalance = false;
    let highlighted, allowed, nextAction, boundFrame, innerControls, innerObserver, innerSizes;
    let needsGeometry = true;
    let resolveDone;
    const completion = new Promise(resolve => { resolveDone = resolve; });

    const visible = element => Boolean(element?.getClientRects().length);
    function navigation(selector) {
      const desktop = $('#topnav ' + selector);
      if (!mobile.matches && visible(desktop)) return desktop;
      return menu ? $(selector, menu.el) : $('#menuBtn');
    }
    function hint() {
      const admin = adminHost?.open && adminHost.querySelector('iframe');
      const adminDoc = admin?.contentDocument;
      if (step === 1) return {
        text:'Добро пожаловать на Brainrot Grader Modded! Тут есть бесплатный балик, админка и веселье без пополнений.',
        emotion:'welcome', button:'Начать', action:() => {
          if (state.currentHash !== '#/') location.hash = '#/';
          advance(2);
        },
      };
      if (step === 2) return {
        text:'Сейчас покажу, как открыть админку.',
        instruction:admin ? 'Загружаю админку…' : mobile.matches && !menu ? 'Нажми на меню, а затем на «Админка».' : 'Нажми «Админка».',
        target:admin ? null : navigation('a[href="#/admin"]'),
        emotion:'think',
      };
      if (step === 3) return {
        text:hasSetBalance ? 'Нажимай „Сохранить баланс“.' : 'Теперь выдай себе 10 000 балика и запомни, как это делать.',
        target:adminDoc?.getElementById(hasSetBalance ? 'balanceSave' : 'balancePreset'), emotion:'think',
      };
      if (step === 4) {
        if (admin) return {text:'Теперь ты можешь открыть свой первый кейс.',
          instruction:'Ты выдал себе 10 000 балика. Закрой админку.', target:$('#adminBack'), emotion:'celebrate'};
        if (state.currentHash === selectedCase) {
          if (state.busy) return {text:'Кейс открывается…', target:$('#strips .roulette'), locked:true, emotion:'luck'};
          return {text:'Нажимай кнопку открытия кейса.', target:$('#open'), emotion:'luck'};
        }
        const usable = state.cases?.filter(cs => !cs.freeKind && !cs.limit && cs.itemsCount && cs.price > 0 && cs.price <= 10000);
        if (!selectedCase && usable?.length) {
          const first = usable.reduce((best, cs) => cs.price < best.price ? cs : best);
          selectedCase = '#/case/' + first.id;
        }
        return {text:'Открой-ка этот кейс для теста.', target:selectedCase ? $(`.case-card[href="${selectedCase}"]`) : null,
          button:state.currentHash !== '#/' ? 'К кейсам' : null, action:() => { location.hash = '#/'; schedule(); }, emotion:'luck'};
      }
      if (step === 5) {
        const settings = $('#setBtn');
        return {text:'Красава, марат. Теперь покажу, как включить кастомные режимы. Нажимай настройки.',
          instruction:sheet ? 'Сначала закрой результат.' : visible(settings) ? '' : 'Открой меню и выбери «Настройки».',
          target:sheet ? $('.sheet-head .x',sheet.sh) : visible(settings) ? settings : menu ? $('[data-id="settings"]',menu.el) : $('#menuBtn'),
          emotion:'celebrate'};
      }
      if (step === 6) return {
        text:'Теперь включай кастомный контент и пойдём глянем, что появилось.',
        instruction:prefs.customContent ? 'У тебя он уже включён.' : '',
        target:sheet ? $('[data-k="customContent"]',sheet.sh) : null,
        locked:prefs.customContent, button:prefs.customContent ? 'Дальше' : null,
        action:() => { closeSheet(); advance(7); }, emotion:'think',
      };
      if (step === 7) {
        const board = $('#minesBoard');
        return {text:'Мины доступны всегда, даже с выключенным кастомным контентом.',
          instruction:board ? '' : state.currentHash === '#/mines' ? 'Загружаю поле…' : 'Открой «Мины» в навигации.',
          target:board || (state.currentHash === '#/mines' ? null : navigation('a[href="#/mines"]')), locked:Boolean(board),
          button:board ? 'Дальше' : null,
          action:() => { location.hash = '#/'; advance(8); }, emotion:'luck'};
      }
      return {text:'Всё, теперь ты готов веселиться! В админке также есть ещё пару интересных штук, посмотри их тоже как-нибудь :)',
        button:'Готово', action:finish, emotion:'celebrate'};
    }
    function advance(value) {
      step = value;
      schedule();
    }
    function schedule() {
      if (!frame) frame = requestAnimationFrame(update);
    }
    function guard(event) {
      const fromCard = event.composedPath().includes(card);
      const fromTarget = allowed && event.composedPath().includes(allowed);
      if (event.type === 'keydown' && event.key === 'Tab') {
        const stops = [allowed, skip, next].filter(node => node && !node.hidden && !node.disabled);
        if (stops.length) {
          const current = stops.indexOf(event.target);
          const offset = event.shiftKey ? -1 : 1;
          const index = current < 0 ? (event.shiftKey ? stops.length - 1 : 0) : (current + offset + stops.length) % stops.length;
          stops[index].focus();
        }
      } else if (event.type === 'keydown' ? event.key !== 'Escape' && (fromCard || fromTarget) : fromCard || fromTarget) return;
      event.preventDefault();
      event.stopImmediatePropagation();
    }
    function bindDocument(doc, signal) {
      for (const type of ['click','pointerdown','keydown','wheel','touchstart']) {
        doc.addEventListener(type, guard, {capture:true, passive:false, signal});
      }
      doc.addEventListener('scroll', schedule, {capture:true, passive:true, signal});
      doc.addEventListener('transitionend', schedule, {capture:true, signal});
      doc.addEventListener('input', schedule, {capture:true, signal});
      doc.addEventListener('change', schedule, {capture:true, signal});
    }
    function attachFrame(node) {
      if (boundFrame === node) return;
      boundFrame = node;
      innerControls?.abort();
      innerObserver?.disconnect();
      innerSizes?.disconnect();
      if (!node) return;
      function watch() {
        if (boundFrame !== node) return;
        const doc = node.contentDocument;
        if (!doc?.body) return;
        innerControls?.abort();
        innerObserver?.disconnect();
        innerSizes?.disconnect();
        innerControls = new AbortController();
        bindDocument(doc, innerControls.signal);
        innerObserver = new MutationObserver(schedule);
        innerObserver.observe(doc.body, {subtree:true, childList:true, attributes:true, attributeFilter:['class','hidden','disabled']});
        innerSizes = new ResizeObserver(schedule);
        innerSizes.observe(doc.body);
        schedule();
      }
      node.addEventListener('load', watch, {signal:controls.signal});
      watch();
    }
    function targetRect(target) {
      const rect = target.getBoundingClientRect();
      if (target.ownerDocument === document) return rect;
      const embed = boundFrame.getBoundingClientRect();
      return {left:embed.left + rect.left, top:embed.top + rect.top,
        right:embed.left + rect.right, bottom:embed.top + rect.bottom};
    }
    const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
    function place(target) {
      const width = tour.clientWidth, height = tour.clientHeight;
      const w = card.offsetWidth, h = card.offsetHeight, gap = 12;
      let x = (width - w) / 2, y = (height - h) / 2;
      let r = target && targetRect(target);
      if (r && needsGeometry) {
        const safeTop = $('.topbar').getBoundingClientRect().bottom;
        if (r.bottom > height - 5 || r.top < 0 ||
            (target.closest('#view') && r.top < safeTop) || target.closest('#topnav') &&
            (r.left < $('#topnav').getBoundingClientRect().left || r.right > $('#topnav').getBoundingClientRect().right)) {
          target.scrollIntoView({block:'center',inline:'nearest'});
          r = targetRect(target);
        }
        needsGeometry = false;
      }
      const inView = r && r.left < width && r.right > 0 && r.top < height && r.bottom > 0;
      if (inView) {
        const [l,t,rt,b] = [Math.max(0,r.left-5), Math.max(0,r.top-5), Math.min(width,r.right+5), Math.min(height,r.bottom+5)].map(Math.round);
        for (const [name,value] of [['l',l], ['t',t], ['r',rt], ['b',b]]) shade.style.setProperty('--tour-' + name, value + 'px');
        spot.style.transform = `translate3d(${l}px,${t}px,0)`;
        spot.style.width = rt-l + 'px';
        spot.style.height = b-t + 'px';
        x = (l+rt-w)/2;
        y = b + gap;
        if (y + h > height-gap && t-h-gap >= gap) y = t-h-gap;
        else if (y + h > height-gap && rt+w+2*gap <= width) {
          x = rt+gap;
          y = (t+b-h)/2;
        } else if (y + h > height-gap && l-w-2*gap >= 0) {
          x = l-w-gap;
          y = (t+b-h)/2;
        }
      }
      const position = `translate3d(${Math.round(clamp(x,gap,width-w-gap))}px,${Math.round(clamp(y,gap,height-h-gap))}px,0)`;
      if (card.style.transform !== position) card.style.transform = position;
      tour.classList.toggle('tour-anchored', Boolean(inView));
      tour.classList.add('tour-ready');
    }
    function update() {
      frame = 0;
      attachFrame(adminHost?.querySelector('iframe'));
      const options = hint();
      const target = visible(options.target) ? options.target : null;
      if (target !== highlighted) {
        highlighted = target;
        needsGeometry = true;
      }
      allowed = options.locked ? null : target;
      const text = [options.text, options.instruction].filter(Boolean).join(' ');
      if (copy.textContent !== text) copy.textContent = text;
      if (counter.textContent !== `Шаг ${step} из 9`) counter.textContent = `Шаг ${step} из 9`;
      if (progress.getAttribute('aria-valuenow') !== String(step)) {
        progress.setAttribute('aria-valuenow', step);
        $('i', progress).style.width = (step / 8 * 100) + '%';
      }
      if (griffin.getAttribute('src') !== portraits[options.emotion]) griffin.src = portraits[options.emotion];
      next.hidden = !options.button;
      if (options.button) next.textContent = options.button;
      nextAction = options.action;
      place(target);
    }
    function finish() {
      try { localStorage.setItem(key,'1'); } catch {}
      state.guideActive = false;
      if (adminHost?.open && !adminHost.matches(':modal')) {
        adminHost.close();
        adminHost.showModal();
      }
      controls.abort();
      innerControls?.abort();
      innerObserver?.disconnect();
      innerSizes?.disconnect();
      observer.disconnect();
      sizes.disconnect();
      cancelAnimationFrame(frame);
      tour.remove();
      applyAdminVisibility();
      resolveDone();
    }
    skip.onclick = () => {
      if (++skips === 3) finish();
      else skip.textContent = `Пропустить · ${skips}/3`;
    };
    next.onclick = () => nextAction?.();
    const signal = controls.signal;
    document.body.append(tour);
    bindDocument(document, signal);
    const observer = new MutationObserver(records => {
      if (records.some(record => !tour.contains(record.target))) schedule();
    });
    observer.observe(document.body,{childList:true,subtree:true,attributes:true,attributeFilter:['hidden','open','class','disabled']});
    const sizes = new ResizeObserver(schedule);
    sizes.observe(tour);
    sizes.observe(card);
    window.addEventListener('hashchange', schedule, {signal});
    window.addEventListener('resize', () => { needsGeometry = true; schedule(); }, {signal});
    window.addEventListener('bg-guide-case-open', event => {
      if (step === 4 && selectedCase === '#/case/' + event.detail) advance(5);
    }, {signal});
    window.addEventListener('bg-guide-balance', event => {
      if (step === 3 && event.detail === 10000) advance(4);
    }, {signal});
    window.addEventListener('bg-guide-settings', () => { if (step === 5) advance(6); }, {signal});
    window.addEventListener('bg-guide-custom', () => { if (step === 6 && prefs.customContent) advance(7); }, {signal});
    document.addEventListener('click', event => {
      if (step === 2 && event.composedPath().includes(allowed) && allowed?.getAttribute('href') === '#/admin') {
        advance(3);
      }
    }, {capture:true, signal});
    // The balance preset belongs to the same-origin admin frame.
    document.addEventListener('bg-guide-preset', () => { hasSetBalance = true; schedule(); }, {signal});
    update();
    next.focus();
    return completion;
  }

  async function shareModded(finish) {
    finish();
    if (!TG?.initData || !TG.shareMessage || !TG.isVersionAtLeast?.('8.0')) return;
    try {
      const { id } = await api('/api/welcome/share', { method: 'POST' });
      TG.shareMessage(id);
    } catch {}
  }

  function showReturningShare() {
    return new Promise(resolve => {
      const dialog = h(`<dialog class="modded-welcome" aria-labelledby="returningShareTitle">
        <div class="mw-content">
          <h2 id="returningShareTitle">Можешь поделится этим ботом с другом?⁉️</h2>
          <p>Это очень большая поддержка для нашего проекта, больше рекламы не будет💓</p>
          <button class="btn" id="returningShare">Поделиться</button>
        </div>
      </dialog>`);
      const share = $('#returningShare', dialog);
      let finished = false;
      const finish = () => {
        if (finished) return;
        finished = true;
        dialog.close();
        dialog.remove();
        resolve();
        api('/api/welcome/seen', { method: 'POST' }).catch(() => {});
      };
      dialog.addEventListener('cancel', event => {
        event.preventDefault();
        finish();
      });
      share.onclick = () => {
        share.disabled = true;
        shareModded(finish);
      };
      document.body.append(dialog);
      dialog.showModal();
    });
  }

  function showModdedWelcome(){
    return new Promise(resolve=>{
      const dialog=h(`<dialog class="modded-welcome" aria-labelledby="moddedWelcomeTitle"><div class="mw-content"><h2 id="moddedWelcomeTitle">Привет, спасибо что зашёл в мой Моддед!</h2><p>Я старался чтобы сделать этот проект, поддержи меня подписавшись на <a href="${esc(state.cfg.channelUrl)}" id="mwChannel">${esc(state.cfg.channelUsername)}</a>🙏</p><button class="btn" id="mwConfirm" disabled>Ясно, спасибо (10)</button></div></dialog>`);
      const button=$('#mwConfirm',dialog),previousLocked=state.locked;
      api('/api/welcome/subscription-share').then(({ percent }) => {
        if (!dialog.open || typeof percent !== 'number') return;
        const bars = h(`<div class="mw-subscription">
          ${[['Подписаны', percent], ['Не подписаны', Math.round((100 - percent) * 10) / 10]].map(([label, value]) => `
            <div class="mw-share-row"><span>${label}</span><b>${fmt(value)}%</b>
              <div class="mw-share-track" role="meter" aria-label="${label}" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${value}">
                <span style="width:${value}%"></span>
              </div>
            </div>`).join('')}
        </div>`);
        button.before(bars);
      }).catch(() => {});
      state.welcomeOpen=true;state.locked=true;
      try{TG?.BackButton?.hide();}catch{}
      dialog.addEventListener('cancel',event=>event.preventDefault());
      document.body.append(dialog);dialog.showModal();
      let deadline;
      let timer;
      let reminded = false;
      const tickWelcome=()=>{
        const left=Math.max(0,Math.ceil((deadline-performance.now())/1000));
        button.textContent=left?`Ясно, спасибо (${left})`:'Ясно, спасибо';
        button.disabled=left>0;
        if(!left)clearInterval(timer);
      };
      const startCountdown = seconds => {
        clearInterval(timer);
        deadline = performance.now() + seconds * 1000;
        timer = setInterval(tickWelcome, 100);
        tickWelcome();
      };
      startCountdown(10);
      const finish = () => {
        clearInterval(timer);state.welcomeOpen=false;state.locked=previousLocked;dialog.close();dialog.remove();
        try{if((location.hash||'#/')!=='#/')TG?.BackButton?.show();}catch{}
        resolve();
      };
      button.onclick=async ()=>{
        if(button.disabled||performance.now()<deadline)return;
        if (reminded) {
          button.disabled = true;
          shareModded(finish);
          return;
        }
        if (!reminded) {
          button.disabled = true;
          const subscription = TG?.initData
            ? await api('/api/welcome').catch(() => ({ show: true }))
            : { show: true };
          if (!dialog.open) return;
          if (subscription.show) {
            reminded = true;
            $('#moddedWelcomeTitle', dialog).textContent = 'Ты не подписался..💔';
            $('p', dialog).textContent = 'Можешь хотя-бы поделиться с другом? Мне это очень важно😞';
            if (!reduced) dialog.animate(
              [-8, 7, -5, 3, 0].map(x => ({ transform: `translateX(${x}px)` })),
              { duration: 280, easing: 'ease-out' },
            );
            startCountdown(3);
            return;
          }
        }
        finish();
      };
      $('#mwChannel',dialog).onclick=event=>{
        event.preventDefault();
        const url=state.cfg.channelUrl;
        if(TG?.initData&&TG?.openTelegramLink){TG.openTelegramLink(url);TG.close();}
        else window.open(url,'_blank','noopener,noreferrer');
      };
    });
  }

  if (modeRuntime) {
    function leaveMode() {
      newRender();
      stopTimers();
      minesFx.clear();
      closeSheet();
      ownerDialog?.close();
    }
    window.BGModeRuntime = Object.freeze({
      async open(mode, me, onOwnerClose) {
        leaveMode();
        const render = state.render;
        Object.assign(prefs, loadPrefs());
        state.me = {...me};
        if (mode === 'owner') {
          renderOwner();
          ownerDialog?.addEventListener('close', onOwnerClose, {once: true});
          return;
        }
        state.cfg = await api('/api/config');
        if (stale(render)) return;
        if (mode === 'mines') return renderMines();
        if (mode === 'crash') return renderCrash();
        if (mode === 'pass') return renderPass();
        if (mode === 'square') {
          prefs.squareUpgrade = true;
          return renderUpgrade(new URLSearchParams());
        }
      },
      close: leaveMode,
      startPresence() {
        pollPresence();
        setInterval(pollPresence, 5000);
        document.addEventListener('visibilitychange', pollPresence);
      },
    });
  } else {
    boot();
  }
})();
