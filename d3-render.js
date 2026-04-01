/**
 * @module d3-render
 * @description D3.js v7: SVG-рендеринг траєкторії з анімацією stroke-dashoffset,
 *              масштабовані осі та позначка кінцевої точки.
 */

const D3M = { top: 48, right: 40, bottom: 56, left: 70 };

let _svg       = null;
let _plotG     = null;
let _d3W       = 0;
let _d3H       = 0;
let _lastColor = '#ff6b35';

/* ── Ініціалізація ──────────────────────────────────────── */

/**
 * Ініціалізує SVG-контейнер.
 * @param {string} containerId
 */
function initSVG(containerId) {
  const cont = document.getElementById(containerId);
  d3.select(`#${containerId}`).selectAll('svg').remove();

  _d3W = cont.offsetWidth  || 800;
  _d3H = cont.offsetHeight || 500;

  _svg = d3.select(`#${containerId}`)
    .append('svg')
    .attr('width',  _d3W)
    .attr('height', _d3H);

  // Clip path
  _svg.append('defs').append('clipPath')
    .attr('id', 'd3-clip')
    .append('rect')
    .attr('x', 0).attr('y', 0)
    .attr('width',  _d3W - D3M.left - D3M.right)
    .attr('height', _d3H - D3M.top  - D3M.bottom);

  _plotG = _svg.append('g')
    .attr('transform', `translate(${D3M.left},${D3M.top})`);

  _drawD3Empty();
}

/* ── Публічні ───────────────────────────────────────────── */

/**
 * Будує та анімує траєкторію.
 * @param {Array<{x:number,y:number,t:number}>} points
 * @param {string} color
 * @param {number} animMs — тривалість анімації (мс)
 */
function drawD3Trajectory(points, color, animMs) {
  if (!_svg || !_plotG || !points.length) return;
  _lastColor = color;

  const iW = _d3W - D3M.left - D3M.right;
  const iH = _d3H - D3M.top  - D3M.bottom;

  const xs = points.map(p => p.x);
  const ys = points.map(p => p.y);

  const xDomain = [d3.min(xs), d3.max(xs)];
  const yDomain = [d3.min(ys), d3.max(ys)];

  // Запас
  const xPad = (xDomain[1] - xDomain[0]) * 0.08 || 5;
  const yPad = (yDomain[1] - yDomain[0]) * 0.08 || 5;

  const xScale = d3.scaleLinear()
    .domain([xDomain[0] - xPad, xDomain[1] + xPad])
    .range([0, iW]);

  const yScale = d3.scaleLinear()
    .domain([yDomain[0] - yPad, yDomain[1] + yPad])
    .range([iH, 0]);

  // Перемалювати
  _plotG.selectAll('*').remove();
  _updateAxes(xScale, yScale, iW, iH);

  // Лінія траєкторії
  const lineGen = d3.line()
    .x(p => xScale(p.x))
    .y(p => yScale(p.y))
    .curve(d3.curveCatmullRom.alpha(0.5));

  const path = _plotG.append('path')
    .datum(points)
    .attr('fill',             'none')
    .attr('stroke',           color)
    .attr('stroke-width',     2.5)
    .attr('stroke-linejoin',  'round')
    .attr('stroke-linecap',   'round')
    .attr('clip-path',        'url(#d3-clip)')
    .attr('d',                lineGen);

  const totalLen = path.node().getTotalLength();
  const dur      = animMs > 0 ? animMs : 0;

  path
    .attr('stroke-dasharray',  `${totalLen} ${totalLen}`)
    .attr('stroke-dashoffset', totalLen)
    .transition()
    .duration(dur)
    .ease(d3.easeLinear)
    .attr('stroke-dashoffset', 0);

  // Початкова точка
  const p0 = points[0];
  _plotG.append('circle')
    .attr('cx', xScale(p0.x))
    .attr('cy', yScale(p0.y))
    .attr('r',  6)
    .attr('fill', color);

  // Кінцева точка — з'являється після анімації
  const pN = points[points.length - 1];
  const ex = xScale(pN.x);
  const ey = yScale(pN.y);

  const endG = _plotG.append('g')
    .attr('opacity', 0)
    .attr('clip-path', 'url(#d3-clip)');

  // Вертикальна пунктирна лінія до осі X
  endG.append('line')
    .attr('x1', ex).attr('y1', ey)
    .attr('x2', ex).attr('y2', iH)
    .attr('stroke', 'rgba(255,255,255,0.2)')
    .attr('stroke-width', 1)
    .attr('stroke-dasharray', '4 4');

  // Зовнішнє кільце
  endG.append('circle')
    .attr('cx', ex).attr('cy', ey).attr('r', 14)
    .attr('fill', 'none')
    .attr('stroke', color)
    .attr('stroke-width', 1.5)
    .attr('opacity', 0.5);

  // Внутрішня крапка
  endG.append('circle')
    .attr('cx', ex).attr('cy', ey).attr('r', 6)
    .attr('fill', '#0d0f14')
    .attr('stroke', color)
    .attr('stroke-width', 2);

  // Підпис координат
  endG.append('text')
    .attr('x', ex)
    .attr('y', ey - 22)
    .attr('text-anchor', 'middle')
    .attr('fill', color)
    .attr('font-family', '"JetBrains Mono", monospace')
    .attr('font-size', 11)
    .text(`(${pN.x.toFixed(1)}, ${pN.y.toFixed(1)}) м`);

  endG.transition()
    .delay(dur)
    .duration(350)
    .attr('opacity', 1);

  // М'яч що рухається (тільки якщо є анімація)
  if (dur > 0) {
    const ball = _plotG.append('circle')
      .attr('r', 8)
      .attr('fill', color)
      .attr('clip-path', 'url(#d3-clip)');

    const n = points.length;
    let startTs = null;

    function animBall(ts) {
      if (!startTs) startTs = ts;
      const prog = Math.min((ts - startTs) / dur, 1);
      const idx  = Math.floor(prog * (n - 1));
      const pt   = points[Math.min(idx, n - 1)];
      ball.attr('cx', xScale(pt.x)).attr('cy', yScale(pt.y));
      if (prog < 1) requestAnimationFrame(animBall);
      else ball.remove();
    }
    requestAnimationFrame(animBall);
  }
}

/**
 * Очищає SVG та малює порожні осі.
 */
function clearD3() {
  if (!_plotG) return;
  _plotG.selectAll('*').remove();
  _drawD3Empty();
}

/* ── Приватні ───────────────────────────────────────────── */

function _updateAxes(xScale, yScale, iW, iH) {
  const gridColor = 'rgba(255,255,255,0.05)';
  const axColor   = 'rgba(255,255,255,0.3)';

  // Сітка X
  _plotG.append('g').attr('class','grid').attr('transform',`translate(0,${iH})`)
    .call(d3.axisBottom(xScale).ticks(6).tickSize(-iH).tickFormat(''))
    .call(g => {
      g.select('.domain').remove();
      g.selectAll('.tick line').attr('stroke', gridColor).attr('stroke-dasharray', '5 5');
    });

  // Сітка Y
  _plotG.append('g').attr('class','grid')
    .call(d3.axisLeft(yScale).ticks(6).tickSize(-iW).tickFormat(''))
    .call(g => {
      g.select('.domain').remove();
      g.selectAll('.tick line').attr('stroke', gridColor).attr('stroke-dasharray', '5 5');
    });

  // Вісь X
  _plotG.append('g').attr('transform',`translate(0,${iH})`)
    .call(d3.axisBottom(xScale).ticks(6))
    .call(g => {
      g.select('.domain').attr('stroke', axColor);
      g.selectAll('.tick line').attr('stroke', axColor);
      g.selectAll('.tick text').attr('fill', axColor)
        .attr('font-family', '"JetBrains Mono", monospace').attr('font-size', 11);
    })
    .append('text').attr('class','axis-label')
    .attr('x', iW + 10).attr('y', 6).attr('fill', axColor)
    .attr('font-family','"Syne",sans-serif').attr('font-size',13).attr('font-weight',600)
    .text('X, м');

  // Вісь Y
  _plotG.append('g')
    .call(d3.axisLeft(yScale).ticks(6))
    .call(g => {
      g.select('.domain').attr('stroke', axColor);
      g.selectAll('.tick line').attr('stroke', axColor);
      g.selectAll('.tick text').attr('fill', axColor)
        .attr('font-family', '"JetBrains Mono", monospace').attr('font-size', 11);
    })
    .append('text').attr('class','axis-label')
    .attr('x', 6).attr('y', -16).attr('fill', axColor)
    .attr('font-family','"Syne",sans-serif').attr('font-size',13).attr('font-weight',600)
    .text('Y, м');
}

function _drawD3Empty() {
  if (!_plotG) return;
  const iW = _d3W - D3M.left - D3M.right;
  const iH = _d3H - D3M.top  - D3M.bottom;
  const xSc = d3.scaleLinear().domain([0, 100]).range([0, iW]);
  const ySc = d3.scaleLinear().domain([0, 100]).range([iH, 0]);
  _updateAxes(xSc, ySc, iW, iH);
}
