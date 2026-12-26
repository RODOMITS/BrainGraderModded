const adminTG = (window.parent !== window ? window.parent.Telegram?.WebApp : null) || window.Telegram?.WebApp;
const $ = id => document.getElementById(id);
const games = {case:'Кейсы', upgrade:'Апгрейдер', mystery:'Мистери', dice:'Колор Дайс', mines:'Мины'};
const rigModes = {win:'Победа', lose:'Проигрыш', bonus:'Бонус ×10', safe:'Алмаз', bomb:'Бомба'};
const host = document.querySelector('.admin-panels');
const nav = document.querySelector('.admin-tabs');
let adminCatalog = [];
let loadPending;
let adminSnapshot;

function setAdminTelegramColors() {
  for (const method of ['setHeaderColor','setBackgroundColor','setBottomBarColor']) {
    try { adminTG?.[method]?.('#0c1110'); } catch {}
  }
}
try { adminTG?.ready(); adminTG?.onEvent?.('themeChanged', setAdminTelegramColors); } catch {}
setAdminTelegramColors();

function notice(text, error = false) {
  const status = $('message');
  status.style.display = 'block';
  status.style.background = error ? '#632f2f' : '#24372b';
  status.textContent = text;
  window.dispatchEvent(new CustomEvent('admin:notice', {detail:{error}}));
}
async function api(path, body) {
  const headers = {'X-Play-Session': window.playSession};
  try {
    if (JSON.parse(localStorage.getItem('bg_prefs') || '{}')?.customContent === true) headers['X-Custom-Content'] = '1';
  } catch {}
  const init = adminTG?.initData;
  if (init) headers.authorization = 'tma ' + init;
  if (body) headers['Content-Type'] = 'application/json';
  const response = await fetch('/api/' + path, {
    method: body ? 'POST' : 'GET', headers,
    body: body ? JSON.stringify({...body, key: crypto.randomUUID()}) : undefined,
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.message || 'Не удалось выполнить действие');
  if (body && window.parent !== window && ['admin/grant', 'admin/catalog', 'admin/catalog/reset', 'admin/custom-item', 'admin/pass'].includes(path)) {
    window.parent.postMessage({type:'bg-admin-refresh'}, location.origin);
  }
  return data;
}
function option(value, text) {
  const entry = document.createElement('option');
  entry.value = value;
  entry.textContent = text;
  return entry;
}
function fillItems(id) {
  const select = $(id);
  const selected = select.value;
  select.replaceChildren(...adminCatalog.filter(item => id === 'item' || $('rigGame').value === 'case' || !item.coins)
    .map(item => option(item.id, item.name)));
  if ([...select.options].some(entry => entry.value === selected)) select.value = selected;
}
function setBalanceDisplay(balance, input = false) {
  $('balanceNow').textContent = Number(balance).toLocaleString('ru-RU') + ' BG';
  if (input) $('balance').value = balance;
}
function selectPanel(id) {
  const panel = $('panel-' + id);
  if (!panel) return;
  for (const button of nav.children) button.setAttribute('aria-pressed', String(button.dataset.panel === id));
  for (const child of host.children) child.hidden = child !== panel;
  if(id==='events' && !panel.childElementCount) window.mountEventControls(panel,false,api);
  sessionStorage.setItem('bg_admin_tab', id);
  window.dispatchEvent(new CustomEvent('admin:tab', {detail:id}));
}
for (const button of nav.children) button.onclick = () => selectPanel(button.dataset.panel);
const remembered = sessionStorage.getItem('bg_admin_tab');
selectPanel(new URLSearchParams(location.search).has('guide') || !$('panel-' + remembered) ? 'quick' : remembered);

async function load(catalog = true) {
  if (loadPending) {
    await loadPending;
    if (!catalog) return;
  }
  loadPending = (async () => {
    const data = await api('admin/state?compact=1' + (catalog ? '' : '&catalog=0'));
    setBalanceDisplay(data.me.balance, catalog);
    $('inventoryCount').textContent = data.inventoryCount.toLocaleString('ru-RU');
    $('rigTotal').textContent = Object.values(data.nextResults).reduce((n, rig) => n + (rig.remaining ?? 1), 0);
    if (catalog) for (const id of ['balance','balancePreset','balanceSave']) $(id).disabled = false;
    if (data.catalog) {
      adminCatalog = [...data.catalog.items].sort((a, b) => a.price - b.price || a.id - b.id);
      $('catalog').value = JSON.stringify(data.catalog, null, 2);
      for (const id of ['item','rigItem']) fillItems(id);
    }
    for (const game of ['case','upgrade']) $(game + 'ButtonMode').checked = Boolean(data.buttonModes?.[game]);
    adminSnapshot = data;
    window.dispatchEvent(new CustomEvent('admin:data', {detail:{catalog:Boolean(data.catalog)}}));
  })();
  try { await loadPending; } finally { loadPending = null; }
}
function bind(form, action) {
  $(form).onsubmit = async event => {
    event.preventDefault();
    const button = event.submitter;
    if (button.disabled) return;
    button.disabled = true;
    try { await action(); notice('Сохранено'); }
    catch (error) { notice(error.message, true); }
    finally { button.disabled = false; }
  };
}
for (const button of document.querySelectorAll('[data-add]')) {
  button.onclick = () => {
    const field = $('balance');
    if (!field.disabled) field.value = Math.min(Number(field.max), Number(field.value) + Number(button.dataset.add)).toFixed(2);
  };
}
$('balancePreset').onclick = () => {
  $('balance').value = 10000;
  if (window.parent !== window) window.parent.postMessage({type:'bg-admin-preset'}, location.origin);
};
bind('balanceForm', async () => {
  const {balance} = await api('admin/balance', {balance:Number($('balance').value)});
  setBalanceDisplay(balance, true);
  if (window.parent !== window) window.parent.postMessage({type:'bg-admin-balance', balance}, location.origin);
});
bind('grantForm', async () => {
  await api('admin/grant', {itemId:Number($('item').value), qty:Number($('qty').value)});
  await load(false);
});

function updateRigFields() {
  const game = $('rigGame').value;
  const modes = {
    case:['item'], mystery:['item'], upgrade:['win','lose','item'],
    dice:['win','lose','bonus','item'], mines:['safe','bomb'],
  }[game];
  const mode = $('rigMode');
  for (const entry of mode.options) entry.disabled = !modes.includes(entry.value);
  if (!modes.includes(mode.value)) mode.value = modes[0];
  $('rigItemField').hidden = mode.value !== 'item';
  $('rigHitsField').hidden = game !== 'dice' || ['lose','bonus'].includes(mode.value);
}
$('rigGame').onchange = () => { fillItems('rigItem'); updateRigFields(); };
$('rigMode').onchange = updateRigFields;
updateRigFields();
$('rigPresets').onclick = event => {
  const count = event.target.closest('[data-count]');
  if (count) $('rigCount').value = count.dataset.count;
};
bind('rigForm', async () => {
  await api('admin/next-result', {
    game:$('rigGame').value, mode:$('rigMode').value, itemId:Number($('rigItem').value), hits:Number($('rigHits').value), count:Number($('rigCount').value),
  });
  await load(false);
});
for (const game of ['case','upgrade']) {
  const toggle = $(game + 'ButtonMode');
  toggle.onchange = async () => {
    toggle.disabled = true;
    try { await api('admin/button-modes', {game, enabled:toggle.checked}); notice('Сохранено'); }
    catch (error) { toggle.checked = !toggle.checked; notice(error.message, true); }
    finally { toggle.disabled = false; }
  };
}

bind('catalogForm', async () => {
  await api('admin/catalog', JSON.parse($('catalog').value));
  await load();
});
$('importFile').onchange = async event => {
  const file = event.target.files[0];
  if (!file) return;
  try {
    const data = JSON.parse(await file.text());
    $('catalog').value = JSON.stringify(data.catalog || data, null, 2);
    notice('JSON загружен. Нажми «Сохранить каталог».');
  } catch (error) { notice(error.message, true); }
};
$('resetCatalog').onclick = async () => {
  if (!window.confirm('Сбросить свои изменения в каталоге и кейсах?')) return;
  try { await api('admin/catalog/reset', {}); await load(); notice('Личные правки сброшены'); }
  catch (error) { notice(error.message, true); }
};

let previewUrl;
function showCustomPreview(file) {
  if (previewUrl) URL.revokeObjectURL(previewUrl);
  previewUrl = file ? URL.createObjectURL(file) : null;
  const preview = $('customPreview');
  preview.hidden = !file;
  if (file) preview.src = previewUrl;
  else preview.removeAttribute('src');
}
$('customImage').onchange = () => showCustomPreview($('customImage').files[0]);
bind('customForm', async () => {
  const file = $('customImage').files[0];
  if (!file || file.size > 1024 * 1024) throw new Error('Выбери картинку до 1 МБ');
  const imageData = await new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(new Error('Не удалось прочитать картинку'));
    reader.readAsDataURL(file);
  });
  await api('admin/custom-item', {
    name:$('customName').value, price:Number($('customPrice').value), rarity:$('customRarity').value, imageData,
  });
  $('customForm').reset();
  showCustomPreview(null);
  await load();
});

if (window.parent !== window) {
  document.documentElement.classList.add('embedded');
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && !document.querySelector('dialog[open]')) {
      window.parent.postMessage({type:'bg-admin-close'}, location.origin);
    }
  });
}
window.addEventListener('message', event => {
  if (event.origin !== location.origin || event.source !== window.parent || event.data?.type !== 'bg-admin-open') return;
  if (event.data.guide) selectPanel('quick');
  if (adminSnapshot) load(false).then(() => setBalanceDisplay(adminSnapshot.me.balance, true)).catch(error => notice(error.message, true));
});
window.sandboxReady.then(() => load()).catch(error => notice(error.message, true));
