const VOWELS = new Set('аеёиоуыэюя'.split(''));
const STORAGE_KEY = 'ege_progress_v1';

let TOPICS = [];
let WORDS = [];
let progress = { correct: {}, wrong: {}, total: 0 };
let currentSubject = null;
let currentTopic = null;
let currentTab = 'rule';
let trainerInfinite = false;

// состояние бесконечного режима (сохраняется при переключении вкладок)
let trainerRemaining = null;
let trainerSessionWrong = {};
let trainerPoolKey = '';

const $home = document.getElementById('homeScreen');
const $topic = document.getElementById('topicScreen');
const $subjects = document.getElementById('subjectsList');
const $search = document.getElementById('searchInput');
const $searchResults = document.getElementById('searchResults');
const $back = document.getElementById('backBtn');
const $topicTitle = document.getElementById('topicTitle');
const $topicContent = document.getElementById('topicContent');
const $ttabs = document.querySelectorAll('.ttab');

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

function injectStyles() {
  if (document.getElementById('trainer-extra-styles')) return;
  const style = document.createElement('style');
  style.id = 'trainer-extra-styles';
  style.textContent = `
    .trainer-controls { display: flex; align-items: center; gap: 10px; margin: 8px 0; flex-wrap: wrap; }
    .trainer-controls label { display: flex; align-items: center; gap: 6px; font-size: 13px; color: var(--text); cursor: pointer; }
    .trainer-controls input[type="checkbox"] { width: 18px; height: 18px; accent-color: var(--accent); }
    .reset-btn { margin-left: auto; background: var(--card); border: 1px solid var(--bad); color: var(--bad); border-radius: 10px; padding: 8px 12px; font-size: 12px; font-weight: 600; cursor: pointer; font-family: inherit; }
    .hint-btn-trainer { width: 100%; margin-top: 8px; padding: 12px; border: 2px solid var(--accent); border-radius: 12px; background: var(--card); color: var(--accent); font-size: 15px; font-weight: 700; cursor: pointer; font-family: inherit; }
    .hint-text-trainer { background: var(--accent-soft); border-radius: 12px; padding: 10px 12px; font-size: 13px; color: var(--text); margin-top: 8px; }
    .all-done { text-align: center; font-size: 16px; font-weight: 700; color: var(--ok); margin: 16px 0; }

    .test-setup { background: var(--card); border-radius: 16px; padding: 16px; box-shadow: 0 4px 16px rgba(0,0,0,0.06); display: flex; flex-direction: column; gap: 12px; }
    .test-setup h3 { font-size: 16px; margin-bottom: 2px; }
    .test-setup label { display: flex; flex-direction: column; gap: 4px; font-size: 13px; color: var(--muted); }
    .test-setup select { padding: 10px 26px 10px 10px; border: 1px solid #cdd5e0; border-radius: 10px; background: var(--card); color: var(--text); font-size: 14px; font-family: inherit; appearance: none; background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='8' viewBox='0 0 12 8'%3E%3Cpath fill='%23666' d='M6 8L0 0h12z'/%3E%3C/svg%3E"); background-repeat: no-repeat; background-position: right 10px center; }
    .test-start-btn { width: 100%; padding: 14px; border: none; border-radius: 14px; background: linear-gradient(135deg, #3a6fb0, #5b8fd6); color: white; font-size: 16px; font-weight: 700; cursor: pointer; font-family: inherit; box-shadow: 0 5px 14px rgba(58,111,176,0.35); }
    .test-live-stats { display: flex; justify-content: space-between; align-items: center; background: var(--card); border-radius: 12px; padding: 10px 12px; box-shadow: 0 2px 10px rgba(0,0,0,0.05); font-size: 13px; font-weight: 600; color: var(--text); margin-bottom: 8px; }
    .test-live-stats .ls-ok { color: var(--ok); }
    .test-live-stats .ls-bad { color: var(--bad); }
    .test-result-actions { display: flex; flex-direction: column; gap: 8px; margin-top: 12px; }
    .test-result-actions button { width: 100%; padding: 14px; border-radius: 14px; font-size: 15px; font-weight: 700; cursor: pointer; font-family: inherit; border: none; }
    .btn-primary { background: linear-gradient(135deg, #3a6fb0, #5b8fd6); color: white; box-shadow: 0 5px 14px rgba(58,111,176,0.35); }
    .btn-secondary { background: var(--card); color: var(--accent); border: 2px solid var(--accent) !important; }
    .btn-warn { background: var(--card); color: var(--bad); border: 2px solid var(--bad) !important; }
  `;
  document.head.appendChild(style);
}

async function init() {
  injectStyles();
  if ('serviceWorker' in navigator) {
    try { await navigator.serviceWorker.register('sw.js'); } catch (e) {}
  }
  progress = loadProgress();
  try {
    const [tRes, wRes] = await Promise.all([
      fetch('topics.json'),
      fetch('words.json')
    ]);
    const tJson = await tRes.json();
    const wJson = await wRes.json();
    TOPICS = tJson.subjects;
    WORDS = wJson.words;
  } catch (e) {
    document.body.innerHTML = '<p style="padding:20px">Не удалось загрузить данные. Проверьте интернет при первом запуске.</p>';
    return;
  }
  renderHome();
  bindHome();
}

// --- ГЛАВНЫЙ ЭКРАН ---
function renderHome() {
  $subjects.innerHTML = '';
  TOPICS.forEach(subj => {
    const card = document.createElement('div');
    card.className = 'subject-card';
    card.innerHTML = `
      <div class="subject-icon">${subj.icon || '📚'}</div>
      <div>
        <div class="subject-name">${subj.name}</div>
        <div class="subject-topics">Тем: ${subj.topics.length}</div>
      </div>
    `;
    card.addEventListener('click', () => {
      if (subj.topics.length === 1) openTopic(subj, subj.topics[0]);
      else showSubjectTopics(subj);
    });
    $subjects.appendChild(card);
  });
}

function bindHome() {
  $search.addEventListener('input', () => {
    const q = $search.value.trim().toLowerCase();
    if (!q) {
      $subjects.classList.remove('hidden');
      $searchResults.classList.add('hidden');
      return;
    }
    $subjects.classList.add('hidden');
    $searchResults.classList.remove('hidden');
    const results = [];
    TOPICS.forEach(subj => {
      subj.topics.forEach(topic => {
        if (topic.name.toLowerCase().includes(q) || subj.name.toLowerCase().includes(q)) {
          results.push({ subj, topic });
        }
      });
    });
    $searchResults.innerHTML = '';
    if (results.length === 0) {
      $searchResults.innerHTML = '<div class="search-item">Ничего не найдено</div>';
      return;
    }
    results.forEach(({ subj, topic }) => {
      const item = document.createElement('div');
      item.className = 'search-item';
      item.innerHTML = `
        <div class="t-name">${topic.name}</div>
        <div class="t-sub">${subj.name} · ${topic.exam || ''}</div>
      `;
      item.addEventListener('click', () => openTopic(subj, topic));
      $searchResults.appendChild(item);
    });
  });
}

function showSubjectTopics(subj) {
  $subjects.classList.add('hidden');
  $searchResults.classList.remove('hidden');
  $searchResults.innerHTML = '';
  subj.topics.forEach(topic => {
    const item = document.createElement('div');
    item.className = 'search-item';
    item.innerHTML = `
      <div class="t-name">${topic.name}</div>
      <div class="t-sub">${subj.name} · ${topic.exam || ''}</div>
    `;
    item.addEventListener('click', () => openTopic(subj, topic));
    $searchResults.appendChild(item);
  });
}

// --- ЭКРАН ТЕМЫ ---
function openTopic(subj, topic) {
  currentSubject = subj;
  currentTopic = topic;
  currentTab = 'rule';
  $home.classList.remove('active');
  $topic.classList.add('active');
  $topicTitle.textContent = topic.name;
  $ttabs.forEach(t => t.classList.toggle('active', t.dataset.tab === 'rule'));
  renderTab();
}

$back.addEventListener('click', () => {
  $topic.classList.remove('active');
  $home.classList.add('active');
  $search.value = '';
  $subjects.classList.remove('hidden');
  $searchResults.classList.add('hidden');
});

$ttabs.forEach(tab => {
  tab.addEventListener('click', () => {
    $ttabs.forEach(t => t.classList.remove('active'));
    tab.classList.add('active');
    currentTab = tab.dataset.tab;
    renderTab();
  });
});

function renderTab() {
  $topicContent.innerHTML = '';
  if (currentTab === 'rule') renderRule();
  else if (currentTab === 'trainer') renderTrainer();
  else if (currentTab === 'test') renderTest();
}

function renderRule() {
  const div = document.createElement('div');
  div.className = 'rule-text';
  div.textContent = currentTopic.rule_text || 'Правило пока не добавлено.';
  $topicContent.appendChild(div);
}

// --- ТРЕНАЖЁР УДАРЕНИЙ ---
function renderTrainer() {
  const filters = document.createElement('div');
  filters.className = 'filters';
  const posSel = document.createElement('select');
  posSel.innerHTML = '<option>Все</option>' + [...new Set(WORDS.map(w => w.pos))].sort().map(p => `<option>${p}</option>`).join('');
  const catSel = document.createElement('select');
  catSel.innerHTML = '<option>Все</option><option>Исключения</option><option>С правилом</option>';
  filters.appendChild(posSel);
  filters.appendChild(catSel);
  $topicContent.appendChild(filters);

  const controls = document.createElement('div');
  controls.className = 'trainer-controls';
  const infLabel = document.createElement('label');
  const infCheck = document.createElement('input');
  infCheck.type = 'checkbox';
  infCheck.checked = trainerInfinite;
  infLabel.appendChild(infCheck);
  infLabel.appendChild(document.createTextNode('Бесконечный режим'));
  controls.appendChild(infLabel);

  const resetBtn = document.createElement('button');
  resetBtn.className = 'reset-btn';
  resetBtn.textContent = 'Сбросить прогресс';
  resetBtn.onclick = () => {
    if (confirm('Сбросить прогресс по всем словам?')) {
      progress.correct = {};
      progress.wrong = {};
      progress.total = 0;
      saveProgress();
      trainerRemaining = null;
      trainerSessionWrong = {};
      trainerPoolKey = '';
      resetTrainer();
    }
  };
  controls.appendChild(resetBtn);
  $topicContent.appendChild(controls);

  const wordArea = document.createElement('div');
  wordArea.className = 'word-area';
  const wordEl = document.createElement('div');
  wordEl.className = 'word';
  const clarifyEl = document.createElement('div');
  clarifyEl.className = 'clarify';
  const lettersEl = document.createElement('div');
  lettersEl.className = 'letters';
  wordArea.appendChild(wordEl);
  wordArea.appendChild(clarifyEl);
  wordArea.appendChild(lettersEl);
  $topicContent.appendChild(wordArea);

  const feedback = document.createElement('div');
  feedback.className = 'feedback';
  const rule = document.createElement('div');
  rule.className = 'rule';
  $topicContent.appendChild(feedback);
  $topicContent.appendChild(rule);

  const hintBtn = document.createElement('button');
  hintBtn.className = 'hint-btn-trainer';
  hintBtn.textContent = '💡 Подсказка';
  $topicContent.appendChild(hintBtn);

  const hintText = document.createElement('div');
  hintText.className = 'hint-text-trainer hidden';
  $topicContent.appendChild(hintText);

  const nextBtn = document.createElement('button');
  nextBtn.className = 'next-btn';
  nextBtn.textContent = 'Дальше →';
  $topicContent.appendChild(nextBtn);

  const allDone = document.createElement('div');
  allDone.className = 'all-done hidden';
  allDone.textContent = 'Все слова пройдены! 🎉';
  $topicContent.appendChild(allDone);

  let current = null;
  let answered = false;

  function getPool() {
    let list = WORDS;
    if (posSel.value !== 'Все') list = list.filter(w => w.pos === posSel.value);
    if (catSel.value === 'Исключения') list = list.filter(w => w.rule === 'исключение');
    else if (catSel.value === 'С правилом') list = list.filter(w => w.rule && w.rule !== 'исключение');
    return list;
  }

  function updatePoolKey() {
    return `${posSel.value}|${catSel.value}|${trainerInfinite}`;
  }

  function resetTrainer() {
    const pool = getPool();
    if (trainerInfinite) {
      trainerRemaining = [...pool];
      trainerSessionWrong = {};
    } else {
      trainerRemaining = null;
      trainerSessionWrong = {};
    }
    trainerPoolKey = updatePoolKey();
    next();
  }

  function pickFrom(list) {
    const weights = list.map(w => 1 + (progress.wrong[w.word] || 0) * 2 + (trainerSessionWrong[w.word] || 0) * 3);
    const total = weights.reduce((a, b) => a + b, 0);
    let r = Math.random() * total;
    for (let i = 0; i < list.length; i++) {
      r -= weights[i];
      if (r <= 0) return list[i];
    }
    return list[list.length - 1];
  }

  function next() {
    answered = false;
    feedback.textContent = '';
    feedback.className = 'feedback';
    rule.textContent = '';
    rule.className = 'rule';
    hintText.classList.add('hidden');
    hintText.textContent = '';
    hintBtn.style.display = 'block';
    lettersEl.innerHTML = '';
    lettersEl.className = 'letters';
    clarifyEl.textContent = '';
    allDone.classList.add('hidden');
    wordArea.style.display = 'flex';

    const key = updatePoolKey();
    if (key !== trainerPoolKey) {
      trainerPoolKey = key;
      trainerRemaining = null;
      trainerSessionWrong = {};
    }

    if (trainerInfinite) {
      if (trainerRemaining === null) {
        trainerRemaining = [...getPool()];
      }
      if (trainerRemaining.length === 0) {
        wordEl.textContent = 'Все слова пройдены! 🎉';
        wordEl.className = 'word empty';
        lettersEl.innerHTML = '';
        hintBtn.style.display = 'none';
        allDone.classList.remove('hidden');
        current = null;
        return;
      }
      current = pickFrom(trainerRemaining);
    } else {
      const pool = getPool();
      if (pool.length === 0) {
        wordEl.textContent = 'Нет слов в этом фильтре';
        wordEl.className = 'word empty';
        current = null;
        return;
      }
      current = pickFrom(pool);
    }

    wordEl.textContent = current.word;
    clarifyEl.textContent = current.clarify || '';
    const len = current.word.length;
    if (len > 12) lettersEl.classList.add('xs');
    else if (len > 9) lettersEl.classList.add('sm');
    else if (len > 7) lettersEl.classList.add('md');

    current.word.split('').forEach((ch, i) => {
      const el = document.createElement('span');
      el.className = 'letter';
      el.textContent = ch;
      if (VOWELS.has(ch.toLowerCase())) {
        el.classList.add('vowel');
        el.dataset.idx = String(i);
        el.addEventListener('click', () => check(i));
      } else el.classList.add('consonant');
      lettersEl.appendChild(el);
    });

    hintBtn.onclick = () => {
      const ex = current.explain || current.rule || 'Исключение — запомните';
      hintText.textContent = '💡 ' + ex;
      hintText.classList.remove('hidden');
      hintBtn.style.display = 'none';
    };
  }

  function check(idx) {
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

    if (trainerInfinite) {
      if (isCorrect) {
        trainerRemaining = trainerRemaining.filter(w => w.word !== word);
      } else {
        trainerSessionWrong[word] = (trainerSessionWrong[word] || 0) + 1;
      }
    }

    lettersEl.querySelectorAll('.letter.vowel').forEach(el => {
      const i = parseInt(el.dataset.idx, 10);
      el.classList.add('disabled');
      if (i === correctIdx) el.classList.add('correct');
      if (i === idx && !isCorrect) el.classList.add('wrong');
    });

    const correctWord = word.slice(0, correctIdx) + word[correctIdx].toUpperCase() + word.slice(correctIdx + 1);
    if (isCorrect) {
      feedback.textContent = '✅ Верно!';
      feedback.className = 'feedback correct';
    } else {
      feedback.textContent = `❌ Правильно: ${correctWord}`;
      feedback.className = 'feedback wrong';
    }

    const r = current.rule || '';
    const ex = current.explain || '';
    if (ex) { rule.textContent = '💡 ' + ex; rule.className = 'rule'; }
    else if (r === 'исключение' || !r) { rule.textContent = 'Исключение — запомните'; rule.className = 'rule exception'; }
    else { rule.textContent = 'Правило: ' + r; rule.className = 'rule'; }

    hintBtn.style.display = 'none';
  }

  nextBtn.addEventListener('click', next);
  posSel.addEventListener('change', () => { trainerRemaining = null; trainerSessionWrong = {}; trainerPoolKey = ''; next(); });
  catSel.addEventListener('change', () => { trainerRemaining = null; trainerSessionWrong = {}; trainerPoolKey = ''; next(); });
  infCheck.addEventListener('change', () => {
    trainerInfinite = infCheck.checked;
    trainerRemaining = null;
    trainerSessionWrong = {};
    trainerPoolKey = '';
    next();
  });

  resetTrainer();
}

// --- ТЕСТ (без подсказок, с непрерывной статистикой и выбором количества) ---
function renderTest(customPool = null) {
  const basePool = customPool || WORDS;

  let testQuestions = [];
  let qIndex = 0;
  let correctCount = 0;
  let wrongCount = 0;
  let answered = false;
  let sessionWrongWords = [];

  // Блок настроек
  const setupEl = document.createElement('div');
  setupEl.className = 'test-setup';
  setupEl.innerHTML = `
    <h3>Настройка теста</h3>
    <label>Количество слов
      <select id="testCountSel">
        <option value="5">5</option>
        <option value="10" selected>10</option>
        <option value="15">15</option>
        <option value="20">20</option>
        <option value="30">30</option>
        <option value="50">50</option>
        <option value="all">Все слова</option>
      </select>
    </label>
    <label>Отбор слов
      <select id="testSourceSel">
        <option value="all">Все слова</option>
        <option value="wrong">Только слова с ошибками</option>
        <option value="fresh">Только не выученные (без правильных ответов)</option>
      </select>
    </label>
    <button class="test-start-btn" id="testStartBtn">Начать тест</button>
  `;
  $topicContent.appendChild(setupEl);

  // Живая статистика
  const liveStats = document.createElement('div');
  liveStats.className = 'test-live-stats hidden';
  $topicContent.appendChild(liveStats);

  // Область слова
  const wordArea = document.createElement('div');
  wordArea.className = 'word-area';
  const wordEl = document.createElement('div');
  wordEl.className = 'word';
  const clarifyEl = document.createElement('div');
  clarifyEl.className = 'clarify';
  const lettersEl = document.createElement('div');
  lettersEl.className = 'letters';
  wordArea.appendChild(wordEl);
  wordArea.appendChild(clarifyEl);
  wordArea.appendChild(lettersEl);
  $topicContent.appendChild(wordArea);

  const feedback = document.createElement('div');
  feedback.className = 'feedback';
  const rule = document.createElement('div');
  rule.className = 'rule';
  $topicContent.appendChild(feedback);
  $topicContent.appendChild(rule);

  const nextBtn = document.createElement('button');
  nextBtn.className = 'next-btn';
  nextBtn.textContent = 'Дальше →';
  nextBtn.style.display = 'none';
  $topicContent.appendChild(nextBtn);

  const resultEl = document.createElement('div');
  resultEl.className = 'test-result hidden';
  $topicContent.appendChild(resultEl);

  const resultActions = document.createElement('div');
  resultActions.className = 'test-result-actions hidden';
  $topicContent.appendChild(resultActions);

  const countSel = setupEl.querySelector('#testCountSel');
  const sourceSel = setupEl.querySelector('#testSourceSel');
  const startBtn = setupEl.querySelector('#testStartBtn');

  function updateLiveStats() {
    if (testQuestions.length === 0) return;
    const done = qIndex + (answered ? 1 : 0);
    const total = testQuestions.length;
    const acc = (correctCount + wrongCount) === 0
      ? 0
      : Math.round(100 * correctCount / (correctCount + wrongCount));
    liveStats.innerHTML = `
      <span>Вопрос ${Math.min(qIndex + 1, total)} из ${total}</span>
      <span><span class="ls-ok">✅ ${correctCount}</span> · <span class="ls-bad">❌ ${wrongCount}</span> · 🎯 ${acc}%</span>
    `;
  }

  function startTest() {
    const countVal = countSel.value;
    const sourceVal = sourceSel.value;
    let pool = [...basePool];

    if (sourceVal === 'wrong') {
      pool = pool.filter(w => progress.wrong[w.word]);
    } else if (sourceVal === 'fresh') {
      pool = pool.filter(w => !progress.correct[w.word]);
    }

    // перемешиваем
    pool.sort(() => Math.random() - 0.5);

    if (countVal !== 'all') {
      const n = parseInt(countVal, 10);
      pool = pool.slice(0, n);
    }

    if (pool.length === 0) {
      alert('Нет подходящих слов для выбранных настроек.');
      return;
    }

    testQuestions = pool;
    qIndex = 0;
    correctCount = 0;
    wrongCount = 0;
    sessionWrongWords = [];

    setupEl.classList.add('hidden');
    resultEl.classList.add('hidden');
    resultActions.classList.add('hidden');
    resultActions.innerHTML = '';
    liveStats.classList.remove('hidden');
    wordArea.style.display = 'flex';

    updateLiveStats();
    showQuestion();
  }

  function showQuestion() {
    answered = false;
    feedback.textContent = '';
    feedback.className = 'feedback';
    rule.textContent = '';
    rule.className = 'rule';
    nextBtn.style.display = 'none';
    lettersEl.innerHTML = '';
    lettersEl.className = 'letters';
    clarifyEl.textContent = '';

    const q = testQuestions[qIndex];
    wordEl.textContent = q.word;
    clarifyEl.textContent = q.clarify || '';
    const len = q.word.length;
    if (len > 12) lettersEl.classList.add('xs');
    else if (len > 9) lettersEl.classList.add('sm');
    else if (len > 7) lettersEl.classList.add('md');

    q.word.split('').forEach((ch, i) => {
      const el = document.createElement('span');
      el.className = 'letter';
      el.textContent = ch;
      if (VOWELS.has(ch.toLowerCase())) {
        el.classList.add('vowel');
        el.dataset.idx = String(i);
        el.addEventListener('click', () => checkAnswer(i));
      } else el.classList.add('consonant');
      lettersEl.appendChild(el);
    });

    updateLiveStats();
  }

  function checkAnswer(idx) {
    if (answered) return;
    answered = true;
    const q = testQuestions[qIndex];
    const correctIdx = q.stress_idx;
    const isCorrect = idx === correctIdx;
    if (isCorrect) correctCount++;
    else {
      wrongCount++;
      sessionWrongWords.push(q);
    }

    progress.total++;
    if (isCorrect) {
      progress.correct[q.word] = (progress.correct[q.word] || 0) + 1;
      delete progress.wrong[q.word];
    } else {
      progress.wrong[q.word] = (progress.wrong[q.word] || 0) + 1;
      delete progress.correct[q.word];
    }
    saveProgress();

    lettersEl.querySelectorAll('.letter.vowel').forEach(el => {
      const i = parseInt(el.dataset.idx, 10);
      el.classList.add('disabled');
      if (i === correctIdx) el.classList.add('correct');
      if (i === idx && !isCorrect) el.classList.add('wrong');
    });

    const correctWord = q.word.slice(0, correctIdx) + q.word[correctIdx].toUpperCase() + q.word.slice(correctIdx + 1);
    if (isCorrect) {
      feedback.textContent = '✅ Верно!';
      feedback.className = 'feedback correct';
    } else {
      feedback.textContent = `❌ Правильно: ${correctWord}`;
      feedback.className = 'feedback wrong';
    }

    const r = q.rule || '';
    const ex = q.explain || '';
    if (ex) { rule.textContent = '💡 ' + ex; rule.className = 'rule'; }
    else if (r === 'исключение' || !r) { rule.textContent = 'Исключение — запомните'; rule.className = 'rule exception'; }
    else { rule.textContent = 'Правило: ' + r; rule.className = 'rule'; }

    updateLiveStats();
    nextBtn.textContent = (qIndex + 1 >= testQuestions.length) ? 'Показать результат' : 'Дальше →';
    nextBtn.style.display = 'block';
  }

  function finishTest() {
    qIndex = testQuestions.length;
    wordArea.style.display = 'none';
    nextBtn.style.display = 'none';
    feedback.textContent = '';
    rule.textContent = '';

    const total = testQuestions.length;
    const acc = total === 0 ? 0 : Math.round(100 * correctCount / total);

    liveStats.innerHTML = `
      <span>Завершено</span>
      <span><span class="ls-ok">✅ ${correctCount}</span> · <span class="ls-bad">❌ ${wrongCount}</span> · 🎯 ${acc}%</span>
    `;

    resultEl.classList.remove('hidden');
    resultEl.innerHTML = `
      <div>Тест завершён</div>
      <div style="font-size:15px; margin-top:6px; color: var(--muted);">
        Правильных: ${correctCount} из ${total} (${acc}%)
      </div>
    `;

    resultActions.classList.remove('hidden');
    resultActions.innerHTML = '';

    const retryBtn = document.createElement('button');
    retryBtn.className = 'btn-primary';
    retryBtn.textContent = 'Пройти ещё раз';
    retryBtn.onclick = () => {
      resultEl.classList.add('hidden');
      resultActions.classList.add('hidden');
      liveStats.classList.remove('hidden');
      wordArea.style.display = 'flex';
      startTest();
    };
    resultActions.appendChild(retryBtn);

    if (sessionWrongWords.length > 0) {
      const wrongBtn = document.createElement('button');
      wrongBtn.className = 'btn-warn';
      wrongBtn.textContent = `Прорешать ошибки (${sessionWrongWords.length})`;
      wrongBtn.onclick = () => {
        resultEl.classList.add('hidden');
        resultActions.classList.add('hidden');
        liveStats.classList.remove('hidden');
        wordArea.style.display = 'flex';
        testQuestions = [...sessionWrongWords];
        qIndex = 0;
        correctCount = 0;
        wrongCount = 0;
        sessionWrongWords = [];
        updateLiveStats();
        showQuestion();
      };
      resultActions.appendChild(wrongBtn);
    }

    const settingsBtn = document.createElement('button');
    settingsBtn.className = 'btn-secondary';
    settingsBtn.textContent = 'Изменить настройки';
    settingsBtn.onclick = () => {
      resultEl.classList.add('hidden');
      resultActions.classList.add('hidden');
      liveStats.classList.add('hidden');
      wordArea.style.display = 'none';
      setupEl.classList.remove('hidden');
    };
    resultActions.appendChild(settingsBtn);
  }

  nextBtn.addEventListener('click', () => {
    if (qIndex + 1 >= testQuestions.length) {
      finishTest();
    } else {
      qIndex++;
      showQuestion();
    }
  });

  startBtn.addEventListener('click', startTest);
}

init();