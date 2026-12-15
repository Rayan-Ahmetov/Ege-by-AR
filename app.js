const VOWELS=new Set('аеёиоуыэюя'.split('')),STORAGE_KEY='ege_progress_v1';
let TOPICS=[],WORDS=[],progress={correct:{},wrong:{},total:0},currentSubject=null,currentTopic=null,currentTab='rule',trainerInfinite=false,trainerRemaining=null,trainerSessionWrong={},trainerPoolKey='',currentGrade='all',currentExam='all';
const $home=document.getElementById('homeScreen'),$topic=document.getElementById('topicScreen'),$subjects=document.getElementById('subjectsList'),$search=document.getElementById('searchInput'),$searchResults=document.getElementById('searchResults'),$back=document.getElementById('backBtn'),$topicTitle=document.getElementById('topicTitle'),$topicContent=document.getElementById('topicContent'),$ttabs=document.querySelectorAll('.ttab'),$gradeChips=document.getElementById('gradeChips'),$examChips=document.getElementById('examChips');
function loadProgress(){try{const s=localStorage.getItem(STORAGE_KEY);if(s)return JSON.parse(s);}catch(e){}return{correct:{},wrong:{},total:0};}
function saveProgress(){try{localStorage.setItem(STORAGE_KEY,JSON.stringify(progress));}catch(e){}}
function esc(s){return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');}
function topicKey(q){return currentTopic.id+'::'+(q.prompt||q.word||'');}
function injectStyles(){if(document.getElementById('trainer-extra-styles'))return;const s=document.createElement('style');s.id='trainer-extra-styles';s.textContent=`
.chip-row{display:flex;gap:6px;overflow-x:auto;padding:4px 0 8px;-webkit-overflow-scrolling:touch}
.chip{padding:8px 12px;border-radius:999px;border:1px solid var(--accent);background:var(--card);color:var(--accent);font-size:13px;font-weight:600;cursor:pointer;white-space:nowrap;font-family:inherit}
.chip.active{background:var(--accent);color:#fff}
.trainer-stats,.test-live-stats{display:flex;justify-content:space-between;align-items:center;background:var(--card);border-radius:12px;padding:10px 12px;box-shadow:0 2px 10px rgba(0,0,0,.05);font-size:13px;font-weight:600;color:var(--text);margin-bottom:8px}
.ls-ok{color:var(--ok)}.ls-bad{color:var(--bad)}
.trainer-controls{display:flex;align-items:center;gap:10px;margin:8px 0;flex-wrap:wrap}
.trainer-controls label{display:flex;align-items:center;gap:6px;font-size:13px;color:var(--text);cursor:pointer}
.trainer-controls input[type=checkbox]{width:18px;height:18px;accent-color:var(--accent)}
.reset-btn{margin-left:auto;background:var(--card);border:1px solid var(--bad);color:var(--bad);border-radius:10px;padding:8px 12px;font-size:12px;font-weight:600;cursor:pointer;font-family:inherit}
.hint-btn-trainer{width:100%;margin-top:8px;padding:12px;border:2px solid var(--accent);border-radius:12px;background:var(--card);color:var(--accent);font-size:15px;font-weight:700;cursor:pointer;font-family:inherit}
.hint-text-trainer{background:var(--accent-soft);border-radius:12px;padding:10px 12px;font-size:13px;color:var(--text);margin-top:8px}
.all-done{text-align:center;font-size:16px;font-weight:700;color:var(--ok);margin:16px 0}
.test-setup{background:var(--card);border-radius:16px;padding:16px;box-shadow:0 4px 16px rgba(0,0,0,.06);display:flex;flex-direction:column;gap:12px}
.test-setup h3{font-size:17px;margin-bottom:2px}
.test-setup label{display:flex;flex-direction:column;gap:4px;font-size:13px;color:var(--muted)}
.test-setup select,.count-input{width:100%;padding:10px 26px 10px 10px;border:1px solid #cdd5e0;border-radius:10px;background:var(--card);color:var(--text);font-size:14px;font-family:inherit}
.test-setup select{appearance:none;background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='8' viewBox='0 0 12 8'%3E%3Cpath fill='%23666' d='M6 8L0 0h12z'/%3E%3C/svg%3E");background-repeat:no-repeat;background-position:right 10px center}
.count-input-row{display:flex;align-items:center;gap:8px}
.count-input{width:110px;padding-right:10px;text-align:center;font-weight:700;font-size:16px}
.count-avail{font-size:13px;color:var(--muted)}
.count-label{display:flex;justify-content:space-between;align-items:center;font-size:13px;color:var(--muted)}
.suggest-chips{display:flex;gap:8px;flex-wrap:wrap;margin-top:2px}
.suggest-chip{padding:8px 12px;border-radius:999px;border:1px solid var(--accent);background:var(--card);color:var(--accent);font-size:13px;font-weight:600;cursor:pointer;font-family:inherit}
.suggest-chip.active{background:var(--accent);color:#fff}
.suggest-chip.all-chip{border-style:dashed}
.test-start-btn{width:100%;padding:14px;border:none;border-radius:14px;background:linear-gradient(135deg,#3a6fb0,#5b8fd6);color:#fff;font-size:16px;font-weight:700;cursor:pointer;font-family:inherit;box-shadow:0 5px 14px rgba(58,111,176,.35)}
.test-result-actions{display:flex;flex-direction:column;gap:8px;margin-top:12px}
.test-result-actions button{width:100%;padding:14px;border-radius:14px;font-size:15px;font-weight:700;cursor:pointer;font-family:inherit;border:none}
.btn-primary{background:linear-gradient(135deg,#3a6fb0,#5b8fd6);color:#fff;box-shadow:0 5px 14px rgba(58,111,176,.35)}
.btn-secondary{background:var(--card);color:var(--accent);border:2px solid var(--accent)!important}
.btn-warn{background:var(--card);color:var(--bad);border:2px solid var(--bad)!important}
.ortho-prompt{font-size:22px;font-weight:800;text-align:center;margin:10px 0;word-break:break-word;line-height:1.3}
.ortho-options{display:flex;gap:10px;justify-content:center;flex-wrap:wrap;margin:12px 0}
.ortho-option{padding:12px 18px;font-size:17px;font-weight:700;border:2px solid var(--accent);border-radius:14px;background:var(--card);color:var(--accent);cursor:pointer;font-family:inherit}
.ortho-option.correct{background:var(--ok-bg);border-color:var(--ok);color:var(--ok)}
.ortho-option.wrong{background:var(--bad-bg);border-color:var(--bad);color:var(--bad)}
.rule-card{background:var(--card);border-radius:18px;padding:16px;box-shadow:0 4px 18px rgba(0,0,0,.06);display:flex;flex-direction:column;gap:12px}
.rule-header{display:flex;justify-content:space-between;align-items:flex-start;gap:10px;border-bottom:1px solid rgba(128,128,128,.15);padding-bottom:10px}
.rule-title{font-size:17px;font-weight:800;line-height:1.25}
.rule-badges{display:flex;gap:6px;flex-wrap:wrap;justify-content:flex-end}
.badge{background:var(--accent);color:#fff;border-radius:999px;padding:4px 9px;font-size:11px;font-weight:700;white-space:nowrap}
.badge-soft{background:var(--accent-soft);color:var(--accent)}
.rule-body{display:flex;flex-direction:column;gap:10px;font-size:15px;line-height:1.5}
.rule-p{margin:0}
.rule-li{display:flex;gap:8px;align-items:flex-start;background:rgba(128,128,128,.06);border-radius:10px;padding:8px 10px}
.rule-dot{color:var(--accent);font-weight:900;line-height:1.4;flex-shrink:0}
.rule-example,.rule-exception{display:flex;gap:8px;align-items:flex-start;border-radius:12px;padding:10px 12px;font-size:14px}
.rule-example{background:var(--accent-soft);color:var(--text);border-left:4px solid var(--accent)}
.rule-exception{background:#fff3cd;color:#5c4300;border-left:4px solid #e0a800}
@media (prefers-color-scheme:dark){.rule-exception{background:#3a2f12;color:#ffe8a3}}
.rule-box-icon{flex-shrink:0}
`;document.head.appendChild(s);}
async function init(){injectStyles();if('serviceWorker'in navigator){try{await navigator.serviceWorker.register('sw.js');}catch(e){}}history.replaceState(null,'');progress=loadProgress();try{const[tR,wR]=await Promise.all([fetch('topics.json'),fetch('words.json')]),tJ=await tR.json(),wJ=await wR.json();TOPICS=tJ.subjects;WORDS=wJ.words;}catch(e){document.body.innerHTML='<p style="padding:20px">Не удалось загрузить данные. Проверьте интернет при первом запуске.</p>';return;}renderHome();bindHome();bindChips();}
function topicMatchesFilters(t){if(currentGrade!=='all'&&t.grade!==currentGrade)return false;if(currentExam!=='all'&&t.exam!==currentExam)return false;return true;}
function renderHome(){$subjects.innerHTML='';TOPICS.forEach(subj=>{const f=subj.topics.filter(topicMatchesFilters);if(!f.length)return;const c=document.createElement('div');c.className='subject-card';c.innerHTML=`<div class="subject-icon">${subj.icon||'📚'}</div><div><div class="subject-name">${subj.name}</div><div class="subject-topics">Тем: ${f.length}</div></div>`;c.addEventListener('click',()=>{if(f.length===1)openTopic(subj,f[0]);else showSubjectTopics(subj,f);});$subjects.appendChild(c);});}
function bindChips(){$gradeChips.addEventListener('click',e=>{if(!e.target.classList.contains('chip'))return;$gradeChips.querySelectorAll('.chip').forEach(c=>c.classList.remove('active'));e.target.classList.add('active');currentGrade=e.target.dataset.grade;renderHome();});$examChips.addEventListener('click',e=>{if(!e.target.classList.contains('chip'))return;$examChips.querySelectorAll('.chip').forEach(c=>c.classList.remove('active'));e.target.classList.add('active');currentExam=e.target.dataset.exam;renderHome();});}
function bindHome(){$search.addEventListener('input',()=>{const q=$search.value.trim().toLowerCase();if(!q){$subjects.classList.remove('hidden');$searchResults.classList.add('hidden');return;}$subjects.classList.add('hidden');$searchResults.classList.remove('hidden');const res=[];TOPICS.forEach(s=>s.topics.forEach(t=>{if(!topicMatchesFilters(t))return;if(t.name.toLowerCase().includes(q)||s.name.toLowerCase().includes(q))res.push({s,t});}));$searchResults.innerHTML='';if(!res.length){$searchResults.innerHTML='<div class="search-item">Ничего не найдено</div>';return;}res.forEach(({s,t})=>{const i=document.createElement('div');i.className='search-item';i.innerHTML=`<div class="t-name">${t.name}</div><div class="t-sub">${s.name} · ${t.exam||''} · ${t.grade?t.grade+' класс':''}</div>`;i.addEventListener('click',()=>openTopic(s,t));$searchResults.appendChild(i);});});}
function showSubjectTopics(subj,topics){$subjects.classList.add('hidden');$searchResults.classList.remove('hidden');$searchResults.innerHTML='';topics.forEach(t=>{const i=document.createElement('div');i.className='search-item';i.innerHTML=`<div class="t-name">${t.name}</div><div class="t-sub">${subj.name} · ${t.exam||''} · ${t.grade?t.grade+' класс':''}</div>`;i.addEventListener('click',()=>openTopic(subj,t));$searchResults.appendChild(i);});}
function showHome(){$topic.classList.remove('active');$home.classList.add('active');$search.value='';$subjects.classList.remove('hidden');$searchResults.classList.add('hidden');renderHome();}
function openTopic(subj,topic){currentSubject=subj;currentTopic=topic;currentTab='rule';$home.classList.remove('active');$topic.classList.add('active');$topicTitle.textContent=topic.name;$ttabs.forEach(t=>t.classList.toggle('active',t.dataset.tab==='rule'));renderTab();history.pushState({screen:'topic'},'');}
$back.addEventListener('click',()=>{if($topic.classList.contains('active'))history.back();else showHome();});
window.addEventListener('popstate',()=>{if($topic.classList.contains('active'))showHome();});
$ttabs.forEach(tab=>tab.addEventListener('click',()=>{$ttabs.forEach(t=>t.classList.remove('active'));tab.classList.add('active');currentTab=tab.dataset.tab;renderTab();}));
function renderTab(){$topicContent.innerHTML='';if(currentTab==='rule')renderRule();else if(currentTab==='trainer')renderTrainer();else if(currentTab==='test')renderTest();}
function renderRule(){
const card=document.createElement('div');card.className='rule-card';
const header=document.createElement('div');header.className='rule-header';
const title=document.createElement('div');title.className='rule-title';title.textContent=currentTopic.name;
const badges=document.createElement('div');badges.className='rule-badges';
if(currentTopic.exam)badges.innerHTML+=`<span class="badge">${esc(currentTopic.exam)}</span>`;
if(currentTopic.grade)badges.innerHTML+=`<span class="badge badge-soft">${esc(currentTopic.grade)} кл.</span>`;
header.append(title,badges);card.appendChild(header);
const body=document.createElement('div');body.className='rule-body';
const lines=(currentTopic.rule_text||'Правило пока не добавлено.').split('\n').map(x=>x.trim()).filter(Boolean);
lines.forEach(line=>{
let html=esc(line).replace(/\*\*(.+?)\*\*/g,'<strong>$1</strong>');
if(line.startsWith('• ')||line.startsWith('- ')){
const d=document.createElement('div');d.className='rule-li';d.innerHTML=`<span class="rule-dot">•</span><span>${html.replace(/^[•\-]\s*/,'')}</span>`;body.appendChild(d);
}else if(line.startsWith('! ')){
const d=document.createElement('div');d.className='rule-exception';d.innerHTML=`<span class="rule-box-icon">⚠️</span><div>${html.replace(/^!\s*/,'')}</div>`;body.appendChild(d);
}else if(line.startsWith('= ')||/^Примеры?:/i.test(line)){
const d=document.createElement('div');d.className='rule-example';const clean=line.startsWith('= ')?html.replace(/^=\s*/,''):html;d.innerHTML=`<span class="rule-box-icon">📌</span><div>${clean}</div>`;body.appendChild(d);
}else{
const p=document.createElement('p');p.className='rule-p';p.innerHTML=html;body.appendChild(p);
}
});
card.appendChild(body);$topicContent.appendChild(card);
}
function renderTrainer(){if(currentTopic.type==='stress')renderStressTrainer();else if(currentTopic.type==='orthography')renderOrthoTrainer();else $topicContent.innerHTML='<div class="rule-text">Тренажёр скоро появится.</div>';}
function buildCountPicker(total,initial,onChange){
const wrap=document.createElement('div');wrap.style.display='flex';wrap.style.flexDirection='column';wrap.style.gap='6px';
const label=document.createElement('div');label.className='count-label';label.innerHTML=`<span>Количество заданий</span><span class="count-avail">доступно: ${total}</span>`;
const row=document.createElement('div');row.className='count-input-row';
const input=document.createElement('input');input.type='number';input.className='count-input';input.min='1';input.max=String(Math.max(1,total));input.value=String(Math.min(Math.max(1,initial),Math.max(1,total)));
const suffix=document.createElement('span');suffix.className='count-avail';suffix.textContent='из '+total;
row.append(input,suffix);
const chips=document.createElement('div');chips.className='suggest-chips';
let cands=[];
if(total<=2)cands=[];
else if(total<=6)cands=[Math.max(2,Math.ceil(total/2))];
else cands=[5,10,15,20,30,50].filter(n=>n<total).slice(0,4);
const uniq=[...new Set(cands.filter(n=>n>0&&n<total))];
const allBtn=document.createElement('button');allBtn.type='button';allBtn.className='suggest-chip all-chip';allBtn.textContent=`Все (${total})`;
const setActive=v=>{chips.querySelectorAll('.suggest-chip').forEach(c=>c.classList.toggle('active',c.dataset.val===String(v)));};
uniq.forEach(n=>{const b=document.createElement('button');b.type='button';b.className='suggest-chip';b.dataset.val=String(n);b.textContent=String(n);b.onclick=()=>{input.value=String(n);setActive(n);if(onChange)onChange(n);};chips.appendChild(b);});
allBtn.dataset.val=String(total);allBtn.onclick=()=>{input.value=String(total);setActive(total);if(onChange)onChange(total);};chips.appendChild(allBtn);
input.addEventListener('input',()=>{const v=Math.max(1,Math.min(total,parseInt(input.value||'1',10)||1));setActive(v);if(onChange)onChange(v);});
setActive(Math.min(initial,total));
wrap.append(label,row,chips);
return{wrap,input,setTotal:newTotal=>{total=newTotal;input.max=String(Math.max(1,total));suffix.textContent='из '+total;label.querySelector('.count-avail').textContent='доступно: '+total;if(+input.value>total)input.value=String(total);}};
}
function renderStressTrainer(){
const statsEl=document.createElement('div');statsEl.className='trainer-stats';$topicContent.appendChild(statsEl);
const filters=document.createElement('div');filters.className='filters';
const posSel=document.createElement('select');posSel.innerHTML='<option>Все</option>'+[...new Set(WORDS.map(w=>w.pos))].sort().map(p=>`<option>${p}</option>`).join('');
const catSel=document.createElement('select');catSel.innerHTML='<option>Все</option><option>Исключения</option><option>С правилом</option>';
filters.append(posSel,catSel);$topicContent.appendChild(filters);
const controls=document.createElement('div');controls.className='trainer-controls';
const infLabel=document.createElement('label'),infCheck=document.createElement('input');infCheck.type='checkbox';infCheck.checked=trainerInfinite;infLabel.append(infCheck,document.createTextNode('Бесконечный режим'));controls.appendChild(infLabel);
const resetBtn=document.createElement('button');resetBtn.className='reset-btn';resetBtn.textContent='Сбросить прогресс';resetBtn.onclick=()=>{if(confirm('Сбросить прогресс по всем словам?')){progress={correct:{},wrong:{},total:0};saveProgress();trainerRemaining=null;trainerSessionWrong={};trainerPoolKey='';resetTrainer();}};controls.appendChild(resetBtn);$topicContent.appendChild(controls);
const wordArea=document.createElement('div');wordArea.className='word-area';
const wordEl=document.createElement('div');wordEl.className='word',clarifyEl=document.createElement('div');clarifyEl.className='clarify';const lettersEl=document.createElement('div');lettersEl.className='letters';
wordArea.append(wordEl,clarifyEl,lettersEl);$topicContent.appendChild(wordArea);
const feedback=document.createElement('div');feedback.className='feedback';const rule=document.createElement('div');rule.className='rule';$topicContent.append(feedback,rule);
const hintBtn=document.createElement('button');hintBtn.className='hint-btn-trainer';hintBtn.textContent='💡 Подсказка';$topicContent.appendChild(hintBtn);
const hintText=document.createElement('div');hintText.className='hint-text-trainer hidden';$topicContent.appendChild(hintText);
const nextBtn=document.createElement('button');nextBtn.className='next-btn';nextBtn.textContent='Дальше →';$topicContent.appendChild(nextBtn);
const allDone=document.createElement('div');allDone.className='all-done hidden';allDone.textContent='Все слова пройдены! 🎉';$topicContent.appendChild(allDone);
let current=null,answered=false,sCorrect=0,sWrong=0;
const updStats=()=>{const acc=(sCorrect+sWrong)===0?0:Math.round(100*sCorrect/(sCorrect+sWrong));statsEl.innerHTML=`<span><span class="ls-ok">✅ ${sCorrect}</span> · <span class="ls-bad">❌ ${sWrong}</span></span><span>🎯 ${acc}%</span>`;};
const getPool=()=>{let l=WORDS;if(posSel.value!=='Все')l=l.filter(w=>w.pos===posSel.value);if(catSel.value==='Исключения')l=l.filter(w=>w.rule==='исключение');else if(catSel.value==='С правилом')l=l.filter(w=>w.rule&&w.rule!=='исключение');return l;};
const keyOf=()=>`${posSel.value}|${catSel.value}|${trainerInfinite}`;
const resetTrainer=()=>{const p=getPool();if(trainerInfinite){trainerRemaining=[...p];trainerSessionWrong={};}else{trainerRemaining=null;trainerSessionWrong={};}trainerPoolKey=keyOf();sCorrect=0;sWrong=0;updStats();next();};
const pickFrom=l=>{const wts=l.map(w=>1+(progress.wrong[w.word]||0)*2+(trainerSessionWrong[w.word]||0)*3),tot=wts.reduce((a,b)=>a+b,0);let r=Math.random()*tot;for(let i=0;i<l.length;i++){r-=wts[i];if(r<=0)return l[i];}return l[l.length-1];};
function next(){answered=false;feedback.textContent='';feedback.className='feedback';rule.textContent='';rule.className='rule';hintText.classList.add('hidden');hintText.textContent='';hintBtn.style.display='block';lettersEl.innerHTML='';lettersEl.className='letters';clarifyEl.textContent='';allDone.classList.add('hidden');wordArea.style.display='flex';
const k=keyOf();if(k!==trainerPoolKey){trainerPoolKey=k;trainerRemaining=null;trainerSessionWrong={};}
if(trainerInfinite){if(trainerRemaining===null)trainerRemaining=[...getPool()];if(!trainerRemaining.length){wordEl.textContent='Все слова пройдены! 🎉';wordEl.className='word empty';lettersEl.innerHTML='';hintBtn.style.display='none';allDone.classList.remove('hidden');current=null;return;}current=pickFrom(trainerRemaining);}else{const p=getPool();if(!p.length){wordEl.textContent='Нет слов в этом фильтре';wordEl.className='word empty';current=null;return;}current=pickFrom(p);}
wordEl.textContent=current.word;clarifyEl.textContent=current.clarify||'';const len=current.word.length;if(len>12)lettersEl.classList.add('xs');else if(len>9)lettersEl.classList.add('sm');else if(len>7)lettersEl.classList.add('md');
current.word.split('').forEach((ch,i)=>{const el=document.createElement('span');el.className='letter';el.textContent=ch;if(VOWELS.has(ch.toLowerCase())){el.classList.add('vowel');el.dataset.idx=String(i);el.addEventListener('click',()=>check(i));}else el.classList.add('consonant');lettersEl.appendChild(el);});
hintBtn.onclick=()=>{hintText.textContent='💡 '+(current.explain||current.rule||'Исключение — запомните');hintText.classList.remove('hidden');hintBtn.style.display='none';};}
function check(idx){if(answered||!current)return;answered=true;const ci=current.stress_idx,ok=idx===ci,w=current.word;if(ok)sCorrect++;else sWrong++;updStats();progress.total++;if(ok){progress.correct[w]=(progress.correct[w]||0)+1;delete progress.wrong[w];}else{progress.wrong[w]=(progress.wrong[w]||0)+1;delete progress.correct[w];}saveProgress();if(trainerInfinite){if(ok)trainerRemaining=trainerRemaining.filter(x=>x.word!==w);else trainerSessionWrong[w]=(trainerSessionWrong[w]||0)+1;}lettersEl.querySelectorAll('.letter.vowel').forEach(el=>{const i=+el.dataset.idx;el.classList.add('disabled');if(i===ci)el.classList.add('correct');if(i===idx&&!ok)el.classList.add('wrong');});const cw=w.slice(0,ci)+w[ci].toUpperCase()+w.slice(ci+1);feedback.textContent=ok?'✅ Верно!':`❌ Правильно: ${cw}`;feedback.className='feedback '+(ok?'correct':'wrong');const r=current.rule||'',ex=current.explain||'';if(ex){rule.textContent='💡 '+ex;rule.className='rule';}else if(r==='исключение'||!r){rule.textContent='Исключение — запомните';rule.className='rule exception';}else{rule.textContent='Правило: '+r;rule.className='rule';}hintBtn.style.display='none';}
nextBtn.addEventListener('click',next);posSel.addEventListener('change',()=>{trainerRemaining=null;trainerSessionWrong={};trainerPoolKey='';next();});catSel.addEventListener('change',()=>{trainerRemaining=null;trainerSessionWrong={};trainerPoolKey='';next();});infCheck.addEventListener('change',()=>{trainerInfinite=infCheck.checked;trainerRemaining=null;trainerSessionWrong={};trainerPoolKey='';next();});resetTrainer();}
function renderOrthoTrainer(){
const tasks=currentTopic.tasks||[];if(!tasks.length){$topicContent.innerHTML='<div class="rule-text">Для этой темы пока нет заданий.</div>';return;}
const statsEl=document.createElement('div');statsEl.className='trainer-stats';$topicContent.appendChild(statsEl);
const wordArea=document.createElement('div');wordArea.className='word-area';
const promptEl=document.createElement('div');promptEl.className='ortho-prompt',optionsEl=document.createElement('div');optionsEl.className='ortho-options';wordArea.append(promptEl,optionsEl);$topicContent.appendChild(wordArea);
const feedback=document.createElement('div');feedback.className='feedback',rule=document.createElement('div');rule.className='rule';$topicContent.append(feedback,rule);
const hintBtn=document.createElement('button');hintBtn.className='hint-btn-trainer';hintBtn.textContent='💡 Подсказка';$topicContent.appendChild(hintBtn);
const hintText=document.createElement('div');hintText.className='hint-text-trainer hidden';$topicContent.appendChild(hintText);
const nextBtn=document.createElement('button');nextBtn.className='next-btn';nextBtn.textContent='Дальше →';$topicContent.appendChild(nextBtn);
let current=null,answered=false,sCorrect=0,sWrong=0;
const updStats=()=>{const acc=(sCorrect+sWrong)===0?0:Math.round(100*sCorrect/(sCorrect+sWrong));statsEl.innerHTML=`<span><span class="ls-ok">✅ ${sCorrect}</span> · <span class="ls-bad">❌ ${sWrong}</span></span><span>🎯 ${acc}%</span>`;};
const pick=()=>{const wts=tasks.map(t=>1+(progress.wrong[topicKey(t)]||0)*3),tot=wts.reduce((a,b)=>a+b,0);let r=Math.random()*tot;for(let i=0;i<tasks.length;i++){r-=wts[i];if(r<=0)return tasks[i];}return tasks[tasks.length-1];};
function next(){answered=false;feedback.textContent='';feedback.className='feedback';rule.textContent='';rule.className='rule';hintText.classList.add('hidden');hintText.textContent='';hintBtn.style.display='block';optionsEl.innerHTML='';current=pick();promptEl.textContent=current.prompt;
current.options.forEach(opt=>{const b=document.createElement('button');b.className='ortho-option';b.textContent=opt;b.addEventListener('click',()=>check(opt));optionsEl.appendChild(b);});
hintBtn.onclick=()=>{hintText.textContent='💡 '+(current.explain||current.note||currentTopic.rule_text||'');hintText.classList.remove('hidden');hintBtn.style.display='none';};}
function check(opt){if(answered)return;answered=true;const ok=opt===current.answer,key=topicKey(current);if(ok)sCorrect++;else sWrong++;updStats();progress.total++;if(ok){progress.correct[key]=(progress.correct[key]||0)+1;delete progress.wrong[key];}else{progress.wrong[key]=(progress.wrong[key]||0)+1;delete progress.correct[key];}saveProgress();feedback.textContent=ok?'✅ Верно!':`❌ Правильно: ${current.answer}`;feedback.className='feedback '+(ok?'correct':'wrong');rule.textContent=current.explain||current.note||'';optionsEl.querySelectorAll('.ortho-option').forEach(b=>{if(b.textContent===current.answer)b.classList.add('correct');else if(b.textContent===opt&&!ok)b.classList.add('wrong');});hintBtn.style.display='none';}
nextBtn.addEventListener('click',next);updStats();next();}
function renderTest(customPool=null){if(currentTopic.type==='stress')renderStressTest(customPool);else if(currentTopic.type==='orthography')renderOrthoTest();else $topicContent.innerHTML='<div class="rule-text">Тест скоро появится.</div>';}
function renderStressTest(customPool=null){
const basePool=customPool||WORDS;let testQuestions=[],qIndex=0,correctCount=0,wrongCount=0,answered=false,sessionWrongWords=[];
const setupEl=document.createElement('div');setupEl.className='test-setup';$topicContent.appendChild(setupEl);
const h3=document.createElement('h3');h3.textContent='Настройка теста';setupEl.appendChild(h3);
const srcLabel=document.createElement('label');srcLabel.textContent='Отбор слов';const sourceSel=document.createElement('select');sourceSel.innerHTML='<option value="all">Все слова</option><option value="wrong">Только слова с ошибками</option><option value="fresh">Только не выученные</option>';srcLabel.appendChild(sourceSel);setupEl.appendChild(srcLabel);
const getFilteredPool=()=>{let p=[...basePool];if(sourceSel.value==='wrong')p=p.filter(w=>progress.wrong[w.word]);else if(sourceSel.value==='fresh')p=p.filter(w=>!progress.correct[w.word]);return p;};
const picker=buildCountPicker(getFilteredPool().length,10);setupEl.appendChild(picker.wrap);
sourceSel.addEventListener('change',()=>{const n=getFilteredPool().length;picker.setTotal(n);});
const startBtn=document.createElement('button');startBtn.className='test-start-btn';startBtn.textContent='Начать тест';setupEl.appendChild(startBtn);
const liveStats=document.createElement('div');liveStats.className='test-live-stats hidden';$topicContent.appendChild(liveStats);
const wordArea=document.createElement('div');wordArea.className='word-area';const wordEl=document.createElement('div');wordEl.className='word',clarifyEl=document.createElement('div');clarifyEl.className='clarify',lettersEl=document.createElement('div');lettersEl.className='letters';wordArea.append(wordEl,clarifyEl,lettersEl);$topicContent.appendChild(wordArea);
const feedback=document.createElement('div');feedback.className='feedback',rule=document.createElement('div');rule.className='rule';$topicContent.append(feedback,rule);
const nextBtn=document.createElement('button');nextBtn.className='next-btn';nextBtn.textContent='Дальше →';nextBtn.style.display='none';$topicContent.appendChild(nextBtn);
const resultEl=document.createElement('div');resultEl.className='test-result hidden';$topicContent.appendChild(resultEl);
const resultActions=document.createElement('div');resultActions.className='test-result-actions hidden';$topicContent.appendChild(resultActions);
function updLive(){if(!testQuestions.length)return;const tot=testQuestions.length,acc=(correctCount+wrongCount)===0?0:Math.round(100*correctCount/(correctCount+wrongCount));liveStats.innerHTML=`<span>Вопрос ${Math.min(qIndex+1,tot)} из ${tot}</span><span><span class="ls-ok">✅ ${correctCount}</span> · <span class="ls-bad">❌ ${wrongCount}</span> · 🎯 ${acc}%</span>`;}
function startTest(){const poolAll=getFilteredPool();if(!poolAll.length){alert('Нет подходящих слов.');return;}let count=parseInt(picker.input.value||'1',10)||1;count=Math.max(1,Math.min(poolAll.length,count));const pool=[...poolAll].sort(()=>Math.random()-.5).slice(0,count);testQuestions=pool;qIndex=0;correctCount=0;wrongCount=0;sessionWrongWords=[];setupEl.classList.add('hidden');resultEl.classList.add('hidden');resultActions.classList.add('hidden');resultActions.innerHTML='';liveStats.classList.remove('hidden');wordArea.style.display='flex';updLive();showQuestion();}
function showQuestion(){answered=false;feedback.textContent='';feedback.className='feedback';rule.textContent='';rule.className='rule';nextBtn.style.display='none';lettersEl.innerHTML='';lettersEl.className='letters';clarifyEl.textContent='';const q=testQuestions[qIndex];wordEl.textContent=q.word;clarifyEl.textContent=q.clarify||'';const len=q.word.length;if(len>12)lettersEl.classList.add('xs');else if(len>9)lettersEl.classList.add('sm');else if(len>7)lettersEl.classList.add('md');q.word.split('').forEach((ch,i)=>{const el=document.createElement('span');el.className='letter';el.textContent=ch;if(VOWELS.has(ch.toLowerCase())){el.classList.add('vowel');el.dataset.idx=String(i);el.addEventListener('click',()=>checkAnswer(i));}else el.classList.add('consonant');lettersEl.appendChild(el);});updLive();}
function checkAnswer(idx){if(answered)return;answered=true;const q=testQuestions[qIndex],ci=q.stress_idx,ok=idx===ci;if(ok)correctCount++;else{wrongCount++;sessionWrongWords.push(q);}progress.total++;if(ok){progress.correct[q.word]=(progress.correct[q.word]||0)+1;delete progress.wrong[q.word];}else{progress.wrong[q.word]=(progress.wrong[q.word]||0)+1;delete progress.correct[q.word];}saveProgress();lettersEl.querySelectorAll('.letter.vowel').forEach(el=>{const i=+el.dataset.idx;el.classList.add('disabled');if(i===ci)el.classList.add('correct');if(i===idx&&!ok)el.classList.add('wrong');});const cw=q.word.slice(0,ci)+q.word[ci].toUpperCase()+q.word.slice(ci+1);feedback.textContent=ok?'✅ Верно!':`❌ Правильно: ${cw}`;feedback.className='feedback '+(ok?'correct':'wrong');const r=q.rule||'',ex=q.explain||'';if(ex){rule.textContent='💡 '+ex;rule.className='rule';}else if(r==='исключение'||!r){rule.textContent='Исключение — запомните';rule.className='rule exception';}else{rule.textContent='Правило: '+r;rule.className='rule';}updLive();nextBtn.textContent=(qIndex+1>=testQuestions.length)?'Показать результат':'Дальше →';nextBtn.style.display='block';}
function finishTest(){qIndex=testQuestions.length;wordArea.style.display='none';nextBtn.style.display='none';feedback.textContent='';rule.textContent='';const tot=testQuestions.length,acc=tot===0?0:Math.round(100*correctCount/tot);liveStats.innerHTML=`<span>Завершено</span><span><span class="ls-ok">✅ ${correctCount}</span> · <span class="ls-bad">❌ ${wrongCount}</span> · 🎯 ${acc}%</span>`;resultEl.classList.remove('hidden');resultEl.innerHTML=`<div>Тест завершён</div><div style="font-size:15px;margin-top:6px;color:var(--muted)">Правильных: ${correctCount} из ${tot} (${acc}%)</div>`;resultActions.classList.remove('hidden');resultActions.innerHTML='';const retry=document.createElement('button');retry.className='btn-primary';retry.textContent='Пройти ещё раз';retry.onclick=()=>{resultEl.classList.add('hidden');resultActions.classList.add('hidden');liveStats.classList.remove('hidden');wordArea.style.display='flex';startTest();};resultActions.appendChild(retry);if(sessionWrongWords.length){const wb=document.createElement('button');wb.className='btn-warn';wb.textContent=`Прорешать ошибки (${sessionWrongWords.length})`;wb.onclick=()=>{resultEl.classList.add('hidden');resultActions.classList.add('hidden');liveStats.classList.remove('hidden');wordArea.style.display='flex';testQuestions=[...sessionWrongWords];qIndex=0;correctCount=0;wrongCount=0;sessionWrongWords=[];updLive();showQuestion();};resultActions.appendChild(wb);}const sb=document.createElement('button');sb.className='btn-secondary';sb.textContent='Изменить настройки';sb.onclick=()=>{resultEl.classList.add('hidden');resultActions.classList.add('hidden');liveStats.classList.add('hidden');wordArea.style.display='none';setupEl.classList.remove('hidden');};resultActions.appendChild(sb);}
nextBtn.addEventListener('click',()=>{if(qIndex+1>=testQuestions.length)finishTest();else{qIndex++;showQuestion();}});startBtn.addEventListener('click',startTest);}
function renderOrthoTest(){
const tasks=currentTopic.tasks||[];if(!tasks.length){$topicContent.innerHTML='<div class="rule-text">Для этой темы пока нет заданий.</div>';return;}
let testQuestions=[],qIndex=0,correctCount=0,wrongCount=0,answered=false,sessionWrongQuestions=[];
const setupEl=document.createElement('div');setupEl.className='test-setup';$topicContent.appendChild(setupEl);
const h3=document.createElement('h3');h3.textContent='Настройка теста';setupEl.appendChild(h3);
const srcLabel=document.createElement('label');srcLabel.textContent='Отбор заданий';const sourceSel=document.createElement('select');sourceSel.innerHTML='<option value="all">Все задания</option><option value="wrong">Только задания с ошибками</option><option value="fresh">Только не выученные</option>';srcLabel.appendChild(sourceSel);setupEl.appendChild(srcLabel);
const getFilteredPool=()=>{let p=[...tasks];if(sourceSel.value==='wrong')p=p.filter(q=>progress.wrong[topicKey(q)]);else if(sourceSel.value==='fresh')p=p.filter(q=>!progress.correct[topicKey(q)]);return p;};
const picker=buildCountPicker(getFilteredPool().length,10);setupEl.appendChild(picker.wrap);
sourceSel.addEventListener('change',()=>{const n=getFilteredPool().length;picker.setTotal(n);});
const startBtn=document.createElement('button');startBtn.className='test-start-btn';startBtn.textContent='Начать тест';setupEl.appendChild(startBtn);
const liveStats=document.createElement('div');liveStats.className='test-live-stats hidden';$topicContent.appendChild(liveStats);
const wordArea=document.createElement('div');wordArea.className='word-area';const promptEl=document.createElement('div');promptEl.className='ortho-prompt',optionsEl=document.createElement('div');optionsEl.className='ortho-options';wordArea.append(promptEl,optionsEl);$topicContent.appendChild(wordArea);
const feedback=document.createElement('div');feedback.className='feedback',rule=document.createElement('div');rule.className='rule';$topicContent.append(feedback,rule);
const nextBtn=document.createElement('button');nextBtn.className='next-btn';nextBtn.textContent='Дальше →';nextBtn.style.display='none';$topicContent.appendChild(nextBtn);
const resultEl=document.createElement('div');resultEl.className='test-result hidden';$topicContent.appendChild(resultEl);
const resultActions=document.createElement('div');resultActions.className='test-result-actions hidden';$topicContent.appendChild(resultActions);
function updLive(){if(!testQuestions.length)return;const tot=testQuestions.length,acc=(correctCount+wrongCount)===0?0:Math.round(100*correctCount/(correctCount+wrongCount));liveStats.innerHTML=`<span>Вопрос ${Math.min(qIndex+1,tot)} из ${tot}</span><span><span class="ls-ok">✅ ${correctCount}</span> · <span class="ls-bad">❌ ${wrongCount}</span> · 🎯 ${acc}%</span>`;}
function startTest(){const poolAll=getFilteredPool();if(!poolAll.length){alert('Нет подходящих заданий.');return;}let count=parseInt(picker.input.value||'1',10)||1;count=Math.max(1,Math.min(poolAll.length,count));const pool=[...poolAll].sort(()=>Math.random()-.5).slice(0,count);testQuestions=pool;qIndex=0;correctCount=0;wrongCount=0;sessionWrongQuestions=[];setupEl.classList.add('hidden');resultEl.classList.add('hidden');resultActions.classList.add('hidden');resultActions.innerHTML='';liveStats.classList.remove('hidden');wordArea.style.display='flex';updLive();showQuestion();}
function showQuestion(){answered=false;feedback.textContent='';feedback.className='feedback';rule.textContent='';rule.className='rule';nextBtn.style.display='none';optionsEl.innerHTML='';const q=testQuestions[qIndex];promptEl.textContent=q.prompt;q.options.forEach(opt=>{const b=document.createElement('button');b.className='ortho-option';b.textContent=opt;b.addEventListener('click',()=>check(opt));optionsEl.appendChild(b);});updLive();}
function check(opt){if(answered)return;answered=true;const q=testQuestions[qIndex],ok=opt===q.answer,key=topicKey(q);if(ok)correctCount++;else{wrongCount++;sessionWrongQuestions.push(q);}progress.total++;if(ok){progress.correct[key]=(progress.correct[key]||0)+1;delete progress.wrong[key];}else{progress.wrong[key]=(progress.wrong[key]||0)+1;delete progress.correct[key];}saveProgress();feedback.textContent=ok?'✅ Верно!':`❌ Правильно: ${q.answer}`;feedback.className='feedback '+(ok?'correct':'wrong');rule.textContent=q.explain||q.note||'';optionsEl.querySelectorAll('.ortho-option').forEach(b=>{if(b.textContent===q.answer)b.classList.add('correct');else if(b.textContent===opt&&!ok)b.classList.add('wrong');});updLive();nextBtn.textContent=(qIndex+1>=testQuestions.length)?'Показать результат':'Дальше →';nextBtn.style.display='block';}
function finishTest(){qIndex=testQuestions.length;wordArea.style.display='none';nextBtn.style.display='none';feedback.textContent='';rule.textContent='';const tot=testQuestions.length,acc=tot===0?0:Math.round(100*correctCount/tot);liveStats.innerHTML=`<span>Завершено</span><span><span class="ls-ok">✅ ${correctCount}</span> · <span class="ls-bad">❌ ${wrongCount}</span> · 🎯 ${acc}%</span>`;resultEl.classList.remove('hidden');resultEl.innerHTML=`<div>Тест завершён</div><div style="font-size:15px;margin-top:6px;color:var(--muted)">Правильных: ${correctCount} из ${tot} (${acc}%)</div>`;resultActions.classList.remove('hidden');resultActions.innerHTML='';const retry=document.createElement('button');retry.className='btn-primary';retry.textContent='Пройти ещё раз';retry.onclick=()=>{resultEl.classList.add('hidden');resultActions.classList.add('hidden');liveStats.classList.remove('hidden');wordArea.style.display='flex';startTest();};resultActions.appendChild(retry);if(sessionWrongQuestions.length){const wb=document.createElement('button');wb.className='btn-warn';wb.textContent=`Прорешать ошибки (${sessionWrongQuestions.length})`;wb.onclick=()=>{resultEl.classList.add('hidden');resultActions.classList.add('hidden');liveStats.classList.remove('hidden');wordArea.style.display='flex';testQuestions=[...sessionWrongQuestions];qIndex=0;correctCount=0;wrongCount=0;sessionWrongQuestions=[];updLive();showQuestion();};resultActions.appendChild(wb);}const sb=document.createElement('button');sb.className='btn-secondary';sb.textContent='Изменить настройки';sb.onclick=()=>{resultEl.classList.add('hidden');resultActions.classList.add('hidden');liveStats.classList.add('hidden');wordArea.style.display='none';setupEl.classList.remove('hidden');};resultActions.appendChild(sb);}
nextBtn.addEventListener('click',()=>{if(qIndex+1>=testQuestions.length)finishTest();else{qIndex++;showQuestion();}});startBtn.addEventListener('click',startTest);}
init();