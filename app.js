'use strict';
const $=id=>document.getElementById(id), esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const dateKey=d=>[d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');
const today=()=>dateKey(new Date()), offset=n=>{const d=new Date();d.setDate(d.getDate()+n);return dateKey(d)}, fmt=d=>d.split('-').reverse().join('.');
const types=['Оплата','Передоплата','Доплата'], tabs=['Графік оплат','Перевізники','Угоди','Історія змін','Налаштування'], icons=['▦','▤','▧','◷','⚙'];
const roleName={admin:'Адміністратор',accountant:'Бухгалтер'};

// ---------- Supabase ----------
const CFG=window.FURA_PAY_CONFIG||{};
const needPassword=/type=(invite|recovery)/.test(location.hash); // посилання із листа-запрошення / відновлення
const sb=supabase.createClient(CFG.url,CFG.anonKey);
let state={deals:[],history:[]},profile=null,users=[],tab=0,editing=null,draft=[],timer;
const known=new Set(); // назви, отримані з FURA CRM

function toast(s){$('toast').textContent=s;$('toast').classList.remove('hidden');clearTimeout(timer);timer=setTimeout(()=>$('toast').classList.add('hidden'),3500)}
async function fnError(error){try{const b=await error.context.json();return b.error||error.message}catch{return error.message||'Помилка'}}

// ---------- Вхід ----------
function show(screen){for(const s of ['loginScreen','pwScreen','shell'])$(s).classList.toggle('hidden',s!==screen)}
function showLogin(msg=''){show('loginScreen');$('loginError').textContent=msg;$('loginEmail').focus()}
function showPassword(canCancel=false){show('pwScreen');$('pwError').textContent='';$('pw1').value=$('pw2').value='';$('pwCancel').classList.toggle('hidden',!canCancel);$('pw1').focus()}

$('loginForm').onsubmit=async e=>{e.preventDefault();$('loginBtn').disabled=true;$('loginError').textContent='';
  const {error}=await sb.auth.signInWithPassword({email:$('loginEmail').value.trim(),password:$('loginPass').value});
  $('loginBtn').disabled=false;if(error){$('loginError').textContent='Невірний email або пароль.';return}
  $('loginPass').value='';await enter()};
$('forgot').onclick=async()=>{const email=$('loginEmail').value.trim();if(!email){$('loginError').textContent='Спочатку введіть email.';return}
  const {error}=await sb.auth.resetPasswordForEmail(email,{redirectTo:location.origin+location.pathname});
  $('loginError').textContent=error?'Не вдалося надіслати лист. Зверніться до адміністратора.':'Якщо такий користувач є, лист для зміни пароля надіслано.'};
$('pwForm').onsubmit=async e=>{e.preventDefault();const a=$('pw1').value,b=$('pw2').value;
  if(a.length<8){$('pwError').textContent='Щонайменше 8 символів.';return}if(a!==b){$('pwError').textContent='Паролі не збігаються.';return}
  $('pwBtn').disabled=true;const {error}=await sb.auth.updateUser({password:a});$('pwBtn').disabled=false;
  if(error){$('pwError').textContent='Не вдалося змінити пароль: '+error.message;return}
  history.replaceState(null,'',location.pathname);toast('Пароль збережено');await enter()};
$('pwCancel').onclick=()=>show('shell');
$('logout').onclick=async()=>{await sb.auth.signOut();state={deals:[],history:[]};profile=null;showLogin()};
sb.auth.onAuthStateChange(ev=>{if(ev==='PASSWORD_RECOVERY')showPassword()});

async function enter(){
  const {data:{user}}=await sb.auth.getUser();if(!user)return showLogin();
  const {data:p}=await sb.from('profiles').select('id,email,full_name,role,active').eq('id',user.id).maybeSingle();
  if(!p||!p.active){await sb.auth.signOut();return showLogin('Доступ вимкнено. Зверніться до адміністратора.')}
  profile=p;const name=p.full_name||p.email;
  $('avatar').textContent=(name[0]||'·').toUpperCase();$('who').textContent=name+' · '+(roleName[p.role]||p.role);
  $('sideName').textContent=name;$('sideRole').textContent=roleName[p.role]||p.role;
  show('shell');render();await load();
}
async function boot(){
  if(!CFG.url||/ВАШ/.test(CFG.url+CFG.anonKey)){showLogin('Сайт ще не підключено до бази: заповніть config.js.');$('loginBtn').disabled=true;return}
  const {data:{session}}=await sb.auth.getSession();
  if(!session)return showLogin();
  if(needPassword)return showPassword();
  await enter();
}

// ---------- Дані ----------
async function load(){
  const [d,h]=await Promise.all([
    sb.from('deals').select('id,carrier,number,payments(type,pct,invoices,pay_date)'),
    sb.from('history').select('action,detail,user_name,created_at').order('created_at',{ascending:false}).limit(300)]);
  if(d.error||h.error){toast('Не вдалося завантажити дані');return}
  state={deals:d.data.map(x=>({id:x.id,carrier:x.carrier,number:x.number,number:x.number||'',payments:x.payments.map(p=>({type:p.type,pct:p.pct==null?'':+p.pct,invoices:p.invoices||1,date:p.pay_date}))})),
    history:h.data.map(x=>({action:x.action,detail:x.detail||'',who:x.user_name||'',time:new Date(x.created_at).toLocaleString('uk-UA')}))};
  if(profile?.role==='admin'){const u=await sb.from('profiles').select('id,email,full_name,role,active').order('created_at');users=u.data||[]}
  render();
}

// ---------- Інтерфейс ----------
function nav(){for(const n of ['nav','mobileNav']){$(n).innerHTML=tabs.map((t,i)=>'<button data-tab="'+i+'" class="'+(tab===i?'active':'')+'">'+(n==='nav'?'<span class="ico">'+icons[i]+'</span>':'')+t+'</button>').join('');$(n).querySelectorAll('button').forEach(b=>b.onclick=()=>{tab=+b.dataset.tab;$('search').value='';$('type').value='';$('period').value='all';render()})}}
function pill(p){return '<span class="pill '+({Оплата:'pay',Передоплата:'pre',Доплата:'extra'}[p.type])+'">'+esc(p.type)+'</span>'}
function monthKey(n){const d=new Date();d.setDate(1);d.setMonth(d.getMonth()+n);return dateKey(d).slice(0,7)}
function inPeriod(d,period){const t=today();switch(period){case 'overdue':return d<t;case 'today':return d===t;case 'tomorrow':return d===offset(1);case 'week':return d>=t&&d<=offset(6);case 'month':return d.slice(0,7)===monthKey(0);case 'nextmonth':return d.slice(0,7)===monthKey(1);case 'custom':{const f=$('dFrom').value,to=$('dTo').value;return (!f||d>=f)&&(!to||d<=to)}default:return true}}
function render(){nav();$('heading').textContent=tabs[tab];$('crumb').textContent=tabs[tab];$('subtitle').textContent=['Планування платежів перевізникам','Перевізники, з якими є угоди','Графіки платежів за угодами','Хто, коли і що змінив','Акаунт і користувачі'][tab];$('add').classList.toggle('hidden',tab>2);$('stats').classList.toggle('hidden',tab!==0);$('filters').classList.toggle('hidden',tab>2);$('period').classList.toggle('hidden',tab!==0);$('range').classList.toggle('hidden',tab!==0||$('period').value!=='custom');$('type').classList.toggle('hidden',tab===1);$('footnote').parentElement.classList.toggle('hidden',tab===4);$('listHeading').textContent=['Заплановані платежі','Перевізники','Угоди','Журнал дій','Налаштування'][tab];
const all=state.deals.flatMap(d=>d.payments.map(p=>({...p,carrier:d.carrier,number:d.number,id:d.id})));$('stats').innerHTML=[['На сьогодні',all.filter(p=>p.date===today()).length,'◷'],['Перевізники',new Set(state.deals.map(d=>d.carrier)).size,'▤'],['Заплановано',all.filter(p=>p.date>=today()).length,'▦']].map(([t,v,i])=>'<div class="stat"><div><span>'+t+'</span><strong>'+v+'</strong></div><em>'+i+'</em></div>').join('');
const q=$('search').value.trim().toLowerCase(),type=$('type').value,period=$('period').value;
if(tab===3){$('count').textContent=state.history.length+' записів';$('rows').innerHTML=state.history.length?state.history.map(h=>'<div class="section-row"><div><b>'+esc(h.action)+'</b><p class="help">'+esc(h.detail)+'</p></div><span class="help">'+esc(h.time)+(h.who?'<br>'+esc(h.who):'')+'</span></div>').join(''):'<div class="empty">Історія змін поки порожня.</div>';return}
if(tab===4){renderSettings();return}
if(tab===1){const names=[...new Set(state.deals.map(d=>d.carrier))].sort((a,b)=>a.localeCompare(b,'uk'));const list=names.filter(n=>n.toLowerCase().includes(q)||state.deals.some(d=>d.carrier===n&&d.number.toLowerCase().includes(q)));$('count').textContent=list.length+' перевізників';$('rows').innerHTML=list.map(n=>{const ds=state.deals.filter(d=>d.carrier===n);return '<div class="section-row"><div><b>'+esc(n)+'</b><span class="help">'+ds.length+' угод · '+ds.reduce((s,d)=>s+d.payments.length,0)+' платежів</span></div><button class="secondary small-btn" data-carrier="'+esc(n)+'">Переглянути</button></div>'}).join('')||'<div class="empty">'+(names.length?'Перевізників не знайдено':'Поки немає жодної угоди')+'</div>';$('rows').querySelectorAll('[data-carrier]').forEach(b=>b.onclick=()=>{tab=2;$('search').value=b.dataset.carrier;render()});return}
let data=all.filter(p=>(p.carrier+' '+p.number).toLowerCase().includes(q)&&(!type||p.type===type)&&(tab!==0||inPeriod(p.date,period))).sort((a,b)=>a.date.localeCompare(b.date)||a.carrier.localeCompare(b.carrier));$('count').textContent=data.length+' платежів';let groups=new Map;for(const p of data){let g=tab===0?p.date:p.id;if(!groups.has(g))groups.set(g,[]);groups.get(g).push(p)}$('rows').innerHTML=data.length?'<div class="column-head"><span>Перевізник</span><span>№ угоди</span><span>Тип платежу</span><span>Частка</span><span></span></div>'+[...groups].map(([g,ps])=>'<div class="group"><span>'+(tab===0?'▦ &nbsp; <button class="pick" data-day="'+g+'" title="Показати лише цей день">'+fmt(g)+'</button>'+(g===today()?' · Сьогодні':g<today()?' · <span class="danger">минула дата</span>':''):(ps[0].number?'Угода № '+esc(ps[0].number):'Угода без номера'))+'</span><small>'+ps.length+' платежів</small></div>'+ps.map(p=>'<div class="record"><div class="carrier">'+esc(p.carrier)+(tab===2?'<div class="date-line">'+fmt(p.date)+'</div>':'')+'</div><div class="deal">'+(p.number?'№ '+esc(p.number):'—')+'</div><div class="type">'+pill(p)+(p.invoices>1?' <span class="inv">'+p.invoices+' рах.</span>':'')+'</div><div class="pct">'+(p.pct===''?'—':p.pct+'%')+'</div><button class="edit" data-edit="'+esc(p.id)+'" aria-label="Редагувати угоду '+esc(p.number||p.carrier)+'">✎</button></div>').join('')).join(''):'<div class="empty">'+(state.deals.length?'Записів не знайдено':'Платежів поки немає. Натисніть «Додати угоду».')+'</div>';$('rows').querySelectorAll('[data-edit]').forEach(b=>b.onclick=()=>open(b.dataset.edit));$('rows').querySelectorAll('[data-day]').forEach(b=>b.onclick=()=>{$('period').value='custom';$('dFrom').value=$('dTo').value=b.dataset.day;render()})}

function renderSettings(){
  $('count').textContent='';
  let h='<div class="section-row"><div><b>'+esc(profile?.full_name||profile?.email||'')+'</b><span class="help">'+esc(profile?.email||'')+' · '+esc(roleName[profile?.role]||'')+'</span></div><div style="display:flex;gap:8px;flex-wrap:wrap"><button class="secondary small-btn" id="changePw">Змінити пароль</button><button class="secondary small-btn" id="logout2">Вийти</button></div></div>';
  if(profile?.role==='admin'){
    h+='<div class="section-row"><div><b>Користувачі</b><span class="help">Реєстрації на сайті немає — додавайте людей тут. З тимчасовим паролем акаунт створюється одразу; без пароля надсилається лист-запрошення.</span></div></div>';
    h+='<form class="invite" id="inviteForm"><input class="field" id="invEmail" type="email" placeholder="Email" required aria-label="Email"><input class="field" id="invName" placeholder="ПІБ" aria-label="ПІБ"><input class="field" id="invPass" type="text" placeholder="Тимчасовий пароль" minlength="8" autocomplete="off" aria-label="Тимчасовий пароль"><button class="primary" id="invBtn" type="submit">＋ Додати</button></form>';
    h+=users.map(u=>'<div class="users-row"><b>'+esc(u.full_name||'—')+'</b><span class="em help">'+esc(u.email)+'</span><span>'+esc(roleName[u.role]||u.role)+' · <span class="'+(u.active?'badge-on':'badge-off')+'">'+(u.active?'активний':'вимкнено')+'</span></span>'+(u.id===profile.id?'<span class="help">це ви</span>':'<button class="secondary small-btn" data-toggle="'+esc(u.id)+'">'+(u.active?'Вимкнути доступ':'Увімкнути')+'</button>')+'</div>').join('');
  }
  $('rows').innerHTML=h;
  $('changePw').onclick=()=>showPassword(true);$('logout2').onclick=()=>$('logout').click();
  if(profile?.role!=='admin')return;
  $('inviteForm').onsubmit=async e=>{e.preventDefault();const pass=$('invPass').value;if(pass&&pass.length<8){toast('Пароль — щонайменше 8 символів');return}
    $('invBtn').disabled=true;const {error}=await sb.functions.invoke('invite-user',{body:{email:$('invEmail').value.trim(),full_name:$('invName').value.trim(),password:pass}});$('invBtn').disabled=false;
    if(error){toast(await fnError(error));return}toast(pass?'Користувача створено. Передайте йому email і пароль.':'Запрошення надіслано');await load()};
  $('rows').querySelectorAll('[data-toggle]').forEach(b=>b.onclick=async()=>{const u=users.find(x=>x.id===b.dataset.toggle);if(!u)return;
    const {error}=await sb.from('profiles').update({active:!u.active}).eq('id',u.id);if(error){toast('Не вдалося змінити доступ');return}toast(u.active?'Доступ вимкнено':'Доступ увімкнено');await load()});
}

// ---------- Підказка перевізників із FURA CRM ----------
let searchTimer,lastQuery='';
$('carrier').addEventListener('input',()=>{clearTimeout(searchTimer);const q=$('carrier').value.trim();if(q.length<2||known.has(q))return;
  searchTimer=setTimeout(async()=>{if(q===lastQuery)return;lastQuery=q;
    const {data,error}=await sb.functions.invoke('carriers-search',{body:{q}});
    if(error||!data){toast('Не вдалося отримати перевізників з FURA');return}
    data.names.forEach(n=>known.add(n));if($('carrier').value.trim()!==q)return;
    $('carriers').innerHTML=data.names.map(n=>'<option value="'+esc(n)+'"></option>').join('')},250)});

// ---------- Форма угоди ----------
function newDeal(){return {number:'',payments:[{type:'Оплата',pct:'100',invoices:'1',date:today()}]}}
function open(did){editing=did||null;const d=state.deals.find(d=>d.id===did);draft=d?[{number:d.number,payments:d.payments.map(p=>({...p}))}]:[newDeal()];$('formTitle').textContent=d?'Редагувати угоду':'Нова угода';$('carrier').value=d?d.carrier:'';$('carriers').innerHTML='';$('moreDeals').classList.toggle('hidden',!!d);$('delete').classList.toggle('hidden',!d);$('formError').textContent='';$('save').disabled=false;drawDraft();$('overlay').classList.add('open');$('carrier').focus()}
function drawDraft(){$('dealBlocks').innerHTML=draft.map((d,i)=>'<div class="deal-block"><div class="block-head"><label for="num'+i+'">Номер угоди <span class="help" style="font-weight:400">(необов\'язково)</span></label><button class="edit" data-remove-deal="'+i+'" '+(draft.length===1?'disabled':'')+' aria-label="Видалити угоду з форми">×</button></div><input class="field" style="width:100%" id="num'+i+'" data-number="'+i+'" placeholder="Наприклад, 2355" value="'+esc(d.number)+'"><div class="payment-head"><span>Тип оплати</span><span>%</span><span>Рах.</span><span>Дата оплати</span><span></span></div>'+d.payments.map((p,j)=>'<div class="payment-row"><select class="field" data-p="'+i+','+j+',type" aria-label="Тип оплати">'+types.map(t=>'<option '+(p.type===t?'selected':'')+'>'+t+'</option>').join('')+'</select><input class="field" type="number" min="1" max="100" step="any" data-p="'+i+','+j+',pct" value="'+esc(p.pct)+'" placeholder="—" '+(p.type==='Оплата'?'disabled':'')+' aria-label="Відсоток"><input class="field" type="number" min="1" max="99" step="1" data-p="'+i+','+j+',invoices" value="'+esc(p.invoices||1)+'" aria-label="Кількість рахунків"><input class="field" type="date" value="'+esc(p.date)+'" data-p="'+i+','+j+',date" aria-label="Дата оплати"><button class="edit" data-remove="'+i+','+j+'" '+(d.payments.length===1?'disabled':'')+' aria-label="Видалити платіж">×</button></div>').join('')+'<button class="secondary small-btn" data-more="'+i+'">＋ Додати платіж</button><div class="progress"><span>Заплановано за угодою</span><strong id="sum'+i+'">'+sum(d)+'% / 100%</strong></div></div>').join('');
$('dealBlocks').querySelectorAll('[data-number]').forEach(e=>e.oninput=()=>draft[+e.dataset.number].number=e.value);
$('dealBlocks').querySelectorAll('[data-p]').forEach(e=>{e.oninput=()=>{let [i,j,k]=e.dataset.p.split(',');draft[i].payments[j][k]=e.value;if(k==='type'){if(e.value==='Оплата')draft[i].payments[j].pct='100';else if(+draft[i].payments[j].pct===100)draft[i].payments[j].pct='';drawDraft()}else $('sum'+i).textContent=sum(draft[i])+'% / 100%'}});
$('dealBlocks').querySelectorAll('[data-more]').forEach(b=>b.onclick=()=>{let d=draft[+b.dataset.more];{const left=100-sum(d);d.payments.push({type:'Доплата',pct:d.payments.some(p=>p.pct!==''&&p.type!=='Оплата')&&left>0?String(left):'',invoices:'1',date:offset(7)})};drawDraft()});$('dealBlocks').querySelectorAll('[data-remove]').forEach(b=>b.onclick=()=>{let [i,j]=b.dataset.remove.split(',').map(Number);if(draft[i].payments.length>1)draft[i].payments.splice(j,1);drawDraft()});$('dealBlocks').querySelectorAll('[data-remove-deal]').forEach(b=>b.onclick=()=>{if(draft.length>1)draft.splice(+b.dataset.removeDeal,1);drawDraft()})}
function sum(d){return Math.round(d.payments.reduce((s,p)=>s+(Number(p.pct)||0),0)*10000)/10000}
function close(){$('overlay').classList.remove('open');$('add').focus()}
$('add').onclick=()=>open();$('close').onclick=close;$('cancel').onclick=close;let downOnBg=false;$('overlay').onmousedown=e=>{downOnBg=e.target===$('overlay')};$('overlay').onclick=e=>{if(downOnBg&&e.target===$('overlay'))close();downOnBg=false};document.addEventListener('keydown',e=>{if(e.key==='Escape'&&$('overlay').classList.contains('open'))close()});$('moreDeals').onclick=()=>{draft.push(newDeal());drawDraft()};

$('save').onclick=async()=>{const carrier=$('carrier').value.trim(),error=$('formError');error.textContent='';
  const original=state.deals.find(d=>d.id===editing);
  if(!known.has(carrier)&&!(original&&original.carrier===carrier)){error.textContent='Оберіть перевізника зі списку FURA CRM.';return}
  let used=new Set(state.deals.filter(d=>d.id!==editing).map(d=>d.carrier+'|'+d.number));
  for(const d of draft){d.number=d.number.trim();const label=d.number?'№ '+d.number:'без номера';if(d.number){if(used.has(carrier+'|'+d.number)){error.textContent='Угода № '+d.number+' уже існує.';return}used.add(carrier+'|'+d.number)}if(d.payments.some(p=>!p.date)){error.textContent='Угода '+label+': вкажіть дату кожного платежу.';return}if(d.payments.some(p=>!Number.isInteger(+p.invoices)||+p.invoices<1||+p.invoices>99)){error.textContent='Угода '+label+': кількість рахунків — від 1 до 99.';return}if(d.payments.some(p=>p.type!=='Оплата'&&String(p.pct).trim()!==''&&(!Number.isFinite(+p.pct)||+p.pct<=0||+p.pct>100))||sum(d)>100){error.textContent='Угода '+label+': відсоток більше нуля, а разом — не більше 100%.';return}}
  $('save').disabled=true;let saved=0;
  for(const d of draft){const {error:e}=await sb.rpc('save_deal',{p_id:editing,p_carrier:carrier,p_number:d.number,p_payments:d.payments.map(p=>({type:p.type,pct:p.type==='Оплата'?100:(String(p.pct).trim()===''?null:+p.pct),invoices:+p.invoices||1,date:p.date}))});
    if(e){error.textContent=e.message+(saved?' (попередні угоди збережено)':'');$('save').disabled=false;await load();return}saved++}
  close();$('search').value='';$('type').value='';$('period').value='all';toast('Графік оплат збережено');await load()};
$('delete').onclick=async()=>{const d=state.deals.find(x=>x.id===editing);if(!d||!confirm('Видалити угоду '+(d.number?'№ '+d.number:d.carrier)+' та її платежі?'))return;
  const {error}=await sb.rpc('delete_deal',{p_id:d.id});if(error){$('formError').textContent=error.message;return}close();toast('Угоду видалено');await load()};
$('search').oninput=render;$('type').onchange=render;$('period').onchange=()=>{if($('period').value==='custom'&&!$('dFrom').value){$('dFrom').value=today();$('dTo').value=offset(6)}render()};$('dFrom').onchange=render;$('dTo').onchange=render;
boot();
