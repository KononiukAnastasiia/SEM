/**
 * @module canvas-render
 * @description Canvas API: наукові осі, штрих-пунктирна сітка,
 *              траєкторія з анімацією «польоту м'яча» та позначкою кінцевої точки.
 */

const M = { top: 48, right: 30, bottom: 56, left: 64 }; // відступи (px)

let canvas  = null;
let ctx     = null;
let _animId = null; // requestAnimationFrame handle

/* ── Ініціалізація ──────────────────────────────────────── */

/**
 * Ініціалізує Canvas та підлаштовує розмір до контейнера.
 * @param {string} id — id елемента <canvas>
 */
function initCanvas(id) {
  canvas = document.getElementById(id);
  ctx    = canvas.getContext('2d');

  const resizeObs = new ResizeObserver(_resize);
  resizeObs.observe(canvas.parentElement);
  _resize();
}

function _resize() {
  if (!canvas) return;
  const parent = canvas.parentElement;
  canvas.width  = parent.offsetWidth  || 800;
  canvas.height = parent.offsetHeight || 500;
  _drawEmpty();
}

/* ── Публічні функції ───────────────────────────────────── */

/**
 * Рендерить траєкторію з анімацією польоту м'яча.
 * @param {Array<{x:number,y:number}>} points
 * @param {string}  color       — колір траєкторії (hex)
 * @param {number}  animMs      — тривалість анімації (мс); 0 = без анімації
 */
function drawCanvasTrajectory(points, color, animMs) {
  if (!ctx || !points.length) return;

  cancelAnimationFrame(_animId);

  const W = canvas.width;
  const H = canvas.height;
  const { toPixX, toPixY, xMin, xMax, yMin, yMax, xScale, yScale } =
    _buildScales(points, W, H);

  if (animMs === 0) {
    // ─── Без анімації: малюємо одразу ───────────────────
    _renderFrame(points, points.length - 1, color, W, H,
                 toPixX, toPixY, xMin, xMax, yMin, yMax, xScale, yScale);
    _drawBallAt(points[points.length - 1], color, toPixX, toPixY, true);
  } else {
    // ─── З анімацією ────────────────────────────────────
    const total  = points.length;
    const msPerPt = animMs / total;
    let startTime = null;

    function frame(ts) {
      if (!startTime) startTime = ts;
      const elapsed = ts - startTime;
      const idx     = Math.min(Math.floor(elapsed / msPerPt), total - 1);

      _renderFrame(points, idx, color, W, H,
                   toPixX, toPixY, xMin, xMax, yMin, yMax, xScale, yScale);

      // М'яч — рухома точка
      const isLast = idx === total - 1;
      _drawBallAt(points[idx], color, toPixX, toPixY, isLast);

      if (!isLast) {
        _animId = requestAnimationFrame(frame);
      }
    }

    _animId = requestAnimationFrame(frame);
  }
}

/**
 * Очищає Canvas та малює порожні осі.
 */
function clearCanvas() {
  cancelAnimationFrame(_animId);
  if (ctx) {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    _drawEmpty();
  }
}

/* ── Приватні: обчислення масштабу ─────────────────────── */

function _buildScales(points, W, H) {
  const xs = points.map(p => p.x);
  const ys = points.map(p => p.y);

  let xMin = Math.min(...xs);
  let xMax = Math.max(...xs);
  let yMin = Math.min(...ys);
  let yMax = Math.max(...ys);

  // Ненульовий діапазон
  if (Math.abs(xMax - xMin) < 1) { xMin -= 5; xMax += 5; }
  if (Math.abs(yMax - yMin) < 1) { yMin -= 5; yMax += 5; }

  // Відступи 8%
  const px = (xMax - xMin) * 0.08;
  const py = (yMax - yMin) * 0.08;
  xMin -= px; xMax += px;
  yMin -= py; yMax += py;

  const plotW = W - M.left - M.right;
  const plotH = H - M.top  - M.bottom;

  const toPixX = x => M.left + ((x - xMin) / (xMax - xMin)) * plotW;
  const toPixY = y => H - M.bottom - ((y - yMin) / (yMax - yMin)) * plotH;

  const xScale = plotW / (xMax - xMin);
  const yScale = plotH / (yMax - yMin);

  return { toPixX, toPixY, xMin, xMax, yMin, yMax, xScale, yScale };
}

/* ── Приватні: рендер кадру ─────────────────────────────── */

function _renderFrame(points, upToIdx, color, W, H,
                      toPixX, toPixY, xMin, xMax, yMin, yMax) {
  ctx.clearRect(0, 0, W, H);
  _drawGrid(W, H, xMin, xMax, yMin, yMax, toPixX, toPixY);
  _drawAxes(W, H, xMin, xMax, yMin, yMax, toPixX, toPixY);

  // Траєкторія до поточного індексу
  if (upToIdx > 0) {
    ctx.save();
    ctx.strokeStyle = color;
    ctx.lineWidth   = 2.5;
    ctx.lineJoin    = 'round';
    ctx.lineCap     = 'round';
    ctx.setLineDash([]);

    ctx.beginPath();
    ctx.moveTo(toPixX(points[0].x), toPixY(points[0].y));
    for (let i = 1; i <= upToIdx; i++) {
      ctx.lineTo(toPixX(points[i].x), toPixY(points[i].y));
    }
    ctx.stroke();

    // «Слід» — напівпрозора тонша лінія від початку
    if (upToIdx > 5) {
      ctx.globalAlpha = 0.25;
      ctx.lineWidth   = 1;
      ctx.stroke();
      ctx.globalAlpha = 1;
    }

    ctx.restore();
  }

  // Початкова точка
  _drawPoint(toPixX(points[0].x), toPixY(points[0].y), color, 5, false);
}

/* ── Приватні: відображення м'яча ──────────────────────── */

/**
 * Малює «м'яч» у поточній позиції.
 * @param {{x:number,y:number}} pt
 * @param {string}  color
 * @param {Function} toPixX
 * @param {Function} toPixY
 * @param {boolean}  isFinal — якщо true, додає позначку кінцевої точки
 */
function _drawBallAt(pt, color, toPixX, toPixY, isFinal) {
  const px = toPixX(pt.x);
  const py = toPixY(pt.y);
  const R  = 9;

  ctx.save();

  if (isFinal) {
    // ─── Кінцева точка: пульсуюче кільце ──────────────
    // Вертикальна штрих-пунктирна лінія вниз
    const axisY = canvas.height - M.bottom;
    ctx.strokeStyle = 'rgba(255,255,255,0.25)';
    ctx.lineWidth   = 1;
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.moveTo(px, py + R);
    ctx.lineTo(px, axisY);
    ctx.stroke();
    ctx.setLineDash([]);

    // Зовнішнє кільце (позначка падіння)
    ctx.strokeStyle = color;
    ctx.lineWidth   = 2;
    ctx.globalAlpha = 0.6;
    ctx.beginPath();
    ctx.arc(px, py, R + 6, 0, Math.PI * 2);
    ctx.stroke();
    ctx.globalAlpha = 1;

    // Текст «Кінець»
    ctx.fillStyle  = color;
    ctx.font       = 'bold 11px "JetBrains Mono", monospace';
    ctx.textAlign  = 'center';
    ctx.fillText(`(${pt.x.toFixed(1)}, ${pt.y.toFixed(1)}) м`, px, py - R - 10);
  }

  // М'яч: заливка
  const grad = ctx.createRadialGradient(px - 3, py - 3, 1, px, py, R);
  grad.addColorStop(0, '#ffffff');
  grad.addColorStop(0.3, color);
  grad.addColorStop(1, _darken(color, 0.4));
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(px, py, R, 0, Math.PI * 2);
  ctx.fill();

  // Блік
  ctx.fillStyle = 'rgba(255,255,255,0.45)';
  ctx.beginPath();
  ctx.arc(px - 3, py - 3, 3, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

function _darken(hex, amount) {
  const num = parseInt(hex.slice(1), 16);
  const r = Math.max(0, (num >> 16) - Math.round(255 * amount));
  const g = Math.max(0, ((num >> 8) & 0xff) - Math.round(255 * amount));
  const b = Math.max(0, (num & 0xff) - Math.round(255 * amount));
  return `rgb(${r},${g},${b})`;
}

/* ── Приватні: звичайна точка ───────────────────────────── */

function _drawPoint(px, py, color, r, hollow) {
  ctx.save();
  ctx.beginPath();
  ctx.arc(px, py, r, 0, Math.PI * 2);
  if (hollow) {
    ctx.strokeStyle = color;
    ctx.lineWidth   = 2;
    ctx.fillStyle   = '#0d0f14';
    ctx.fill();
    ctx.stroke();
  } else {
    ctx.fillStyle = color;
    ctx.fill();
  }
  ctx.restore();
}

/* ── Приватні: порожні осі ──────────────────────────────── */

function _drawEmpty() {
  if (!ctx) return;
  const W = canvas.width;
  const H = canvas.height;
  ctx.clearRect(0, 0, W, H);

  const dummy = [{ x: 0, y: 0 }, { x: 100, y: 100 }];
  const sc = _buildScales(dummy, W, H);
  _drawGrid(W, H, sc.xMin, sc.xMax, sc.yMin, sc.yMax, sc.toPixX, sc.toPixY);
  _drawAxes(W, H, sc.xMin, sc.xMax, sc.yMin, sc.yMax, sc.toPixX, sc.toPixY);
}

/* ── Приватні: штрих-пунктирна сітка ───────────────────── */

function _drawGrid(W, H, xMin, xMax, yMin, yMax, toPixX, toPixY) {
  const TICKS = 6;
  ctx.save();
  ctx.strokeStyle = 'rgba(255,255,255,0.05)';
  ctx.lineWidth   = 1;
  ctx.setLineDash([5, 5]);
  ctx.font        = '11px "JetBrains Mono", monospace';
  ctx.fillStyle   = 'rgba(255,255,255,0.3)';

  // Вертикальні лінії + підписи X
  ctx.textAlign = 'center';
  for (let i = 0; i <= TICKS; i++) {
    const v  = xMin + ((xMax - xMin) / TICKS) * i;
    const px = toPixX(v);
    ctx.beginPath();
    ctx.moveTo(px, M.top);
    ctx.lineTo(px, H - M.bottom);
    ctx.stroke();
    ctx.fillText(v.toFixed(0), px, H - M.bottom + 16);
  }

  // Горизонтальні лінії + підписи Y
  ctx.textAlign = 'right';
  for (let i = 0; i <= TICKS; i++) {
    const v  = yMin + ((yMax - yMin) / TICKS) * i;
    const py = toPixY(v);
    ctx.beginPath();
    ctx.moveTo(M.left, py);
    ctx.lineTo(W - M.right, py);
    ctx.stroke();
    ctx.fillText(v.toFixed(0), M.left - 8, py + 4);
  }

  ctx.restore();
}

/* ── Приватні: осі зі стрілками та підписами ────────────── */

function _drawAxes(W, H, xMin, xMax, yMin, yMax, toPixX, toPixY) {
  ctx.save();
  ctx.strokeStyle = 'rgba(255,255,255,0.45)';
  ctx.lineWidth   = 1.5;
  ctx.setLineDash([]);

  // Позиція осей (де y=0 або нижній край; де x=0 або лівий край)
  const axX = (yMin <= 0 && yMax >= 0) ? toPixY(0) : H - M.bottom;
  const axY = (xMin <= 0 && xMax >= 0) ? toPixX(0) : M.left;

  // Вісь X
  ctx.beginPath();
  ctx.moveTo(M.left, axX);
  ctx.lineTo(W - M.right + 12, axX);
  ctx.stroke();
  _arrow(W - M.right + 12, axX, 0);

  // Вісь Y
  ctx.beginPath();
  ctx.moveTo(axY, H - M.bottom);
  ctx.lineTo(axY, M.top - 12);
  ctx.stroke();
  _arrow(axY, M.top - 12, -Math.PI / 2);

  // Підписи осей
  ctx.fillStyle = 'rgba(255,255,255,0.55)';
  ctx.font      = 'bold 13px "Syne", sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('X, м', W - M.right + 16, axX + 5);

  ctx.save();
  ctx.translate(axY - 14, M.top - 18);
  ctx.fillText('Y, м', 0, 0);
  ctx.restore();

  ctx.restore();
}

function _arrow(x, y, angle) {
  const S = 7;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.fillStyle = 'rgba(255,255,255,0.45)';
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(-S, -S / 2);
  ctx.lineTo(-S,  S / 2);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}
