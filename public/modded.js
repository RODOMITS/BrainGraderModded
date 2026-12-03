(() => {
  'use strict';

  // Keep the downloaded client intact. Only its local API requests use the adapter.
  const telegram = window.Telegram;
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
      }).catch(() => {});
    }
    return response;
  }
  window.fetch = fetchModded;

  document.documentElement.classList.add('modded-menu-enabled');

  const modes = document.createElement('dialog');
  modes.className = 'modded-admin-dialog modded-modes-dialog';
  modes.innerHTML = `<header><h2>Режимы мода</h2><button class="icon-btn" type="button" aria-label="Закрыть">×</button></header>
    <div class="modded-mode-list">
      <label><input type="checkbox" name="customContent"> Кастомный контент</label>
      <a class="link-btn" href="/modded?section=mines#/mines" data-custom-mode>Мины</a>
      <a class="link-btn" href="/modded?section=crash#/crash" data-custom-mode>Краш</a>
      <a class="link-btn" href="/modded?section=pass#/pass">Grader Pass</a>
    </div>`;
  document.body.append(modes);
  const customContent = modes.querySelector('[name="customContent"]');
  function syncModes() {
    customContent.checked = readModdedSettings().customContent === true;
    modes.querySelectorAll('[data-custom-mode]').forEach(link => { link.hidden = !customContent.checked; });
  }
  function openModes() {
    if (document.body.classList.contains('locked')) return;
    syncModes();
    modes.showModal();
  }
  customContent.addEventListener('change', () => {
    try {
      const settings = readModdedSettings();
      localStorage.setItem('bg_prefs', JSON.stringify({...settings, customContent: customContent.checked}));
    } catch {}
    syncModes();
  });
  modes.querySelector('button').addEventListener('click', () => modes.close());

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
      ${account?.isOwner && readModdedSettings().showOwnerAdmin !== false ? '<a class="menu-item" href="/modded?section=owner#/owner">Овнерка</a>' : ''}
      <button type="button" class="menu-item" data-modes>Режимы мода</button>`;
    group.addEventListener('click', event => {
      const button = event.target.closest('button');
      if (!button) return;
      menu.querySelector('#menuX')?.click();
      if (button.hasAttribute('data-admin')) openAdmin();
      else openModes();
    });
    list.append(group);
  }

  const pleasantKey = 'bg_pleasant_site';
  function readPleasantMode() {
    try { return localStorage.getItem(pleasantKey) === '1'; }
    catch { return false; }
  }

  let pleasant = readPleasantMode();
  function applyPleasantMode() {
    document.documentElement.classList.toggle('modded-pleasant', pleasant);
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
      }
    }
  }).observe(document.body, {childList: true});
})();
