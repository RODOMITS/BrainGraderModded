// The same editor is mounted in the personal iframe and the owner dialog.
window.mountEventControls = async function mountEventControls(host, owner, request) {
  host.replaceChildren();
  const url = owner ? 'owner/control' : 'admin/control';
  const status = document.createElement('p');
  status.setAttribute('role','status');
  status.textContent = 'Загрузка…';
  host.append(status);
  const ctx = await request(url).catch(error => { status.textContent=error.message; });
  if (!ctx) return;
  status.textContent = owner ? 'Общие настройки для всех игроков' : 'Только для твоего аккаунта';
  const make = (parent, tag, text) => {
    const el = document.createElement(tag);
    if (text != null) el.textContent = text;
    parent.append(el);
    return el;
  };
  function card(title) {
    const section=make(host,'section');
    section.className='event-card';
    make(section,'h3',title);
    return section;
  }
  function form(parent,kind,buttonText,fields) {
    const box=make(parent,'form');
    const inputs={};
    for(const [name,label,value,type='number'] of fields){
      const wrapper=make(box,'label',label);
      const select=Array.isArray(value);
      const input=make(wrapper,select?'select':'input');
      input.name=name;
      if(select) for(const entry of value) input.append(new Option(entry.name,entry.id));
      else {input.type=type;input.value=value;}
      inputs[name]=input;
    }
    const submit=make(box,'button',buttonText);
    submit.className='btn';
    const note=make(box,'small');
    note.setAttribute('role','status');
    box.onsubmit=async event=>{
      event.preventDefault();
      if(submit.disabled)return;
      const body={kind};
      for(const [name,input] of Object.entries(inputs)){
        if(input.disabled)continue;
        body[name]=input.type==='number'?input.valueAsNumber:input.type==='checkbox'?input.checked:input.value;
      }
      if(kind==='rules'){
        for(const key of ['start','end']) body[key]=Date.parse(body[key])/1000;
        body.prizes=body.prizes.trim()?body.prizes.split(',').map(Number):[];
      }
      submit.disabled=true;
      note.textContent='Сохраняю…';
      try {
        const result=await request(url,body);
        if(kind==='toggleIce'){ window.mountEventControls(host,owner,request); return; }
        note.textContent=kind==='live' && body.action==='start' ? (result.on?'Событие началось':'Запланировано'):'Готово';
        if(result.flakes!=null)status.textContent='Снежинки · '+result.flakes;
        if(!owner)window.parent.postMessage({type:'bg-admin-refresh'},location.origin);
        else window.dispatchEvent(new Event('live-refresh'));
      } catch(error){note.textContent=error.message;}
      finally{submit.disabled=false;}
    };
    return inputs;
  }
  const studio=card(owner?'Админ Абьюз · для всех':'Личный Админ Абьюз');
  const actions={start:'Запустить',announce:'Объявление',poll:'Голосование',riddle:'Загадка',guess:'Угадай цену',drop:'Раздать предмет',luck:'Удача',stop:'Завершить'};
  const editor=form(studio,'live','Выполнить',[
    ['action','Действие',Object.entries(actions).map(([id,name])=>({id,name}))],
    ['text','Название, текст или вопрос','','text'],['answer','Ответ или варианты через |','','text'],
    ['item','Брейнрот',ctx.items],['count','Получателей',1],['mult','Множитель веса дорогих призов',2],
    ['delay','Отложить на секунды',0],['duration','Длительность в секундах',300]]);
  const visible={start:'text delay duration',announce:'text',poll:'text answer duration',riddle:'text answer item',guess:'item duration',drop:owner?'item count':'item',luck:'mult duration',stop:''};
  editor.action.onchange=()=>{
    const fields=visible[editor.action.value].split(' ');
    for(const [k,input] of Object.entries(editor)){
      input.parentElement.hidden=input.disabled=k!=='action'&&!fields.includes(k);
    }
  };
  editor.action.onchange();
  if(!owner){
    const awards=card('Снежинки · '+ctx.flakes);
    form(awards,'flakes','Начислить',[['amount','Количество',100]]);
    form(awards,'unlock','Открыть все рамки',[]);
    if(ctx.iceEnabled) form(card('Ледяной сейф'),'safe','Выдать сейф',[['case','Содержимое',ctx.cases],['instant','Сразу разморозить','','checkbox']]);
    return;
  }
  const cfg=ctx.config, ice=cfg.ice||{};
  const stamp=secs=>{
    const date=new Date(secs*1000);
    return new Date(date.getTime()-date.getTimezoneOffset()*60000).toISOString().slice(0,16);
  };
  const settings=card('Сезон и сейфы');
  form(settings,'toggleIce',ctx.iceEnabled?'Завершить ледяные сейфы':'Включить ледяные сейфы',[]);
  if(ctx.iceEnabled) form(settings,'launch','Запустить розыгрыш сейфа',[]);
  form(settings,'rules','Сохранить правила',[
    ['start','Начало по местному времени',stamp(cfg.start||Date.now()/1000-86400),'datetime-local'],
    ['end','Конец по местному времени',stamp(cfg.end||1893456000),'datetime-local'],
    ['rate','BG за одну снежинку',cfg.rate||10],['reward','Награда за задание (пусто — по условиям задания)',cfg.reward||''],
    ['interval','Интервал подарков, сек.',cfg.interval||300],
    ['prizes','Призы топ-3 в BG через запятую (пусто — стандартный топ-10)',(cfg.prizes||[]).join(', '),'text'],
    ['guard','Цена снеговика',ice.guardPrice||25],['thaw','Цена разморозки',ice.thawPrice||50],
    ['hours','Часов до оттаивания',ice.thawHours||12],['tries','Попыток взлома',ice.hackMax||3]]);
  const offers=form(card('Магазин события'),'price','Сохранить цену',[
    ['offer','Предложение',ctx.shop.map(x=>({id:x.key,name:x.name}))],['price','Цена в снежинках',1]]);
  offers.offer.onchange=()=>{offers.price.value=ctx.shop.find(x=>x.key===offers.offer.value)?.cost||1;};
  offers.offer.onchange();
};
