const VOWELS = new Set('аеёиоуыэюя'.split(''));
const STORAGE_KEY = 'ege_udareniya_progress_v1';

let WORDS = [];
let progress = { correct: {}, wrong: {}, total: 0 };
let state = { mode: 'all', pos: 'Все', cat: 'Все' };
let current = null;
let answered = false;

const $stats = document.getElementById('stats');
const $word = document.getElementById('word');
const $clarify = document.getElementById('clarify');
const $letters = document.getElementById('letters');
const $feedback = document.getElementById('feedback');
const $rule = document.getElementById('rule');
const $pos = document.getElementById('posFilter');
const $cat = document.getElementById('catFilter');
const $next = document.getElementById('nextBtn');

function loadProgress() {
  try {
    const s = localStorage.getItem(STORAGE_KEY);
    if (s) return JSON.parse(s);
  } catch (e) {}
  return { correct: {}, wrong: {}, total: 0 };
}

function saveProgress() {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(progress)); } catch (e) {}
}

function updateStats() {
  const c = Object.keys(progress.correct).length;
  const w = Object.keys(progress.wrong).length;
  const t = progress.total;
  const acc = t === 0 ? 0 : Math.round(100 * c / t);
  $stats.textContent = `✓ правильных: ${c}   ✗ с ошибками: ${w}   точность: ${acc}%`;
}

function pool() {
  let list = WORDS;
  if (state.pos !== 'Все') list = list.filter(w => w.pos === state.pos);
  if (state.cat === 'Исключения') list = list.filter(w => w.rule === 'исключение');
  else if (state.cat === 'С правилом') list = list.filter(w => w.rule && w.rule !== 'исключение');
  if (state.mode === 'correct') list = list.filter(w => progress.correct[w.word]);
  else if (state.mode === 'wrong') list = list.filter(w => progress.wrong[w.word]);
  return list;
}

function pickTask(list) {
  const weights = list.map(w => 1 + (progress.wrong[w.word] || 0) * 3);
  const total = weights.reduce((a, b) => a + b, 0);
  let r = Math.random() * total;
  for (let i = 0; i < list.length; i++) {
    r -= weights[i];
    if (r <= 0) return list[i];
  }
  return list[list.length - 1];
}

function nextTask() {
  answered = false;
  current = null;
  $feedback.textContent = '';
  $feedback.className = 'feedback';
  $rule.textContent = '';
  $rule.className = 'rule';
  $letters.innerHTML = '';
  $letters.className = 'letters';
  $word.className = 'word';
  $clarify.textContent = '';

  const list = pool();
  if (list.length === 0) {
    $word.textContent = 'В этом режиме пока нет слов. Пройдите слова в режиме «Все».';
    $word.className = 'word empty';
    return;
  }
  current = pickTask(list);
  renderTask(current);
}

function renderTask(task) {
  $word.textContent = task.word;
  $clarify.textContent = task.clarify || '';

  const len = task.word.length;
  $letters.className = 'letters';
  if (len > 12) $letters.classList.add('xs');
  else if (len > 9) $letters.classList.add('sm');
  else if (len > 7) $letters.classList.add('md');

  task.word.split('').forEach((ch, i) => {
    const el = document.createElement('span');
    el.className = 'letter';
    el.textContent = ch;
    if (VOWELS.has(ch.toLowerCase())) {
      el.classList.add('vowel');
      el.dataset.idx = String(i);
      el.addEventListener('click', () => onLetterClick(i));
    } else {
      el.classList.add('consonant');
    }
    $letters.appendChild(el);
  });
}

function onLetterClick(idx) {
  if (answered || !current) return;
  answered = true;

  const correctIdx = current.stress_idx;
  const isCorrect = idx === correctIdx;
  const word = current.word;

  progress.total++;
  if (isCorrect) {
    progress.correct[word] = (progress.correct[word] || 0) + 1;
    delete progress.wrong[word];
  } else {
    progress.wrong[word] = (progress.wrong[word] || 0) + 1;
    delete progress.correct[word];
  }
  saveProgress();
  updateStats();

  $letters.querySelectorAll('.letter.vowel').forEach(el => {
    const i = parseInt(el.dataset.idx, 10);
    el.classList.add('disabled');
    if (i === correctIdx) el.classList.add('correct');
    if (i === idx && !isCorrect) el.classList.add('wrong');
  });

  const correctWord = highlight(current.word, correctIdx);
  if (isCorrect) {
    $feedback.textContent = '✅ Верно!';
    $feedback.className = 'feedback correct';
  } else {
    $feedback.textContent = `❌ Правильно: ${correctWord}`;
    $feedback.className = 'feedback wrong';
  }

  const rule = current.rule || 'исключение';
  if (rule === 'исключение') {
    $rule.textContent = 'Исключение — запомните';
    $rule.className = 'rule exception';
  } else {
    $rule.textContent = 'Правило: ' + rule;
    $rule.className = 'rule';
  }
}

function highlight(word, idx) {
  return word.slice(0, idx) + word[idx].toUpperCase() + word.slice(idx + 1);
}

function bindEvents() {
  document.querySelectorAll('.tab').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.tab').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      state.mode = btn.dataset.mode;
      nextTask();
    });
  });
  $pos.addEventListener('change', () => { state.pos = $pos.value; nextTask(); });
  $cat.addEventListener('change', () => { state.cat = $cat.value; nextTask(); });
  $next.addEventListener('click', nextTask);
  document.addEventListener('keydown', e => {
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); nextTask(); }
  });
}

async function init() {
  if ('serviceWorker' in navigator) {
    try { await navigator.serviceWorker.register('sw.js'); } catch (e) { console.warn(e); }
  }
  try {
    const res = await fetch('words.json');
    const json = await res.json();
    WORDS = json.words;
  } catch (e) {
    $word.textContent = 'Не удалось загрузить слова. Откройте через хостинг.';
    $word.className = 'word empty';
    return;
  }
  progress = loadProgress();
  const positions = [...new Set(WORDS.map(w => w.pos).filter(Boolean))].sort();
  $pos.innerHTML = '<option>Все</option>' + positions.map(p => `<option>${p}</option>`).join('');
  updateStats();
  bindEvents();
  nextTask();
}

init();