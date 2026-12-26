(() => {
  'use strict';
  const STORAGE_KEY = 'ringosEnglishQuest_v1';
  const curriculum = window.RINGO_CURRICULUM || [];
  const months = window.RINGO_MONTHS || [];
  const $ = (id) => document.getElementById(id);
  const LEVEL_NAMES = ['ROOKIE','EXPLORER','SCOUT','STRIKER','PLAYMAKER','CREATOR','CHALLENGER','STORYTELLER','STRATEGIST','COMMUNICATOR','PRO PLAYER','ENGLISH HERO'];
  const DAY_TITLES = ['VOCAB BOOST','SENTENCE BUILDER','LISTEN & REPEAT','MINI CONVERSATION','REAL-LIFE MISSION','QUICK REVIEW','WEEKLY BOSS'];
  const DAY_NOTES = [
    'Descubrí palabras nuevas y decilas en voz alta.',
    'Construí una frase completa con el modelo de esta semana.',
    'Escuchá con atención y repetí la frase tres veces.',
    'Imaginá una conversación y respondé sin traducir palabra por palabra.',
    'Usá el inglés en una situación de la vida real.',
    'Repasá lo aprendido e intentá decirlo sin mirar.',
    '¡Desafío semanal! Hablá durante unos segundos usando lo que aprendiste.'
  ];
  let state = loadState();
  let activeView = 'questView';
  let session = { spoken: false, correct: false, answered: false, selected: null };
  let toastTimer = null;
  let deferredInstallPrompt = null;

  function setupInstallExperience() {
    const installButton = $('installApp');
    if (!installButton) return;

    const isStandalone = () => window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true;
    if (isStandalone()) installButton.classList.add('hidden');

    window.addEventListener('beforeinstallprompt', (event) => {
      event.preventDefault();
      deferredInstallPrompt = event;
      if (!isStandalone()) installButton.classList.remove('hidden');
    });

    installButton.addEventListener('click', async () => {
      if (!deferredInstallPrompt) {
        showToast('En Chrome: menú ⋮ → Instalar aplicación o Agregar a pantalla principal.');
        return;
      }
      deferredInstallPrompt.prompt();
      const choice = await deferredInstallPrompt.userChoice;
      deferredInstallPrompt = null;
      if (choice && choice.outcome === 'accepted') {
        installButton.classList.add('hidden');
        showToast('¡Ringo Quest se está instalando!');
      } else {
        showToast('Podés instalarla más tarde desde el menú del navegador.');
      }
    });

    window.addEventListener('appinstalled', () => {
      deferredInstallPrompt = null;
      installButton.classList.add('hidden');
      showToast('¡App instalada! Buscá Ringo Quest en tu pantalla de inicio.');
    });

    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible' && isStandalone()) installButton.classList.add('hidden');
    });
  }

  function blankState() {
    return { startedAt: null, completedDays: [], listenCount: 0, speakingCount: 0, checkpoints: {} };
  }
  function loadState() {
    try {
      const parsed = JSON.parse(localStorage.getItem(STORAGE_KEY));
      if (!parsed || typeof parsed !== 'object') return blankState();
      return { ...blankState(), ...parsed, completedDays: Array.isArray(parsed.completedDays) ? parsed.completedDays : [], checkpoints: parsed.checkpoints || {} };
    } catch (_) { return blankState(); }
  }
  function saveState() {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); }
    catch (_) { showToast('Could not save progress in this browser.'); }
  }
  function todayKey(date = new Date()) {
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, '0');
    const d = String(date.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }
  function currentDay() { return Math.min(state.completedDays.length + 1, 365); }
  function currentWeek() { return Math.min(Math.ceil(currentDay() / 7), 52); }
  function getWeek(day = currentDay()) {
    if (day >= 365) return curriculum[51];
    return curriculum[Math.min(51, Math.floor((day - 1) / 7))];
  }
  function dayInWeek(day = currentDay()) { return day === 365 ? 6 : (day - 1) % 7; }
  function uniqueWordsLearned() {
    const words = new Set();
    state.completedDays.forEach(item => {
      const day = typeof item === 'number' ? item : item.day;
      const week = day >= 365 ? curriculum[51] : curriculum[Math.min(51, Math.floor((day - 1) / 7))];
      (week?.words || []).forEach(word => words.add(word[0]));
    });
    return words.size;
  }
  function streakCount() {
    const dates = new Set(state.completedDays.map(item => typeof item === 'number' ? '' : item.date).filter(Boolean));
    if (!dates.size) return 0;
    let cursor = new Date();
    if (!dates.has(todayKey(cursor))) cursor.setDate(cursor.getDate() - 1);
    let count = 0;
    while (dates.has(todayKey(cursor))) { count++; cursor.setDate(cursor.getDate() - 1); }
    return count;
  }
  function xpTotal() { return state.completedDays.length * 25 + state.speakingCount * 5; }
  function levelInfo() {
    const level = Math.min(12, Math.floor((currentDay() - 1) / 31) + 1);
    return { number: String(level).padStart(2, '0'), name: LEVEL_NAMES[level - 1] };
  }
  function showToast(message) {
    const toast = $('toast');
    if (!toast) return;
    toast.textContent = message;
    toast.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove('show'), 2300);
  }
  function speak(text, lang = 'en-US') {
    if (!('speechSynthesis' in window)) {
      showToast('Audio is not available in this browser. Read it aloud instead!');
      return;
    }
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = lang;
    utterance.rate = 0.86;
    utterance.pitch = 1.04;
    window.speechSynthesis.speak(utterance);
    state.listenCount += 1;
    saveState();
    updateTopStats();
    updateQuickStats();
  }
  function missionFor(day, week) {
    const idx = dayInWeek(day);
    const special = day === 365;
    const prompt = special
      ? 'Give your final one-minute talk: introduce yourself, talk about football and gaming, tell one thing you did this year and one plan for next year.'
      : [
          `Say the five new words. Choose your favourite word and use it in a short sentence.`,
          `Say the model sentence. Then change one detail to make it true for you.`,
          `Listen to the model sentence three times. Repeat it slowly, then at normal speed.`,
          week.speak,
          week.speak,
          `Say two sentences using at least two words from this week's word list.`,
          week.speak
        ][idx];
    const promptEs = special
      ? 'Tu presentación final: presentate, hablá del fútbol y los videojuegos, contá algo que hiciste este año y un plan para el próximo.'
      : [
          'Decí las cinco palabras nuevas. Elegí tu favorita y usala en una oración corta.',
          'Decí la frase modelo. Después cambiá un detalle para que sea verdadera para vos.',
          'Escuchá la frase tres veces. Repetila despacio y después a velocidad normal.',
          week.promptEs,
          week.promptEs,
          'Decí dos frases usando al menos dos palabras de la lista de esta semana.',
          week.promptEs
        ][idx];
    return { title: special ? 'THE FINAL BOSS' : DAY_TITLES[idx], note: special ? 'Your final speaking challenge. Show what you can do!' : DAY_NOTES[idx], prompt, promptEs, index: idx };
  }
  function getQuiz(day, week) {
    const idx = (day - 1) % week.words.length;
    const target = week.words[idx];
    const all = Array.from(new Map(curriculum.flatMap(item => item.words).filter(word => word[0] !== target[0]).map(word => [word[0], word])).values());
    const seed = day * 17 + 11;
    const pool = all.slice().sort((a, b) => hash(a[0] + seed) - hash(b[0] + seed));
    const options = [target[0], ...pool.slice(0, 3).map(item => item[0])];
    const shuffled = options.sort((a, b) => hash(a + seed + 'x') - hash(b + seed + 'x'));
    return { target, options: shuffled };
  }
  function hash(str) {
    let h = 0;
    for (let i = 0; i < str.length; i++) h = (h * 31 + str.charCodeAt(i)) | 0;
    return Math.abs(h % 997);
  }
  function setView(viewId) {
    activeView = viewId;
    ['questView','mapView','progressView'].forEach(id => $(id).classList.toggle('hidden', id !== viewId));
    document.querySelectorAll('.nav-btn').forEach(btn => btn.classList.toggle('active', btn.dataset.view === viewId));
    if (viewId === 'questView') renderLesson();
    if (viewId === 'mapView') renderMap();
    if (viewId === 'progressView') renderProgress();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }
  function updateTopStats() {
    $('topXp').textContent = `${xpTotal()} XP`;
    $('topStreak').textContent = `${streakCount()} day${streakCount() === 1 ? '' : 's'}`;
  }
  function updateQuickStats() {
    $('speakingCount').textContent = state.speakingCount;
    $('listeningCount').textContent = state.listenCount;
    $('wordCount').textContent = uniqueWordsLearned();
  }
  function renderQuestHeader() {
    const day = currentDay();
    const week = currentWeek();
    const info = levelInfo();
    $('greetingTitle').textContent = day === 365 && state.completedDays.length === 365 ? 'You did it, Ringo!' : 'Hey, Ringo!';
    $('greetingSub').textContent = day === 365 ? 'One last mission. You have come a long way.' : 'Ready to level up your English?';
    $('levelNumber').textContent = info.number;
    $('levelName').textContent = info.name;
    $('progressTitle').textContent = `Mission ${Math.min(day, 365)} of 365`;
    $('yearPercent').textContent = `${Math.round((state.completedDays.length / 365) * 100)}%`;
    $('yearProgressFill').style.width = `${Math.min(100, (state.completedDays.length / 365) * 100)}%`;
    $('weekLabel').textContent = `WEEK ${String(week).padStart(2,'0')} / 52`;
    $('stageLabel').textContent = day === 365 ? 'FINAL BOSS' : getWeek(day).stage;
    updateQuickStats();
  }
  function renderLesson() {
    renderQuestHeader();
    if (state.completedDays.length >= 365) {
      $('todayLesson').innerHTML = `<div class="lesson-top"><span class="lesson-tag">YEAR COMPLETE</span><span class="lesson-time">🏆 365 / 365</span></div><h2>You are an ENGLISH HERO, Ringo!</h2><p class="lesson-subtitle">Terminaste la aventura. Tu próximo paso es usar el inglés en conversaciones reales.</p><div class="speak-challenge"><h3>🎤 YOUR NEXT CHALLENGE</h3><p>Give your one-minute presentation to a family member. Talk about yourself, football, gaming and one plan for the future.</p><p class="prompt-es">Hacé tu presentación final para alguien de tu familia. Después, seguí practicando un poquito cada día.</p></div><div class="complete-row"><span class="complete-hint">Tu recorrido quedó guardado en este dispositivo.</span><button id="viewFinalProgress" class="complete-btn">VIEW MY PROGRESS</button></div>`;
      $('viewFinalProgress').addEventListener('click', () => setView('progressView'));
      return;
    }
    const day = currentDay();
    const week = getWeek(day);
    const mission = missionFor(day, week);
    const quiz = getQuiz(day, week);
    session = { spoken: false, correct: false, answered: false, selected: null };
    const wordsHtml = week.words.map(([en, es]) => `
      <div class="word-chip"><button class="word-audio" data-say="${en}" aria-label="Listen to ${en}">🔊</button><b>${en}</b><small>${es}</small></div>`).join('');
    const optionsHtml = quiz.options.map(option => `<button class="quiz-option" data-answer="${option}">${option}</button>`).join('');
    const special = day === 365;
    $('todayLesson').innerHTML = `
      <div class="lesson-top"><span class="lesson-tag">${special ? 'YEAR FINALE' : `WEEK ${String(currentWeek()).padStart(2,'0')} · ${week.stage}`}</span><span class="lesson-time">⏱ 10 MIN</span></div>
      <h2>${special ? 'The Final Boss: Ringo’s Story' : week.title}</h2>
      <p class="lesson-subtitle">${week.theme} · ${week.goal}</p>
      <div class="mission-steps">
        <div class="mission-step"><b>01</b><small>Warm-up<br>1 min</small></div>
        <div class="mission-step"><b>02</b><small>Listen<br>2 min</small></div>
        <div class="mission-step"><b>03</b><small>Learn<br>2 min</small></div>
        <div class="mission-step"><b>04</b><small>Speak<br>3 min</small></div>
        <div class="mission-step"><b>05</b><small>Challenge<br>2 min</small></div>
      </div>
      <div class="lesson-content-grid">
        <div class="lesson-box"><h3>🧠 WORD POWER</h3><div class="word-grid">${wordsHtml}</div></div>
        <div class="lesson-box"><h3>💬 TODAY'S ENGLISH</h3><div class="model-line">${week.model}</div><p class="meaning-line">${week.meaning}</p><button class="listen-btn" id="listenPhrase">🔊 LISTEN TO THE PHRASE</button><p class="meaning-line"><b>Pattern:</b> ${week.grammar}</p></div>
      </div>
      <div class="speak-challenge"><h3>🗣️ ${mission.title} · ${mission.note}</h3><p>${mission.prompt}</p><p class="prompt-es">${mission.promptEs}</p><div class="speak-actions"><button class="secondary-btn" id="hearPrompt">🔊 Hear the model</button><button class="speak-check" id="spokenBtn">I SAID IT OUT LOUD ✓</button></div></div>
      <div class="challenge-box"><div class="challenge-head"><h3>⚡ QUICK CHALLENGE</h3><span>🎯</span></div><p class="quiz-question">Which English word means “${quiz.target[1]}”?</p><div class="quiz-options">${optionsHtml}</div><p id="quizFeedback" class="quiz-feedback">Choose one answer. You can try again if you need to.</p></div>
      <div class="complete-row"><span class="complete-hint">To finish: say your answer out loud and solve the quick challenge.</span><button id="completeMission" class="complete-btn" disabled>COMPLETE MISSION +30 XP</button></div>
    `;
    document.querySelectorAll('[data-say]').forEach(btn => btn.addEventListener('click', () => speak(btn.dataset.say)));
    $('listenPhrase').addEventListener('click', () => speak(week.model));
    $('hearPrompt').addEventListener('click', () => speak(week.model));
    $('spokenBtn').addEventListener('click', () => {
      session.spoken = true;
      $('spokenBtn').classList.add('done');
      $('spokenBtn').textContent = 'SPEAKING PRACTICE DONE ✓';
      updateCompleteButton();
      showToast('Great job! Speaking practice completed.');
    });
    document.querySelectorAll('[data-answer]').forEach(btn => btn.addEventListener('click', () => chooseAnswer(btn, quiz.target[0], quiz.target[1])));
    $('completeMission').addEventListener('click', completeMission);
  }
  function chooseAnswer(button, correct, translation) {
    if (session.correct) return;
    session.answered = true;
    session.selected = button.dataset.answer;
    document.querySelectorAll('[data-answer]').forEach(btn => {
      btn.classList.remove('selected','correct','wrong');
      if (btn.dataset.answer === correct) btn.classList.add('correct');
      else if (btn === button) btn.classList.add('wrong');
    });
    if (session.selected === correct) {
      session.correct = true;
      $('quizFeedback').textContent = `Correct! “${correct}” means “${translation}”. Nice work!`;
      $('quizFeedback').style.color = 'var(--mint)';
      showToast('Nice! Challenge cleared.');
    } else {
      $('quizFeedback').textContent = 'Not quite. Try again — mistakes are part of the quest!';
      $('quizFeedback').style.color = 'var(--pink)';
      const clicked = button;
      clicked.classList.add('wrong');
      clicked.disabled = true;
    }
    updateCompleteButton();
  }
  function updateCompleteButton() {
    const button = $('completeMission');
    if (button) button.disabled = !(session.spoken && session.correct);
  }
  function completeMission() {
    if (!(session.spoken && session.correct)) return;
    const day = currentDay();
    if (state.completedDays.some(item => (typeof item === 'number' ? item : item.day) === day)) return;
    state.completedDays.push({ day, date: todayKey(), completedAt: new Date().toISOString() });
    state.speakingCount += 1;
    saveState();
    updateTopStats();
    const isFinal = day === 365;
    const isBoss = day % 7 === 0;
    showFinishModal(day, isFinal, isBoss);
  }
  function showFinishModal(day, isFinal, isBoss) {
    let title = isFinal ? 'QUEST COMPLETE!' : isBoss ? 'WEEKLY BOSS DEFEATED!' : 'MISSION COMPLETE!';
    let message = isFinal
      ? 'You completed 365 missions. You can now introduce yourself and talk about your favourite things in English. Keep your English adventure going!'
      : isBoss
        ? `You finished week ${Math.ceil(day/7)}. Your weekly goal: ${getWeek(day).canDo}`
        : 'One small step every day becomes a big achievement. See you in the next mission!';
    const overlay = document.createElement('div');
    overlay.className = 'finish-overlay';
    overlay.innerHTML = `<div class="finish-modal"><div class="trophy">${isFinal ? '🏆' : isBoss ? '🛡️' : '⭐'}</div><span class="card-kicker">+30 XP · PLAYER 01</span><h2>${title}</h2><p>${message}</p><p><strong>${isFinal ? 'ENGLISH HERO' : 'Keep going, Ringo!'}</strong></p><button class="primary-btn" id="modalContinue">${isFinal ? 'VIEW MY PROGRESS' : 'NEXT MISSION'} ➜</button></div>`;
    document.body.appendChild(overlay);
    $('modalContinue').addEventListener('click', () => {
      overlay.remove();
      renderQuestHeader();
      if (isFinal) setView('progressView'); else renderLesson();
      updateTopStats();
    });
    updateTopStats();
  }
  function renderMap() {
    const completed = state.completedDays.length;
    $('mapSummary').innerHTML = `<span>✅ ${completed}/365 missions complete</span><span>🗓️ ${Math.min(52, Math.ceil(Math.max(1, completed)/7))}/52 weeks reached</span><span>⭐ ${xpTotal()} XP earned</span>`;
    $('monthMap').innerHTML = months.map((month, index) => {
      const bounds = month.weeks.split('–').map(Number);
      const firstDay = (bounds[0] - 1) * 7 + 1;
      const lastDay = Math.min(365, bounds[1] * 7);
      const total = lastDay - firstDay + 1;
      const done = state.completedDays.filter(item => {
        const day = typeof item === 'number' ? item : item.day;
        return day >= firstDay && day <= lastDay;
      }).length;
      const active = currentDay() >= firstDay && currentDay() <= lastDay;
      const pct = Math.round(done / total * 100);
      return `<article class="month-card ${active ? 'active' : ''} ${done === total ? 'completed' : ''}" data-number="${String(index+1).padStart(2,'0')}"><div class="month-top"><span class="month-number">MONTH ${String(index+1).padStart(2,'0')} · ${month.level}</span><span class="month-state">${done === total ? '✓ CLEARED' : active ? 'IN PROGRESS' : `${pct}%`}</span></div><h3>${month.name}</h3><div class="month-weeks">WEEKS ${month.weeks}</div><p>${month.summary}</p><div class="month-goal"><b>CHECKPOINT:</b> ${month.checkpoint}</div><div class="month-progress"><span style="width:${pct}%"></span></div></article>`;
    }).join('') + `<article class="month-card ${completed === 365 ? 'completed' : ''}" data-number="★"><div class="month-top"><span class="month-number">FINAL DAY · DAY 365</span><span class="month-state">${completed === 365 ? '✓ CLEARED' : 'FINAL BOSS'}</span></div><h3>Ringo's English Story</h3><div class="month-weeks">THE FINAL SPEAKING PROJECT</div><p>Una presentación breve para mostrar todo lo que puede hacer.</p><div class="month-goal"><b>GOAL:</b> Talk about yourself, your interests, one past experience and one future plan.</div><div class="month-progress"><span style="width:${completed === 365 ? 100 : 0}%"></span></div></article>`;
  }
  function renderProgress() {
    const missions = state.completedDays.length;
    const speaking = state.speakingCount;
    const listening = state.listenCount;
    const vocab = uniqueWordsLearned();
    const totalWords = new Set(curriculum.flatMap(item => item.words.map(w => w[0]))).size;
    const speakingPct = Math.min(100, Math.round(speaking / 365 * 100));
    const listeningPct = Math.min(100, Math.round(listening / 730 * 100));
    const vocabPct = Math.min(100, Math.round(vocab / totalWords * 100));
    $('progressXp').textContent = xpTotal();
    $('progressMissions').textContent = missions;
    $('progressStreak').textContent = streakCount();
    $('progressSpeaking').textContent = speaking;
    setSkill('Speaking', speakingPct);
    setSkill('Listening', listeningPct);
    setSkill('Vocab', vocabPct);
    renderCheckpoints();
  }
  function setSkill(name, value) {
    $(`skill${name}`).style.width = `${value}%`;
    $(`skill${name}Text`).textContent = `${value}%`;
  }
  function renderCheckpoints() {
    $('checkpointList').innerHTML = months.map((month, index) => {
      const key = String(index + 1);
      const selected = state.checkpoints[key] || '';
      return `<div class="checkpoint-item"><h3>MONTH ${key.padStart(2,'0')} · ${month.name}</h3><p>${month.checkpoint}</p><div class="checkpoint-options"><button data-check="${key}" data-value="with-help" class="${selected === 'with-help' ? 'active' : ''}">With help</button><button data-check="${key}" data-value="independent" class="${selected === 'independent' ? 'active' : ''}">On my own</button><button data-check="${key}" data-value="not-yet" class="${selected === 'not-yet' ? 'active' : ''}">Not yet</button></div></div>`;
    }).join('');
    document.querySelectorAll('[data-check]').forEach(button => button.addEventListener('click', () => {
      const key = button.dataset.check;
      state.checkpoints[key] = button.dataset.value;
      saveState();
      renderCheckpoints();
      showToast('Checkpoint saved on this device.');
    }));
  }
  function startQuest() {
    state.startedAt = new Date().toISOString();
    saveState();
    $('welcomeView').classList.add('hidden');
    $('bottomNav').classList.remove('hidden');
    $('questView').classList.remove('hidden');
    renderLesson();
    updateTopStats();
  }
  function resetQuest() {
    const ok = window.confirm('Reset all Ringo’s progress on this device? This cannot be undone.');
    if (!ok) return;
    state = blankState();
    saveState();
    session = { spoken: false, correct: false, answered: false, selected: null };
    $('welcomeView').classList.remove('hidden');
    $('bottomNav').classList.add('hidden');
    ['questView','mapView','progressView'].forEach(id => $(id).classList.add('hidden'));
    updateTopStats();
    showToast('Adventure reset. Start again whenever you are ready!');
  }
  function init() {
    setupInstallExperience();
    if (curriculum.length !== 52) console.warn('Ringo curriculum should contain 52 weeks.');
    $('startJourney').addEventListener('click', startQuest);
    $('resetProgress').addEventListener('click', resetQuest);
    document.querySelectorAll('.nav-btn').forEach(btn => btn.addEventListener('click', () => setView(btn.dataset.view)));
    updateTopStats();
    if (state.startedAt) {
      $('welcomeView').classList.add('hidden');
      $('bottomNav').classList.remove('hidden');
      $('questView').classList.remove('hidden');
      renderLesson();
    }
    if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
      window.addEventListener('load', () => navigator.serviceWorker.register('./service-worker.js').catch(error => console.warn('Service worker:', error)));
    }
  }
  document.addEventListener('DOMContentLoaded', init);
})();
