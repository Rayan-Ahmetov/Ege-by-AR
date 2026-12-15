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

// --- ТЕСТ (без подсказок) ---
function renderTest() {
  let questions = [];
  let qIndex = 0;
  let correctCount = 0;
  let answered = false;

  const progressEl = document.createElement('div');
  progressEl.className = 'test-progress';
  $topicContent.appendChild(progressEl);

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

  function startTest() {
    questions = [...WORDS].sort(() => Math.random() - 0.5).slice(0, 10);
    qIndex = 0;
    correctCount = 0;
    nextQuestion();
  }

  function nextQuestion() {
    answered = false;
    feedback.textContent = '';
    feedback.className = 'feedback';
    rule.textContent = '';
    rule.className = 'rule';
    nextBtn.style.display = 'none';
    lettersEl.innerHTML = '';
    lettersEl.className = 'letters';
    clarifyEl.textContent = '';

    if (qIndex >= questions.length) {
      showResult();
      return;
    }
    const q = questions[qIndex];
    progressEl.textContent = `Вопрос ${qIndex + 1} из ${questions.length}`;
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
  }

  function checkAnswer(idx) {
    if (answered) return;
    answered = true;
    const q = questions[qIndex];
    const correctIdx = q.stress_idx;
    const isCorrect = idx === correctIdx;
    if (isCorrect) correctCount++;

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

    nextBtn.style.display = 'block';
  }

  nextBtn.addEventListener('click', () => {
    qIndex++;
    nextQuestion();
  });

  function showResult() {
    progressEl.textContent = '';
    wordArea.style.display = 'none';
    feedback.textContent = '';
    rule.textContent = '';
    nextBtn.style.display = 'none';
    resultEl.classList.remove('hidden');
    resultEl.textContent = `Тест завершён: ${correctCount} из ${questions.length} правильных.`;
    const restart = document.createElement('button');
    restart.className = 'restart-btn';
    restart.textContent = 'Пройти ещё раз';
    restart.onclick = () => {
      resultEl.classList.add('hidden');
      wordArea.style.display = 'flex';
      restart.remove();
      startTest();
    };
    $topicContent.appendChild(restart);
  }

  startTest();
}

init();