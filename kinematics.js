/**
 * @module kinematics
 * @description Обчислювальне ядро: траєкторія прямолінійного руху матеріальної точки.
 * Математична модель: рівноприскорений рух у декартовій системі координат.
 */

const DT = 0.05; // крок інтегрування (с)

/**
 * Обчислює масив точок траєкторії та підсумкові показники.
 * @param {number} x0       — Початкова координата X (м), діапазон [-1000; 1000]
 * @param {number} y0       — Початкова координата Y (м), діапазон [-1000; 1000]
 * @param {number} alphaDeg — Кут вектора швидкості до осі X (°), діапазон [0; 360]
 * @param {number} v0       — Модуль початкової швидкості (м/с), діапазон [0; 500]
 * @param {number} a        — Прискорення вздовж напрямку руху (м/с²), діапазон [-50; 50]
 * @returns {{
 *   points: Array<{x:number, y:number, t:number}>,
 *   S:      number,
 *   ymax:   number,
 *   vEnd:   number,
 *   tmax:   number,
 *   xEnd:   number
 * }}
 */
function computeTrajectory(x0, y0, alphaDeg, v0, a) {
  // Переведення кута у радіани
  const alphaRad = (alphaDeg * Math.PI) / 180;

  // Проєкції початкової швидкості
  const vx = v0 * Math.cos(alphaRad);
  const vy = v0 * Math.sin(alphaRad);

  // Проєкції прискорення вздовж вектора v0
  const ax = a * Math.cos(alphaRad);
  const ay = a * Math.sin(alphaRad);

  // Визначення часу моделювання tmax
  let tmax;
  if (a < 0 && v0 > 0) {
    // Тіло зупиняється: v(t) = v0 + a*t = 0  =>  t = v0/|a|
    tmax = v0 / Math.abs(a);
  } else if (v0 === 0 && a === 0) {
    tmax = 1; // точка нерухома
  } else {
    tmax = Math.max(100, 10 * v0);
  }

  const points = [];
  let S    = 0;
  let ymax = y0;
  let prevX = x0;
  let prevY = y0;

  // Числове інтегрування методом Ейлера
  for (let t = 0; t <= tmax + DT * 0.5; t += DT) {
    const x = x0 + vx * t + (ax * t * t) / 2;
    const y = y0 + vy * t + (ay * t * t) / 2;

    if (points.length > 0) {
      const dx = x - prevX;
      const dy = y - prevY;
      S += Math.sqrt(dx * dx + dy * dy);
    }
    if (y > ymax) ymax = y;

    points.push({ x, y, t: parseFloat(t.toFixed(3)) });
    prevX = x;
    prevY = y;
  }

  const vEnd = calcVelocity(v0, a, tmax);
  const xEnd = points[points.length - 1].x;

  return { points, S, ymax, vEnd, tmax, xEnd };
}

/**
 * Обчислює швидкість у момент часу t: v(t) = v₀ + a·t
 * @param {number} v0
 * @param {number} a
 * @param {number} t
 * @returns {number}
 */
function calcVelocity(v0, a, t) {
  return v0 + a * t;
}

/**
 * Сумарний шлях за масивом точок (для зовнішнього виклику).
 * @param {Array<{x:number, y:number}>} points
 * @returns {number}
 */
function calcPath(points) {
  let S = 0;
  for (let i = 1; i < points.length; i++) {
    const dx = points[i].x - points[i - 1].x;
    const dy = points[i].y - points[i - 1].y;
    S += Math.sqrt(dx * dx + dy * dy);
  }
  return S;
}
