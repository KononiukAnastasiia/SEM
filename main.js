/**
 * @module main
 * @description Точка входу: оркестрування модулів, обробники подій інтерфейсу.
 * Підтримка Opera, Firefox, Edge, Safari 16+.
 */

let currentMode = 'canvas'; // 'canvas' | 'd3'

/* ── Ініціалізація ──────────────────────────────────────── */
document.addEventListener('DOMContentLoaded', function () {
  initCanvas('mainCanvas');
  _bindColorPreview();
});

/* ── Прив'язка попереднього перегляду кольору ─────────── */
function _bindColorPreview() {
  const colorInput = document.getElementById('color');
  const preview    = document.getElementById('color-preview');

  function updatePreview() {
    if (preview) preview.textContent = colorInput.value.toUpperCase();
  }

  colorInput.addEventListener('input', updatePreview);
  updatePreview();
}

/* ── Перемикач режиму ───────────────────────────────────── */

/**
 * Перемикає активний режим (Canvas / D3.js).
 * @param {'canvas'|'d3'} mode
 */
function setMode(mode) {
  currentMode = mode;

  var cWrap   = document.getElementById('canvas-container');
  var d3Wrap  = document.getElementById('d3-container');
  var tabC    = document.getElementById('tab-canvas');
  var tabD    = document.getElementById('tab-d3');

  if (mode === 'canvas') {
    cWrap.style.display  = '';
    d3Wrap.style.display = 'none';
    tabC.classList.add('active');
    tabD.classList.remove('active');
  } else {
    cWrap.style.display  = 'none';
    d3Wrap.style.display = '';
    tabC.classList.remove('active');
    tabD.classList.add('active');
    initSVG('d3-container');
  }

  resetResults();
  setStatus('idle');
}

/* ── Обробник «Побудувати» ──────────────────────────────── */

/**
 * Головна дія: читання форми → валідація → обчислення → відображення.
 */
function handleBuild() {
  clearErrors();

  var data = readFormData();
  var result = validateInputs(data);

  if (!result.valid) {
    var errs = result.errors;
    for (var field in errs) {
      if (Object.prototype.hasOwnProperty.call(errs, field)) {
        showError(field, errs[field]);
      }
    }
    return;
  }

  // Приховати плейсхолдер
  var ph = document.getElementById('canvas-placeholder');
  if (ph) ph.style.display = 'none';

  setStatus('running');
  _disableBuild(true);

  var animMs = parseInt(document.getElementById('anim-speed').value, 10);

  // Обчислення траєкторії
  var traj = computeTrajectory(data.x0, data.y0, data.alpha, data.v0, data.a);

  // Відображення
  if (currentMode === 'canvas') {
    drawCanvasTrajectory(traj.points, data.color, animMs);
  } else {
    drawD3Trajectory(traj.points, data.color, animMs);
  }

  // Показати результати (одразу або після анімації)
  var delay = animMs > 0 ? animMs + 100 : 0;
  setTimeout(function () {
    displayResults(traj);
    setStatus('done');
    _disableBuild(false);
  }, delay);
}

/* ── Обробник «Очистити» ────────────────────────────────── */

function handleClear() {
  if (currentMode === 'canvas') {
    clearCanvas();
  } else {
    clearD3();
  }

  // Показати плейсхолдер знову
  var ph = document.getElementById('canvas-placeholder');
  if (ph && currentMode === 'canvas') ph.style.display = '';

  resetResults();
  setStatus('idle');
}

/* ── Числові результати ─────────────────────────────────── */

/**
 * @param {{ S:number, xEnd:number, ymax:number, vEnd:number, tmax:number }} traj
 */
function displayResults(traj) {
  _setRes('res-S',    traj.S.toFixed(2));
  _setRes('res-x',    traj.xEnd.toFixed(2));
  _setRes('res-ymax', traj.ymax.toFixed(2));
  _setRes('res-v',    traj.vEnd.toFixed(2));
  _setRes('res-t',    traj.tmax.toFixed(3));
}

function resetResults() {
  ['res-S', 'res-x', 'res-ymax', 'res-v', 'res-t'].forEach(function (id) {
    _setRes(id, '—');
  });
}

function _setRes(id, val) {
  var el = document.getElementById(id);
  if (el) el.textContent = val;
}

/* ── Статус ─────────────────────────────────────────────── */

/**
 * Оновлює індикатор статусу у шапці.
 * @param {'idle'|'running'|'done'} state
 */
function setStatus(state) {
  var dot   = document.querySelector('.badge-dot');
  var label = document.getElementById('status-label');
  if (!dot || !label) return;

  dot.className = 'badge-dot';
  if (state === 'running') {
    dot.classList.add('running');
    label.textContent = 'Обчислення…';
  } else if (state === 'done') {
    dot.classList.add('active');
    label.textContent = 'Готово';
  } else {
    label.textContent = 'Очікування';
  }
}

function _disableBuild(disabled) {
  var btn = document.getElementById('btn-build');
  if (btn) btn.disabled = disabled;
}
