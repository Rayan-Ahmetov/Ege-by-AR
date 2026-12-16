const $ = q => document.querySelector(q);
const $all = q => document.querySelectorAll(q);
let state = {subject:null, topic:null, view:'home', data:{}, page:{}, mode:null, score:0, total:0, selected:[]};
const EXAM_ALL = 'Все';

function msg(t){$('.msg').innerText=t||'';$('.msg').style.display='block';setTimeout(()=>$('.msg').style.display='none',3000);}

async function loadJson(p){try{return JSON.parse(await fetch(p).then(r=>r.text()));}catch(e){msg('Ошибка загрузки: '+p); throw e;}}

async function init(){
  const idx = await loadJson('data/index.json');
  state.index = idx;
  renderHome();
  document.addEventListener('keydown', k => {
    if(state.mode==='task'){
      const n=+k.key; if(n>=1 && n<=9 && state.page.task.options.length>=n) selectOpt(n-1);
      if(k.key==='Enter') { checkAndNext(); }
      if(k.key==='Escape') goBack();
    }
    if(state.view==='home' && k.key==='Escape') return;
  });
}
init();

// --- ГЛАВНЫЙ ЭКРАН ---
function renderHome(){
  state.view='home'; state.topic=null; hide('page'); show('home');
  const idx = state.index;
  $('.grid').innerHTML = idx.subjects.map(s=>`<div class="card" onclick="openSubject('${s.id}')"><h3>${s.icon} ${s.name}</h3><span>Темы • Задания</span></div>`).join('');
  $('.grid').insertAdjacentHTML('afterend','<div class="card" onclick="openInd()"><h3>📋 Индивидуальный вариант</h3><span>Свои темы и число заданий</span></div>');
  renderFilters();
}
function renderFilters(){
  const exams = ['Все','ОГЭ','ЕГЭ'];
  const cls = ['1','2','3','4','5','6','7','8','9','10-11'];
  const el = $('.filters'); el.innerHTML='';
  ['Класс:'].forEach(t=>el.innerHTML+=`<span style="font-weight:700;margin-right:8px;">${t}</span>`);
  cls.forEach(c=>el.innerHTML+=`<div class="chip" data-c="${c}">${c}</div>`);
  el.innerHTML+=' <div class="chip" data-e="Все">Все</div>';
  exams.slice(1).forEach(e=>el.innerHTML+=`<div class="chip" data-e="${e}">${e}</div>`);
  $all('.chip').forEach(c=>c.addEventListener('click',ch=>{
    $all('.chip').forEach(x=>x.classList.remove('active'));
    if(c.dataset.e) { c.classList.add('active'); renderTopics(); }
    if(c.dataset.c) { c.classList.add('active'); renderTopics(); }
  }));
}

// --- ПРЕДМЕТ ---
async function openSubject(id){
  const sub = await loadJson(`data/${id}.json`);
  state.subject = sub; state.view='subject'; hide('home'); show('page');
  $('.page').innerHTML = `<h2>${sub.name} ${sub.icon}</h2><div class="filters" id="sf"></div><div class="grid" id="sg"></div>`;
  renderTopicFilters(sub);
}
function renderTopicFilters(sub){
  const el=$('sf'); el.innerHTML='';
  const exams=['Все','ОГЭ','ЕГЭ'];
  exams.forEach(e=>el.innerHTML+=`<div class="chip" data-e="${e}">${e}</div>`);
  $all('.chip').forEach(c=>c.addEventListener('click',ch=>{
    $all('.chip').forEach(x=>x.classList.remove('active')); ch.classList.add('active'); renderTopics(sub);
  }));
}
function renderTopics(sub, filterExam='Все'){
  const fs = $all('#sg'); fs.innerHTML='';
  const ex = filterExam||'Все';
  fs.innerHTML = (sub.topics||[]).filter(t=>(ex==='Все'||t.exam===ex)).map(t=>makeTopicCard(t,sub.id)).join('');
}
function makeTopicCard(t,sid){
  return `<div class="card" onclick="openTopic('${sid}','${t.id}')"><h3>${t.name}</h3><span>${t.grade} • ${t.exam}</span></div>`;
}

// --- ТЕМА: ВКЛАДКИ ---
async function openTopic(sid, tid){
  const sub = await loadJson(`data/${sid}.json`);
  const t = sub.topics.find(x=>x.id===tid);
  state.topic = t; state.view='topic'; hide('home'); hide('page'); show('page');
  const tabs=`<div class="tabs"><div class="tab active" onclick="setTab('rule')">📖 Правило</div><div class="tab" onclick="setTab('trainer')">✏️ Тренажёр</div><div class="tab" onclick="setTab('test')">📝 Тест</div></div>`;
  $('.page').innerHTML = tabs + `<div class="content" id="tv"></div>`;
  renderRule();
}
function setTab(name){
  $all('.tab').forEach(t=>t.classList.remove('active'));
  const tabs=$('.tabs').children; let i=0;
  for(const el of tabs){ if(el.onclick.toString().includes("setTab('"+name+"')"){ el.classList.add('active'); break; } i++; }
  $('#tv').innerHTML='';
  if(name==='rule') renderRule();
  if(name==='trainer') renderTrainer();
  if(name==='test') renderTest();
}
function renderRule(){
  const t=state.topic; let html='';
  if(t.rule) html += '<div class="rule">'+t.rule.replace(/
/g,'<br>')+'</div>';
  (t.extras||[]).forEach(s=>html+=`<div class="formula">${s}</div>`);
  if(t.extras&&t.extras.length) html += '<div style="margin-top:10px;">Формулы темы</div>';
  $('#tv').innerHTML = html || 'Нет описания.';
}

// --- ТРЕНАЖЁР И ТЕСТ ---
let trainerItems=[], trainerIdx=-1;
function renderTrainer(){
  if(!state.topic.tasks) { $('#tv').innerHTML='<div class="msg">Заданий в теме пока нет.</div>'; return; }
  trainerItems = state.topic.tasks; trainerIdx=0; renderCurrent();
}
function renderCurrent(){
  const t=trainerItems[trainerIdx];
  $('#tv').innerHTML = `<div class="q">${t.prompt}</div><div class="opts">${t.options.map((o,i)=>`<div class="opt" onclick="selectOpt(${i})">${(i+1)+". "+o}</div>`).join('')}</div><div class="btn-row"><button class="btn" onclick="checkAndNext()">Проверить / Дальше</button></div>`;
}
function selectOpt(i){
  $all('.opt').forEach((el,j)=>{ el.classList.toggle('selected', i===j); });
  state.selected=[i];
}
function checkAndNext(){
  const t=trainerItems[trainerIdx];
  const ok = state.selected.length&&String(t.answer).includes(String(state.selected[0]+1)) || (t.answer==='1' && state.selected[0]===0);
  // упрощённая проверка: если options.length <=9, ответ — номер выбранного варианта
  if(!t.options.length) { msg('Нет вариантов'); return; }
  const user = state.selected.length? (state.selected.map(x=>x+1).join('')) : '';
  const correct = String(t.answer)===user;
  $('#tv').innerHTML = `<div class="msg" style="${correct?'background:#16a34a':'background:#b91c1c'}">${(correct?'Верно':'Неверно') — правильный ответ: ${t.options[t.answer-1] || t.explain}}</div>`;
  setTimeout(()=>{ if(trainerIdx<trainerItems.length-1){trainerIdx++; renderCurrent();} else {msg('Тема пройдена!'); setTimeout(goBack,800);}} ,1200);
}

function renderTest(){
  const all = (state.topic.tasks||[]).slice();
  if(!all.length) { $('#tv').innerHTML='<div class="msg">Заданий нет.</div>'; return; }
  state.mode='test'; state.total=all.length; state.score=0; state.selected=[];
  let idx=0;
  function show(){
    const t=all[idx];
    $('#tv').innerHTML = `<div class="progress"></div><div class="q">${t.prompt}</div><div class="opts">${t.options.map((o,i)=>`<div class="opt" onclick="selectOpt(${i})">${(i+1)+". "+o}</div>`).join('')}</div>`;
    updateProgress();
  }
  function updateProgress(){
    const p = Math.round((idx+1)/state.total*100); $('#progress').style.width=p+'%';
  }
  show();
}
function goBack(){
  if(state.view==='topic') setTab('rule');
  else if(state.view==='subject') renderTopics(state.subject);
  else renderHome();
  state.selected=[]; $all('.opt').forEach(o=>o.classList.remove('selected'));
}

// --- ИНДИВИДУАЛЬНЫЙ ВАРИАНТ ---
function openInd(){
  state.view='ind'; hide('home'); show('page');
  const items = [];
  state.index.subjects.forEach(s=>{
    const sub = loadJson(`data/${s.id}.json`).then(json=>{
      json.topics.forEach(t=>{ items.push({sid:s.id, topic:t, count:1}); });
    });
  });
  Promise.all(items.length?items.slice(0,1):[]).then(()=>renderInd());
  // упрощённо: берём темы из уже загруженного индекса
  const list = [];
  state.index.subjects.forEach(s=>{
    try{ const sub=JSON.parse(JSON.stringify(state.index)); }catch(e){}
  });
  $('.page').innerHTML = '<h2>📋 Индивидуальный вариант</h2><div class="content" id="indList"></div><div class="btn-row"><button class="btn" onclick="makeClassicEGE()">Классический ЕГЭ</button><button class="btn secondary" onclick="makeClassicOGE()">Классический ОГЭ</button><button class="btn" onclick="startInd()" style="margin-left:auto;">Начать</button></div>';
  const rows = state.index.subjects.flatMap(s=>{
    try{ const sub = JSON.parse(require('fs').readFileSync(`trainer/data/${s.id}.json`,'utf8')); return sub.topics.map(t=>({sid:s.id,t,c:1})); }catch(e){return[];}
  });
  $('#indList').innerHTML = rows.map(r=>`<div style="padding:12px;background:var(--surface);border:1px solid #334155;border-radius:12px;margin:8px 0;display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;"><span>${r.t.name} (${r.t.exam})</span><div class="counter"><button onclick="dec(${r.t.id},'${r.sid}')">−</button><span id="c_${r.t.id}">${r.c}</span><button onclick="inc(${r.t.id},'${r.sid}')">+</button></div></div>`).join('');
  // инициализация счётчиков через замыкание сложна в одном файле, поэтому делаем через глобальный объект
  window.counts = {};
  rows.forEach(r=>{ window.counts[`${r.sid}:${r.t.id}`]=r.c; });
}
function inc(tid,sid){ const k=`${sid}:${tid}`; if(!window.counts[k]) window.counts[k]=0; window.counts[k]++; updateRow(tid,sid); }
function dec(tid,sid){ const k=`${sid}:${tid}`; if(window.counts[k]>0) window.counts[k]--; updateRow(tid,sid); }
function updateRow(tid,sid){ $('#c_'+tid).innerText=window.counts[`${sid}:${tid}`]; }
function makeClassicEGE(){ clearCounts(); const arr=collect('ЕГЭ'); startTest(arr); }
function makeClassicOGE(){ clearCounts(); const arr=collect('ОГЭ'); startTest(arr); }
function clearCounts(){ window.counts={}; $('#indList').innerHTML=$('#indList').innerHTML.replace(/<span id="c_(\d+)">\d+/g,(m,id)=>'<span id="c_'+id+'">1</span>'); Object.keys(window.counts).forEach(k=>window.counts[k]=1); }
function collect(exam){ const out=[]; state.index.subjects.forEach(s=>{ try{const j=JSON.parse(require('fs').readFileSync(`trainer/data/${s.id}.json`,'utf8')); j.topics.forEach(t=>{if(t.exam.includes(exam)&&window.counts[`${s.id}:${t.id}`]>0){for(let i=0;i<window.counts[`${s.id}:${t.id}`];i++)out.push({sid:s.id,task:t.tasks[0]});}});}catch(e){}}); return out; }
function startTest(items){ state.mode='test'; state.total=items.length; state.score=0; $('#tv').innerHTML=`<div class="q">Вариант: ${items.length} заданий</div><div class="opts">${items.map((it,i)=>`<div class="opt" onclick="selectOpt(${i})">${i+1}. ${it.prompt}</div>`).join('')}</div>`; state.selected=[0]; $('#tv').innerHTML = `<div class="q">${items[0].prompt}</div><div class="opts">${items[0].options.map((o,i)=>`<div class="opt" onclick="selectOpt(${i})">${(i+1)+". "+o}</div>`).join('')}</div>`;
}
function startInd(){ const arr=collect('Все'); if(!arr.length) {msg('Нет заданий'); return;} state.mode='test'; state.total=arr.length; state.score=0; renderTestFrom(arr); }
function renderTestFrom(items){ let ti=0; function show(){ const it=items[ti]; $('#tv').innerHTML = `<div class="q">${it.prompt}</div><div class="opts">${it.options.map((o,i)=>`<div class="opt" onclick="selectOpt(${i})">${(i+1)+". "+o}</div>`).join('')}</div>`; if(ti===0) $('.progress').style.display='block'; else $('.progress').style.display='none'; } show(); }

function hide(id){ $(id).classList.add('hidden'); }
function show(id){ $(id).classList.remove('hidden'); }

// навигация назад
function navBack(target){ if(target) state.view=target; else state.view='home'; goBack(); }
