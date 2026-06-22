// ===== 场景配置 =====
const scenes = [
  { id: 'study',   name: '刷题', icon: '📝', desc: '计时刷题，保持专注' },
  { id: 'memorize', name: '背诵', icon: '📖', desc: '番茄循环，高效记忆' },
  { id: 'read',    name: '阅读', icon: '☕', desc: '正计时阅读，自由节奏' },
  { id: 'free',    name: '自由', icon: '🧘', desc: '无约束，随心学习' }
];

// ===== 氛围配置 =====
const ambiences = [
  { id: 'forest',  name: '森林晨光', emoji: '🌲', audioKey: 'forest', fx: 'beam',
    img: 'https://images.unsplash.com/photo-1441974231531-c6227db76b6e?w=1920&q=85' },
  { id: 'mountain', name: '远山云雾', emoji: '🏔️', audioKey: 'wind', fx: 'mist',
    img: 'https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?w=1920&q=85' },
  { id: 'ocean',   name: '静谧海滩', emoji: '🌊', audioKey: 'ocean', fx: 'ripple',
    img: 'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?w=1920&q=85' },
  { id: 'lake',    name: '薄雾湖畔', emoji: '🏞️', audioKey: 'rain', fx: 'ripple',
    img: 'https://images.unsplash.com/photo-1470071459604-3b5ec3a7fe05?w=1920&q=85' },
  { id: 'rain',    name: '雨落窗边', emoji: '🌧️', audioKey: 'rain', fx: 'window-rain',
    img: 'https://images.unsplash.com/photo-1428592953211-a077635bc8cc?w=1920&q=85' },
  { id: 'night',   name: '星空竹林', emoji: '🌙', audioKey: 'night', fx: 'firefly',
    img: 'https://images.unsplash.com/photo-1504196606672-aef5c9cefc92?w=1920&q=85' },
  { id: 'autumn',  name: '秋日森林', emoji: '🍂', audioKey: 'wind', fx: 'leaf',
    img: 'https://images.unsplash.com/photo-1445282768818-728615cc910a?w=1920&q=85' },
  { id: 'sakura',  name: '樱花庭院', emoji: '🌸', audioKey: 'forest', fx: 'petal',
    img: 'https://images.unsplash.com/photo-1522383225653-ed111181a951?w=1920&q=85' },
  { id: 'desert',  name: '荒漠星空', emoji: '✨', audioKey: 'wind', fx: 'dust',
    img: 'https://images.unsplash.com/photo-1419242902214-272b3f66ee7a?w=1920&q=85' }
];

// ===== 音频：多路 CDN 兜底 =====
// jsdelivr 国内有节点，statically 作备选
const SOUND_FILES = {
  rain:   'rain.mp3',
  ocean:  'ocean.mp3',
  forest: 'forest.mp3',
  wind:   'wind.mp3',
  night:  'night.mp3'
};
const CDN_SOURCES = [
  'https://cdn.jsdelivr.net/gh/bradtraversy/ambient-sound-mixer@master/sounds/',
  'https://cdn.statically.io/gh/bradtraversy/ambient-sound-mixer/master/sounds/',
  'https://raw.githubusercontent.com/bradtraversy/ambient-sound-mixer/master/sounds/'
];

// ===== DOM 元素 =====
const bgLayer   = document.getElementById('bg-layer');
const fxLayer   = document.getElementById('fx-layer');
const sceneSelect = document.getElementById('scene-select');
const studyRoom  = document.getElementById('study-room');
const sceneCards = document.getElementById('scene-cards');
const sceneTitle = document.getElementById('scene-title');
const timerDisplay = document.getElementById('timer-display');
const timerLabel  = document.getElementById('timer-label');
const btnPlay     = document.getElementById('btn-play');
const modePomo    = document.getElementById('mode-pomo');
const modeSw      = document.getElementById('mode-sw');
const backBtn     = document.getElementById('back-btn');
const musicBtn    = document.getElementById('music-btn');
const ambienceFab = document.getElementById('ambience-fab');
const ambienceOverlay = document.getElementById('ambience-overlay');
const ambienceGrid    = document.getElementById('ambience-grid');
const ambienceClose   = document.getElementById('ambience-close');

// ===== 音频：多路尝试加载 =====
const audio = new Audio();
audio.loop = true;
audio.volume = 0.4;
let musicOn = false;
let currentAudioKey = null;
let cdnIdx = 0;

function tryLoadAudio(key, sourceIdx) {
  if (sourceIdx >= CDN_SOURCES.length) {
    // 所有 CDN 都失败
    musicBtn.classList.add('off');
    musicOn = false;
    return;
  }
  const url = CDN_SOURCES[sourceIdx] + SOUND_FILES[key];
  audio.src = url;
  audio.load();
}

audio.addEventListener('canplay', () => {
  // 加载成功
  if (musicOn) audio.play().catch(() => {});
  musicBtn.classList.remove('off');
});

audio.addEventListener('error', () => {
  cdnIdx++;
  tryLoadAudio(currentAudioKey, cdnIdx);
});

function switchAudio(key) {
  currentAudioKey = key;
  cdnIdx = 0;
  tryLoadAudio(key, 0);
}

function toggleMusic() {
  if (!currentAudioKey) return;
  if (musicOn) {
    audio.pause();
    musicOn = false;
    musicBtn.classList.add('off');
  } else {
    musicOn = true;
    audio.play().catch(() => {});
    musicBtn.classList.remove('off');
  }
}

musicBtn.addEventListener('click', toggleMusic);

// ===== Canvas 窗户雨滴效果 =====
let rainCanvas = null;
let rainCtx = null;
let rainDrops = [];
let rainAnimId = null;
let rainRunning = false;

function initRainCanvas() {
  if (rainCanvas) return;
  rainCanvas = document.createElement('canvas');
  rainCanvas.style.cssText = 'position:fixed;inset:0;z-index:1;pointer-events:none;';
  rainCanvas.width = window.innerWidth;
  rainCanvas.height = window.innerHeight;
  document.body.appendChild(rainCanvas);
  rainCtx = rainCanvas.getContext('2d');

  window.addEventListener('resize', () => {
    rainCanvas.width = window.innerWidth;
    rainCanvas.height = window.innerHeight;
  });
}

class RainDrop {
  constructor(w, h) {
    this.reset(w, h, true);
  }

  reset(w, h, initial) {
    this.x = Math.random() * w;
    this.y = initial ? Math.random() * h : -10 - Math.random() * 60;
    this.r = 0.6 + Math.random() * 2.2;
    this.maxR = this.r + Math.random() * 2.5;
    this.speed = 0.3 + Math.random() * 1.2;
    this.opacity = 0.3 + Math.random() * 0.5;
    this.growing = true;
    this.trail = [];
    this.trailLen = 8 + Math.random() * 20;
  }

  update(w, h) {
    if (this.growing) {
      this.r += 0.03;
      if (this.r >= this.maxR) this.growing = false;
    }
    // 开始滑落
    if (!this.growing) {
      this.y += this.speed;
      this.trail.push({ x: this.x, y: this.y, a: this.opacity });
      if (this.trail.length > this.trailLen) this.trail.shift();
      // 逐渐加速
      this.speed += 0.008;
    }
    // 滑出屏幕
    if (this.y > h + 20) {
      this.reset(w, h, false);
      this.trail = [];
    }
  }

  draw(ctx) {
    // 水痕
    if (this.trail.length > 1) {
      ctx.beginPath();
      ctx.moveTo(this.trail[0].x, this.trail[0].y);
      for (let i = 1; i < this.trail.length; i++) {
        ctx.lineTo(this.trail[i].x, this.trail[i].y);
      }
      ctx.strokeStyle = `rgba(220,235,250,${this.opacity * 0.4})`;
      ctx.lineWidth = this.r * 0.6;
      ctx.lineCap = 'round';
      ctx.stroke();
    }
    // 雨滴本体
    ctx.beginPath();
    ctx.arc(this.x, this.y, this.r, 0, Math.PI * 2);
    const alpha = this.growing ? this.opacity * 0.6 : this.opacity;
    ctx.fillStyle = `rgba(210,230,250,${alpha})`;
    ctx.fill();
    // 高光
    ctx.beginPath();
    ctx.arc(this.x - this.r * 0.3, this.y - this.r * 0.3, this.r * 0.35, 0, Math.PI * 2);
    ctx.fillStyle = `rgba(255,255,255,${alpha * 0.7})`;
    ctx.fill();
  }
}

function startRainEffect() {
  initRainCanvas();
  if (rainRunning) return;
  rainRunning = true;
  const w = rainCanvas.width;
  const h = rainCanvas.height;
  rainDrops = [];
  for (let i = 0; i < 80; i++) rainDrops.push(new RainDrop(w, h));

  function animate() {
    if (!rainRunning) return;
    rainCtx.clearRect(0, 0, w, rainCanvas.width, rainCanvas.height);
    // 玻璃上的雾气
    rainCtx.fillStyle = 'rgba(180,200,220,0.03)';
    rainCtx.fillRect(0, 0, rainCanvas.width, rainCanvas.height);
    rainDrops.forEach(d => { d.update(rainCanvas.width, rainCanvas.height); d.draw(rainCtx); });
    rainAnimId = requestAnimationFrame(animate);
  }
  animate();
}

function stopRainEffect() {
  rainRunning = false;
  if (rainAnimId) { cancelAnimationFrame(rainAnimId); rainAnimId = null; }
  if (rainCanvas) { rainCanvas.remove(); rainCanvas = null; rainCtx = null; }
  rainDrops = [];
}

// ===== 其他视觉特效 =====
let fxTimer = null;
let currentFx = null;

function clearFx() {
  fxLayer.innerHTML = '';
  if (fxTimer) { clearInterval(fxTimer); fxTimer = null; }
  stopRainEffect();
  currentFx = null;
}

function spawnFireflies() {
  for (let i = 0; i < 20; i++) {
    const fly = document.createElement('div');
    fly.className = 'firefly';
    fly.style.left = (10 + Math.random() * 80) + '%';
    fly.style.top = (20 + Math.random() * 60) + '%';
    fly.style.animationDuration = (3 + Math.random() * 5) + 's';
    fly.style.animationDelay = Math.random() * 4 + 's';
    fxLayer.appendChild(fly);
  }
}

function spawnLeaves() {
  const colors = ['#c47a38', '#a0522d', '#d4943a', '#8b6914', '#b8860b'];
  for (let i = 0; i < 18; i++) {
    const leaf = document.createElement('div');
    leaf.className = 'leaf';
    leaf.style.left = Math.random() * 100 + '%';
    leaf.style.width = (8 + Math.random() * 12) + 'px';
    leaf.style.height = (5 + Math.random() * 8) + 'px';
    leaf.style.background = colors[Math.floor(Math.random() * colors.length)];
    leaf.style.borderRadius = '40% 0 40% 0';
    leaf.style.animationDuration = (6 + Math.random() * 10) + 's';
    leaf.style.animationDelay = Math.random() * 10 + 's';
    fxLayer.appendChild(leaf);
  }
}

function spawnPetals() {
  for (let i = 0; i < 22; i++) {
    const petal = document.createElement('div');
    petal.className = 'petal';
    petal.style.left = Math.random() * 100 + '%';
    petal.style.width = (6 + Math.random() * 10) + 'px';
    petal.style.height = (4 + Math.random() * 7) + 'px';
    petal.style.background = ['#ffc0cb','#ffb6c1','#ffd1dc','#ffe4e1','#fff0f5'][Math.floor(Math.random()*5)];
    petal.style.animationDuration = (5 + Math.random() * 9) + 's';
    petal.style.animationDelay = Math.random() * 8 + 's';
    fxLayer.appendChild(petal);
  }
}

function spawnMist() {
  const mist = document.createElement('div');
  mist.className = 'mist-layer';
  fxLayer.appendChild(mist);
}

function spawnBeams() {
  for (let i = 0; i < 6; i++) {
    const beam = document.createElement('div');
    beam.className = 'light-beam';
    beam.style.left = (5 + i * 16) + '%';
    beam.style.width = (30 + Math.random() * 40) + 'px';
    beam.style.height = (50 + Math.random() * 30) + '%';
    beam.style.animationDuration = (8 + Math.random() * 6) + 's';
    beam.style.animationDelay = Math.random() * 3 + 's';
    fxLayer.appendChild(beam);
  }
}

function spawnRipples() {
  function add() {
    if (currentFx !== 'ripple') return;
    const r = document.createElement('div');
    r.className = 'ripple';
    r.style.left = (10 + Math.random() * 80) + '%';
    r.style.top = (50 + Math.random() * 40) + '%';
    r.style.width = '10px'; r.style.height = '10px';
    r.style.animationDuration = (4 + Math.random() * 5) + 's';
    fxLayer.appendChild(r);
    setTimeout(() => r.remove(), 9000);
  }
  for (let i = 0; i < 8; i++) setTimeout(add, i * 600);
  fxTimer = setInterval(add, 2000);
}

function spawnDust() {
  for (let i = 0; i < 30; i++) {
    const d = document.createElement('div');
    d.className = 'dust-particle';
    d.style.left = Math.random() * 100 + '%';
    d.style.top = (20 + Math.random() * 80) + '%';
    d.style.animationDuration = (8 + Math.random() * 12) + 's';
    d.style.animationDelay = Math.random() * 10 + 's';
    fxLayer.appendChild(d);
  }
}

function applyFx(type) {
  clearFx();
  currentFx = type;
  if (type === 'window-rain') { startRainEffect(); return; }
  if (type === 'firefly') spawnFireflies();
  else if (type === 'leaf') spawnLeaves();
  else if (type === 'petal') spawnPetals();
  else if (type === 'mist') spawnMist();
  else if (type === 'beam') spawnBeams();
  else if (type === 'ripple') spawnRipples();
  else if (type === 'dust') spawnDust();
}

// ===== 计时器状态 =====
const FOCUS_TIME = 25 * 60;
const BREAK_TIME = 5 * 60;
let timerMode = 'pomodoro';
let timerState = 'idle';
let pomoPhase = 'focus';
let remaining = FOCUS_TIME;
let stopwatchElapsed = 0;
let interval = null;

// ===== 场景选择 =====
scenes.forEach(s => {
  const card = document.createElement('div');
  card.className = 'scene-card';
  card.innerHTML = `<div class="icon">${s.icon}</div><div class="name">${s.name}</div><div class="desc">${s.desc}</div>`;
  card.addEventListener('click', () => enterScene(s));
  sceneCards.appendChild(card);
});

function enterScene(scene) {
  sceneTitle.textContent = scene.name;
  sceneSelect.classList.add('hidden');
  studyRoom.classList.remove('hidden');
}

backBtn.addEventListener('click', () => {
  resetTimer();
  studyRoom.classList.add('hidden');
  sceneSelect.classList.remove('hidden');
});

// ===== 氛围 =====
let currentAmbience = ambiences[0];

function selectAmbience(a) {
  currentAmbience = a;
  bgLayer.style.backgroundImage = `url(${a.img})`;
  applyFx(a.fx);
  switchAudio(a.audioKey);
  document.querySelectorAll('.ambience-card').forEach(c => c.classList.remove('active'));
  const card = document.querySelector(`.ambience-card[data-id="${a.id}"]`);
  if (card) card.classList.add('active');
}

ambiences.forEach(a => {
  const card = document.createElement('div');
  card.className = 'ambience-card';
  card.dataset.id = a.id;
  card.style.backgroundImage = `url(${a.img})`;
  card.innerHTML = `<div class="label">${a.emoji} ${a.name}</div>`;
  card.addEventListener('click', () => {
    selectAmbience(a);
    ambienceOverlay.classList.add('hidden');
  });
  ambienceGrid.appendChild(card);
});

ambienceFab.addEventListener('click', () => ambienceOverlay.classList.remove('hidden'));
ambienceClose.addEventListener('click', () => ambienceOverlay.classList.add('hidden'));
ambienceOverlay.addEventListener('click', e => {
  if (e.target === ambienceOverlay) ambienceOverlay.classList.add('hidden');
});

selectAmbience(ambiences[0]);

// ===== 模式切换 =====
modePomo.addEventListener('click', () => {
  if (timerMode === 'pomodoro') return;
  resetTimer();
  timerMode = 'pomodoro';
  modePomo.classList.add('active');
  modeSw.classList.remove('active');
});
modeSw.addEventListener('click', () => {
  if (timerMode === 'stopwatch') return;
  resetTimer();
  timerMode = 'stopwatch';
  modeSw.classList.add('active');
  modePomo.classList.remove('active');
});

// ===== 计时核心 =====
function formatTime(s) {
  return String(Math.floor(s / 60)).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0');
}

function updateDisplay() {
  timerDisplay.textContent = timerMode === 'pomodoro' ? formatTime(remaining) : formatTime(stopwatchElapsed);
  timerLabel.textContent = timerMode === 'pomodoro' ? (pomoPhase === 'focus' ? '专注' : '休息') : '已学习';
}

function tick() {
  if (timerMode === 'pomodoro') { remaining--; if (remaining <= 0) switchPomoPhase(); }
  else { stopwatchElapsed++; }
  updateDisplay();
}

function switchPomoPhase() {
  pomoPhase = pomoPhase === 'focus' ? 'break' : 'focus';
  remaining = pomoPhase === 'focus' ? FOCUS_TIME : BREAK_TIME;
  updateDisplay();
}

btnPlay.addEventListener('click', () => {
  if (timerState === 'running') {
    timerState = 'paused';
    clearInterval(interval);
    btnPlay.textContent = '▶';
    btnPlay.style.borderColor = 'rgba(255,255,255,0.5)';
  } else {
    timerState = 'running';
    interval = setInterval(tick, 1000);
    btnPlay.textContent = '⏸';
    btnPlay.style.borderColor = '#fff';
  }
});

function resetTimer() {
  clearInterval(interval);
  timerState = 'idle'; pomoPhase = 'focus';
  remaining = FOCUS_TIME; stopwatchElapsed = 0;
  btnPlay.textContent = '▶';
  btnPlay.style.borderColor = 'rgba(255,255,255,0.5)';
  updateDisplay();
}

timerDisplay.addEventListener('dblclick', resetTimer);
updateDisplay();
