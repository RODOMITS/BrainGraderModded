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
    session = crypto.randomUUID().replaceAll('-', '');
    sessionStorage.setItem('bg_play_session', session);
  }
  window.playSession = session;
  function readModdedSettings() {
    try { return JSON.parse(localStorage.getItem('bg_prefs') || '{}') || {}; }
    catch { return {}; }
  }

  let account = null;
  const nativeFetch = window.fetch.bind(window);
  function fetchModded(input, init) {
    const url = new URL(input instanceof Request ? input.url : input, location.href);
    if (url.origin !== location.origin || !url.pathname.startsWith('/api/')) {
      return nativeFetch(input, init);
    }
    const headers = new Headers(init?.headers || (input instanceof Request ? input.headers : undefined));
    if (headers.get('authorization') === 'tma ' + guestMarker) headers.delete('authorization');
    headers.set('X-BG-Frontend', 'original');
    headers.set('X-Play-Session', session);
    if (readModdedSettings().customContent === true) headers.set('X-Custom-Content', '1');
    const response = nativeFetch(input, {...init, headers});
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
    return response;
  }
  window.fetch = fetchModded;

  document.documentElement.classList.add('modded-menu-enabled');

  const modes = document.createElement('dialog');
  modes.className = 'modded-admin-dialog modded-modes-dialog';
  modes.innerHTML = `<header><h2>Режимы мода</h2><button class="icon-btn" type="button" aria-label="Закрыть">×</button></header>
    <div class="modded-mode-list">
      <div class="set-row modded-custom-row">
        <b>Кастомный контент</b>
        <button type="button" class="sw" role="switch" aria-label="Кастомный контент" data-custom-toggle><i></i></button>
      </div>
      <a class="btn ghost" href="#/mod/mines" data-custom-mode>Мины</a>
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
    admin.showModal();
  }
  admin.querySelector('button').addEventListener('click', () => admin.close());
  admin.addEventListener('close', () => {
    // Refresh the original client's in-memory balance as well as the header.
    if (balanceChanged) location.reload();
  });
  window.addEventListener('message', event => {
    if (event.origin !== location.origin || event.source !== frame.contentWindow) return;
    if (event.data?.type === 'bg-admin-close' && admin.open) admin.close();
    if (event.data?.type === 'bg-admin-balance' && Number.isFinite(event.data.balance)) balanceChanged = true;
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

  const pleasantKey = 'bg_pleasant_site';
  function readPleasantMode() {
    try { return localStorage.getItem(pleasantKey) === '1'; }
    catch { return false; }
  }

  const view = document.querySelector('#view');
  const modeShell = document.createElement('section');
  modeShell.id = 'modded-mode-shell';
  modeShell.hidden = true;
  modeShell.innerHTML = '<a class="back" href="#/">‹ К кейсам</a><div id="modded-mode-view"></div>';
  view.after(modeShell);
  const modeView = modeShell.querySelector('#modded-mode-view');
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
    if (['mines', 'crash', 'square'].includes(mode) && readModdedSettings().customContent !== true) {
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
    if (location.hash.startsWith('#/mod/') && modeNames.has(location.hash.slice('#/mod/'.length))) {
      if (document.body.classList.contains('locked') && !currentMode) return;
      event.stopImmediatePropagation();
    }
    showMode();
  }, true);
  document.addEventListener('DOMContentLoaded', showMode, {once: true});

  const balance = document.querySelector('#balance');
  const balanceFormat = new Intl.NumberFormat('ru-RU', {maximumFractionDigits: 2});
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  let balanceFrame = 0;
  let balanceTimer = 0;
  let displayedBalance;
  let targetBalance;

  function updatePleasantBalance() {
    const next = Number(balance.textContent.replace(/\s/g, '').replace(',', '.'));
    if (!Number.isFinite(next) || next === targetBalance) return;
    cancelAnimationFrame(balanceFrame);
    clearTimeout(balanceTimer);
    const from = displayedBalance;
    targetBalance = next;
    if (!pleasant || from === undefined || reducedMotion.matches ||
        document.hidden || document.documentElement.classList.contains('lite')) {
      displayedBalance = next;
      delete balance.dataset.pleasantValue;
      delete balance.dataset.pleasantGain;
      return;
    }
    if (next > from) {
      balance.dataset.pleasantGain = '';
      balanceTimer = setTimeout(() => { delete balance.dataset.pleasantGain; }, 450);
    } else {
      delete balance.dataset.pleasantGain;
    }
    const start = performance.now();
    function draw(now) {
      const t = Math.min(1, Math.max(0, (now - start) / 420));
      displayedBalance = from + (next - from) * (1 - (1 - t) ** 3);
      if (t < 1) {
        balance.dataset.pleasantValue = balanceFormat.format(displayedBalance);
        balanceFrame = requestAnimationFrame(draw);
      } else {
        displayedBalance = next;
        delete balance.dataset.pleasantValue;
      }
    }
    balance.dataset.pleasantValue = balanceFormat.format(from);
    balanceFrame = requestAnimationFrame(draw);
  }

  let caseScene = null;
  function arrangePleasantCase() {
    const strips = view.querySelector('#strips');
    if (!strips || !view.querySelector('#open:not(.hidden)')) return;
    if (!pleasant) {
      if (caseScene?.contains(strips)) caseScene.replaceWith(strips);
      caseScene = null;
      return;
    }
    if (caseScene?.contains(strips)) return;
    const artwork = view.querySelector('#caseArt img');
    if (!artwork) return;
    caseScene = document.createElement('div');
    caseScene.className = 'pleasant-case-scene';
    const preview = document.createElement('img');
    preview.className = 'pleasant-case-preview';
    preview.alt = '';
    preview.src = artwork.currentSrc || artwork.src;
    preview.setAttribute('aria-hidden', 'true');
    strips.before(caseScene);
    caseScene.append(preview, strips);
  }

  function showInPleasantCase(node) {
    if (!pleasant || !caseScene?.isConnected) return;
    if (node.matches('.cbf')) {
      caseScene.append(node);
    } else if (node.matches('.sheet') && node.querySelector('.result-row')) {
      const overlay = node.previousElementSibling;
      if (overlay?.matches('.overlay')) overlay.classList.add('pleasant-case-scrim');
      node.classList.add('pleasant-case-result');
      caseScene.append(node);
    }
  }

  let pleasant = readPleasantMode();
  function applyPleasantMode() {
    document.documentElement.classList.toggle('modded-pleasant', pleasant);
    if (!pleasant) {
      cancelAnimationFrame(balanceFrame);
      clearTimeout(balanceTimer);
      delete balance.dataset.pleasantValue;
      delete balance.dataset.pleasantGain;
      displayedBalance = targetBalance;
    }
    arrangePleasantCase();
    const toggle = document.querySelector('[data-modded-pleasant]');
    if (toggle) {
      toggle.classList.toggle('on', pleasant);
      toggle.setAttribute('aria-checked', String(pleasant));
    }
  }
  applyPleasantMode();
  window.addEventListener('storage', event => {
    if (event.key !== pleasantKey && event.key !== null) return;
    pleasant = readPleasantMode();
    applyPleasantMode();
  });

  function addPleasantSetting(sheet) {
    const group = sheet.querySelector('.settings > .set-group');
    if (!group || group.querySelector('[data-modded-pleasant]')) return;
    const row = document.createElement('div');
    row.className = 'set-row';
    row.innerHTML = `<div class="grow"><b>Приятный сайт (Концепт)</b></div>
      <button type="button" class="sw" role="switch" aria-label="Приятный сайт (Концепт)" data-modded-pleasant><i></i></button>`;
    row.querySelector('button').addEventListener('click', () => {
      pleasant = !pleasant;
      try { localStorage.setItem(pleasantKey, pleasant ? '1' : '0'); } catch {}
      applyPleasantMode();
    });
    group.append(row);
    applyPleasantMode();
  }

  new MutationObserver(records => {
    for (const record of records) {
      for (const node of record.addedNodes) {
        if (!(node instanceof HTMLElement)) continue;
        if (node.matches('.menu')) addMenuItems(node);
        if (node.matches('.sheet')) addPleasantSetting(node);
        showInPleasantCase(node);
      }
    }
  }).observe(document.body, {childList: true});

  new MutationObserver(arrangePleasantCase).observe(view, {childList: true});
  new MutationObserver(updatePleasantBalance).observe(balance, {childList: true, characterData: true, subtree: true});
  updatePleasantBalance();
})();
