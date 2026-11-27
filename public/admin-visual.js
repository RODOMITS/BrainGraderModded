const fmtAdmin = value => Number(value).toLocaleString('ru-RU', {maximumFractionDigits:2});
const safeAdmin = value => String(value ?? '').replace(/[&<>"']/g, char =>
  ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
const rarityNames = {common:'Common', rare:'Rare', epic:'Epic', legendary:'Legendary', og:'OG'};
const art = item => `<img loading="lazy" src="${safeAdmin(item.image)}" alt="">`;
const priceTag = item => `<span class="card-price"><img src="/img/coin.webp" alt="BG">${fmtAdmin(item.price)}</span>`;

function card(item, selected = false) {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = selected ? 'brain-card selected' : 'brain-card';
  button.innerHTML = `<span class="rarity-label rarity-${safeAdmin(item.rarity)}">${safeAdmin(rarityNames[item.rarity] || 'Кейс')}</span>
    ${art(item)}<b>${safeAdmin(item.name)}</b>${priceTag(item)}`;
  return button;
}
function dialog() {
  const element = document.createElement('dialog');
  element.className = 'picker-dialog';
  document.body.append(element);
  return element;
}
const picker = dialog();
const editor = dialog();
const heading = title => `<div class="picker-head"><div class="picker-title"><h2>${title}</h2><button type="button" data-close aria-label="Закрыть">×</button></div></div>`;

picker.innerHTML = heading('Выбрать предмет') + `<div class="picker-filters">
  <input type="search" placeholder="Поиск предмета" aria-label="Поиск предмета">
  <select aria-label="Редкость"><option value="">Все редкости</option>${Object.entries(rarityNames).map(([key, name]) => `<option value="${key}">${name}</option>`).join('')}</select>
  <select aria-label="Сортировка"><option value="asc">Сначала дешевле</option><option value="desc">Сначала дороже</option><option value="name">По названию</option></select>
</div><div class="item-gallery"></div>`;
picker.querySelector('[data-close]').onclick = () => picker.close();
const [search, rarity, sort] = picker.querySelectorAll('input,select');
let currentPicker;
function drawPicker() {
  const term = search.value.trim().toLowerCase();
  const items = currentPicker.items.filter(item =>
    (!rarity.value || item.rarity === rarity.value) && item.name.toLowerCase().includes(term));
  items.sort((a,b) => sort.value === 'name' ? a.name.localeCompare(b.name) :
    sort.value === 'desc' ? b.price - a.price : a.price - b.price);
  const grid = picker.querySelector('.item-gallery');
  grid.replaceChildren(...items.map(item => {
    const button = card(item, item.id === currentPicker.selected);
    button.onclick = () => { picker.close(); currentPicker.choose(item); };
    return button;
  }));
  if (!items.length) grid.innerHTML = '<p class="gallery-empty">Предметы не найдены</p>';
}
function pick(items, selected, choose) {
  if (!items.length) return notice('Нет доступных предметов', true);
  currentPicker = {items, selected, choose};
  search.value = rarity.value = '';
  drawPicker();
  picker.showModal();
  search.focus({preventScroll:true});
}
for (const field of [search, rarity, sort]) field.oninput = drawPicker;

const pickerRefresh = [];
for (const id of ['item','rigItem']) {
  const select = $(id);
  select.hidden = true;
  const trigger = document.createElement('button');
  trigger.type = 'button';
  trigger.className = 'visual-picker';
  trigger.setAttribute('aria-label', 'Выбрать предмет');
  select.after(trigger);
  function sync() {
    const item = adminCatalog.find(entry => entry.id === Number(select.value));
    trigger.disabled = !item;
    trigger.innerHTML = item ? `${art(item)}<span><b>${safeAdmin(item.name)}</b>${priceTag(item)}</span><small class="choose-label">Выбрать</small>` : '<span>Загружаем предметы…</span>';
  }
  trigger.onclick = () => {
    const ids = new Set([...select.options].map(entry => Number(entry.value)));
    pick(adminCatalog.filter(item => ids.has(item.id)), Number(select.value), item => {
      select.value = item.id;
      sync();
    });
  };
  new MutationObserver(sync).observe(select, {childList:true});
  pickerRefresh.push(sync);
  sync();
}
for (const id of ['rigGame','rigMode','rigHits']) {
  const select = $(id);
  const choices = document.createElement('div');
  choices.className = 'choice-strip';
  select.hidden = true;
  select.after(choices);
  function sync() {
    choices.replaceChildren(...[...select.options].filter(entry => !entry.disabled).map(entry => {
      const button = document.createElement('button');
      button.type = 'button';
      button.textContent = entry.textContent;
      button.setAttribute('aria-pressed', String(entry.value === select.value));
      button.onclick = () => {
        select.value = entry.value;
        select.dispatchEvent(new Event('change'));
      };
      return button;
    }));
  }
  select.addEventListener('change', sync);
  new MutationObserver(sync).observe(select, {subtree:true, attributes:true, attributeFilter:['disabled']});
  sync();
}

const draft = () => JSON.parse($('catalog').value);
let itemGalleryDirty = true;
let caseGalleryDirty = true;

function drawCatalog(kind) {
  const isCase = kind === 'cases';
  const prefix = isCase ? 'case' : 'item';
  const grid = $(prefix + 'CatalogGallery');
  if (!$('catalog').value) return;
  const term = $(prefix + 'CatalogSearch').value.trim().toLowerCase();
  const entries = draft()[kind].filter(item => item.category !== 'named' &&
    item.name.toLowerCase().includes(term)).sort((a,b) => a.price - b.price || a.id - b.id);
  grid.replaceChildren(...entries.map(item => {
    const button = card(item);
    button.onclick = () => editCatalog(item.id, kind);
    return button;
  }));
  if (!entries.length) grid.innerHTML = '<p class="gallery-empty">Ничего не найдено</p>';
  if (isCase) caseGalleryDirty = false;
  else itemGalleryDirty = false;
}
$('caseCatalogSearch').oninput = () => drawCatalog('cases');
$('itemCatalogSearch').oninput = () => drawCatalog('items');
function drawCurrentCatalog() {
  if (!$('panel-cases').hidden && caseGalleryDirty) drawCatalog('cases');
  if (!$('panel-catalog').hidden && itemGalleryDirty) drawCatalog('items');
}
window.addEventListener('admin:tab', drawCurrentCatalog);

function editCatalog(id, kind) {
  const data = draft();
  const entry = data[kind].find(item => item.id === id);
  if (!entry) return;
  const isCase = kind === 'cases';
  const raritySelect = `<label>Редкость<select name="rarity">${Object.entries(rarityNames).map(([key, label]) =>
    `<option value="${key}" ${entry.rarity === key ? 'selected' : ''}>${label}</option>`).join('')}</select></label>`;
  editor.innerHTML = heading(isCase ? 'Настройка кейса' : 'Настройка предмета') +
    `<div class="edit-hero">${art(entry)}<div><h2>${safeAdmin(entry.name)}</h2>${priceTag(entry)}</div></div>
    <form>
      <div class="edit-fields">
        <label class="wide">Название<input name="name" value="${safeAdmin(entry.name)}" required maxlength="${isCase ? 100 : 500}"></label>
        <label>Цена, BG<input name="price" type="number" min="${isCase ? 0 : .01}" step=".01" value="${entry.price}" required></label>
        ${!isCase ? raritySelect : ''}
        ${isCase && entry.limit ? `<label>Лимит открытий<input name="limit" type="number" min="1" value="${entry.limit}" required></label>` : ''}
        <label class="wide">Картинка<input name="image" value="${safeAdmin(entry.image)}" required></label>
      </div>
      ${isCase ? '<div class="case-contents"><h2>Предметы и шансы</h2><div id="caseEditRows"></div><button class="secondary" type="button" id="caseAdd">Добавить предмет</button></div>' : ''}
      <p class="edit-error" role="status"></p>
      <div class="edit-footer"><button type="button" class="secondary" data-close>Отмена</button><button type="submit">Сохранить изменения</button></div>
    </form>`;
  for (const close of editor.querySelectorAll('[data-close]')) close.onclick = () => editor.close();
  if (isCase) editCaseContents(entry, data.items);
  editor.querySelector('form').onsubmit = async event => {
    event.preventDefault();
    const fields = new FormData(event.target);
    Object.assign(entry, {name:fields.get('name'), price:Number(fields.get('price')), image:fields.get('image')});
    if (!isCase) entry.rarity = fields.get('rarity');
    if (fields.has('limit')) entry.limit = Number(fields.get('limit'));
    const errorLabel = editor.querySelector('.edit-error');
    if (isCase && (!entry.items.length || entry.items.some(row => !Number.isFinite(row.weight) || row.weight <= 0))) {
      errorLabel.textContent = 'Добавь предметы и укажи положительные веса.';
      return;
    }
    event.submitter.disabled = true;
    try {
      await api('admin/catalog', data);
      await load();
      editor.close();
      notice('Изменения сохранены');
    } catch (error) { errorLabel.textContent = error.message; }
    finally { event.submitter.disabled = false; }
  };
  editor.showModal();
}

function editCaseContents(entry, items) {
  const byId = new Map(items.map(item => [item.id, item]));
  const rows = $('caseEditRows');
  function percentages() {
    const total = entry.items.reduce((sum,row) => sum + (row.weight || 0), 0);
    [...rows.children].forEach((row,index) => {
      row.querySelector('output').textContent = total ? fmtAdmin(100 * entry.items[index].weight / total) + '%' : '—';
    });
  }
  function draw() {
    rows.replaceChildren(...entry.items.map((drop,index) => {
      const item = byId.get(drop.itemId);
      const row = document.createElement('div');
      row.className = 'case-content';
      row.innerHTML = `${item ? art(item) : ''}<span>${safeAdmin(item?.name || drop.itemId)}</span>
        <input aria-label="Вес выпадения" type="number" min=".01" max="1000000" step="any" value="${drop.weight}">
        <output aria-label="Шанс"></output><button type="button" aria-label="Удалить из кейса">×</button>`;
      row.querySelector('input').oninput = event => { drop.weight = Number(event.target.value); percentages(); };
      row.querySelector('button').onclick = () => { entry.items.splice(index,1); draw(); };
      return row;
    }));
    percentages();
  }
  $('caseAdd').onclick = () => {
    const used = new Set(entry.items.map(drop => drop.itemId));
    pick(items.filter(item => !used.has(item.id)), null, item => {
      entry.items.push({itemId:item.id, weight:1});
      draw();
    });
  };
  draw();
}
function drawQueue() {
  if (!adminSnapshot) return;
  const queue = $('rigStatus');
  queue.replaceChildren(...Object.entries(adminSnapshot.nextResults).map(([game,result]) => {
    const row = document.createElement('div');
    row.className = 'queued-rig';
    row.innerHTML = `${result.item ? art(result.item) : ''}<span><b>${safeAdmin(games[game])}</b><small>${safeAdmin(result.item?.name || rigModes[result.mode])} · осталось ${result.remaining ?? 1}</small></span><button type="button" class="secondary" aria-label="Убрать результат">×</button>`;
    const close = row.querySelector('button');
    close.onclick = async () => {
      close.disabled = true;
      try { await api('admin/next-result/cancel', {game}); await load(false); }
      catch (error) { notice(error.message, true); close.disabled = false; }
    };
    return row;
  }));
  if (!queue.childElementCount) queue.textContent = 'Ничего не запланировано';
}
window.addEventListener('admin:data', event => {
  if (event.detail.catalog) {
    itemGalleryDirty = caseGalleryDirty = true;
    pickerRefresh.forEach(sync => sync());
    drawCurrentCatalog();
  }
  drawQueue();
});

const adminFeedback = (() => {
  if (window.parent !== window && window.parent.BGAdminFeedback) return window.parent.BGAdminFeedback;
  if (!window.BGCreateAudio) return null;
  const prefs = () => {
    try { return JSON.parse(localStorage.getItem('bg_prefs') || '{}') || {}; } catch { return {}; }
  };
  const audio = window.BGCreateAudio({
    get sound() { return prefs().sound !== false; },
    get volume() { return prefs().volume ?? 60; },
  });
  return {unlock:() => audio.unlock(), click:value => audio.click(value),
    success:() => audio.chime(.7), error:() => audio.upLose()};
})();
if (adminFeedback) {
  document.addEventListener('pointerdown', () => adminFeedback.unlock(), {capture:true});
  document.addEventListener('click', event => {
    if (event.target.closest('button,a[href],summary')) adminFeedback.click(1);
  }, {capture:true});
}
let noticeTimer;
window.addEventListener('admin:notice', event => {
  const error = event.detail.error;
  adminFeedback?.[error ? 'error' : 'success']();
  clearTimeout(noticeTimer);
  noticeTimer = setTimeout(() => { $('message').style.display = 'none'; }, error ? 6000 : 3500);
});
