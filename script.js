const $ = id => document.getElementById(id);
const C = 2 * Math.PI * 108;
const LABELS = { focus:'집중 시간', short:'짧은 휴식', long:'긴 휴식' };
const store = {
  get(k, d) { try { const v = localStorage.getItem(k); return v === null ? d : JSON.parse(v); } catch { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} }
};

const minutes = { focus:25, short:5, long:15 };
// 저장된 설정 시간을 읽어 반영 (설정 페이지에서 변경한 값)
function loadMinutes() {
  Object.assign(minutes, store.get('pomo-minutes', {}));
  ['focus','short','long'].forEach(m => { if ($('s-' + m)) $('s-' + m).value = minutes[m]; });
}
loadMinutes();
let mode = 'focus', total, remaining, timer = null, endAt = 0;
let count = store.get('pomo-count-' + new Date().toDateString(), 0);

$('bar').style.strokeDasharray = C;
['focus','short','long'].forEach(m => {
  $('s-' + m).value = minutes[m];
  $('s-' + m).addEventListener('change', e => {
    const v = Math.min(+e.target.max, Math.max(1, parseInt(e.target.value) || minutes[m]));
    e.target.value = minutes[m] = v;
    store.set('pomo-minutes', minutes);
    if (m === mode && !timer) setMode(mode);
  });
});

function render() {
  const m = String(Math.floor(remaining / 60)).padStart(2, '0');
  const s = String(remaining % 60).padStart(2, '0');
  $('time').textContent = `${m}:${s}`;
  $('bar').style.strokeDashoffset = C * (1 - remaining / total);
  $('count').textContent = count;
  document.title = timer ? `${m}:${s} · ${LABELS[mode]}` : '뽀모도로 타이머';
}

function setMode(m) {
  stop();
  mode = m;
  total = remaining = minutes[m] * 60;
  document.body.className = m === 'focus' ? '' : (m === 'short' ? 'break' : 'long');
  document.querySelectorAll('.modes button').forEach(b => b.classList.toggle('active', b.dataset.mode === m));
  $('label').textContent = LABELS[m];
  render();
}

function stop() { clearInterval(timer); timer = null; render(); }

function tick() {
  remaining = Math.max(0, Math.round((endAt - Date.now()) / 1000));
  render();
  if (remaining === 0) finish();
}

function finish() {
  stop();
  beep();
  if (mode === 'focus') {
    count++;
    store.set('pomo-count-' + new Date().toDateString(), count);
    setMode(count % 4 === 0 ? 'long' : 'short');
  } else {
    setMode('focus');
  }
  render();
}

function beep() {
  try {
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    [0, .25, .5].forEach(t => {
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.frequency.value = 880; o.connect(g); g.connect(ctx.destination);
      g.gain.setValueAtTime(.2, ctx.currentTime + t);
      g.gain.exponentialRampToValueAtTime(.001, ctx.currentTime + t + .2);
      o.start(ctx.currentTime + t); o.stop(ctx.currentTime + t + .2);
    });
  } catch {}
}

// 시작: 타이머 시작
$('start').addEventListener('click', () => {
  if (timer || remaining === 0) return;
  endAt = Date.now() + remaining * 1000;
  timer = setInterval(tick, 250);
  render();
});
// 정지: 타이머 일시 정지 (남은 시간 유지)
$('stop').addEventListener('click', stop);
// 초기화: 현재 모드의 시간으로 리셋
$('reset').addEventListener('click', () => setMode(mode));
document.querySelectorAll('.modes button').forEach(b => b.addEventListener('click', () => setMode(b.dataset.mode)));

setMode('focus');

// 다른 탭/뒤로가기로 돌아왔을 때 변경된 시간 즉시 반영
function syncMinutes() { loadMinutes(); if (!timer) setMode(mode); }
window.addEventListener('storage', e => { if (e.key === 'pomo-minutes') syncMinutes(); });
window.addEventListener('pageshow', e => { if (e.persisted) syncMinutes(); });
