const KEY = 'pomo-minutes';
const DEFAULTS = { focus: 25, short: 5, long: 15 };
const MODES = ['focus', 'short', 'long'];
const inputs = Object.fromEntries(MODES.map(m => [m, document.getElementById('s-' + m)]));
const saveBtn = document.getElementById('save');
const msg = document.getElementById('msg');

function load() {
  try { return { ...DEFAULTS, ...JSON.parse(localStorage.getItem(KEY)) }; } catch { return { ...DEFAULTS }; }
}

// 비어 있지 않고 1~60 사이 정수인지 확인
function isValid(input) {
  const v = input.value.trim();
  return /^\d+$/.test(v) && +v >= 1 && +v <= 60;
}

function update() {
  saveBtn.disabled = !MODES.every(m => isValid(inputs[m]));
}

const saved = load();
MODES.forEach(m => {
  inputs[m].value = saved[m];
  inputs[m].addEventListener('input', () => { msg.textContent = ''; update(); });
});
update();

document.getElementById('form').addEventListener('submit', e => {
  e.preventDefault();
  if (!MODES.every(m => isValid(inputs[m]))) return;
  const next = Object.fromEntries(MODES.map(m => [m, +inputs[m].value]));
  try {
    localStorage.setItem(KEY, JSON.stringify(next));
    msg.textContent = '저장되었습니다.';
  } catch {
    msg.textContent = '저장에 실패했습니다.';
  }
});