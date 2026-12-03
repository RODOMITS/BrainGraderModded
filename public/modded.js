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
      response.then(value => value.ok ? value.clone().json() : null).then(showOwner).catch(() => {});
    }
    return response;
  }
  window.fetch = fetchModded;

  const toolbar = document.createElement('div');
  toolbar.className = 'modded-toolbar';
  toolbar.innerHTML = `<button type="button" class="icon-btn modded-admin">Админка</button>
    <button type="button" class="icon-btn modded-extra">Режимы мода</button>`;
  document.querySelector('#avatar').before(toolbar);

  const modes = document.createElement('dialog');
  modes.className = 'modded-admin-dialog modded-modes-dialog';
  modes.innerHTML = `<header><h2>Режимы мода</h2><button class="icon-btn" type="button" aria-label="Закрыть">×</button></header>
    <div class="modded-mode-list">
      <label><input type="checkbox" name="customContent"> Кастомный контент</label>
      <a class="link-btn" href="/modded#/mines" data-custom-mode>Мины</a>
      <a class="link-btn" href="/modded#/crash" data-custom-mode>Краш</a>
      <a class="link-btn" href="/modded#/pass">Grader Pass</a>
      <a class="link-btn" href="/modded">Классический клиент мода</a>
    </div>`;
  document.body.append(modes);
  const customContent = modes.querySelector('[name="customContent"]');
  function syncModes() {
    customContent.checked = readModdedSettings().customContent === true;
    modes.querySelectorAll('[data-custom-mode]').forEach(link => { link.hidden = !customContent.checked; });
  }
  toolbar.querySelector('.modded-extra').addEventListener('click', () => {
    if (document.body.classList.contains('locked')) return;
    syncModes();
    modes.showModal();
  });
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
  toolbar.querySelector('button').addEventListener('click', openAdmin);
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
    if (event.target.closest('#topup')) {
      event.preventDefault();
      event.stopImmediatePropagation();
      openAdmin();
    }
  }, true);

  function showOwner(user) {
    if (!user?.isOwner || toolbar.querySelector('.modded-owner')) return;
    const owner = document.createElement('a');
    owner.className = 'icon-btn modded-owner';
    owner.href = '/modded#/owner';
    owner.textContent = 'Овнерка';
    toolbar.append(owner);
  }
})();
