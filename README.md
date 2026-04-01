# Лабораторна робота №1.1 — СКПРТ

**Симулятор кінематики прямолінійного руху матеріальної точки**  
УжНУ · Факультет ІТ · ІПЗ · Кононюк Анастасія Юріївна · 2026

---

## Запуск (Opera / Firefox / Edge / Safari)

1. Завантажте папку `lab-01`
2. Відкрийте `index.html` у **Opera** або іншому браузері
3. **Або** в VS Code: встановіть розширення **Live Server**, відкрийте `index.html` → ПКМ → *Open with Live Server*

> D3.js підключається через CDN — для D3-режиму потрібне інтернет-з'єднання.  
> Canvas-режим працює повністю офлайн.

---

## Структура проєкту

```
lab-01/
├── index.html        — HTML5-розмітка (семантичні теги: header, main, aside, section)
├── styles.css        — CSS3: змінні, Flexbox/Grid, адаптивність, анімації
├── kinematics.js     — computeTrajectory(), calcVelocity(), calcPath()
├── validation.js     — validateInputs(), showError(), clearErrors(), readFormData()
├── canvas-render.js  — drawCanvasTrajectory() з анімацією м'яча; clearCanvas()
├── d3-render.js      — drawD3Trajectory() з анімацією stroke-dashoffset; clearD3()
├── main.js           — handleBuild(), handleClear(), setMode(), displayResults()
└── README.md
```

---

## Математична модель

```
alphaRad = α × π / 180
vx = v₀·cos(α);  vy = v₀·sin(α)
ax = a·cos(α);   ay = a·sin(α)

x(t) = x₀ + vx·t + (ax·t²)/2
y(t) = y₀ + vy·t + (ay·t²)/2
v(t) = v₀ + a·t
S    = Σ √(Δx² + Δy²),   Δt = 0.05 с

tmax = v₀/|a|  (при a < 0 і v₀ > 0)  — момент зупинки
     = max(100, 10·v₀)               — інакше
```

---

## Вхідні параметри

| Параметр | Опис | Діапазон |
|----------|------|----------|
| x₀ | Початкова координата X, м | [-1000; 1000] |
| y₀ | Початкова координата Y, м | [-1000; 1000] |
| α | Кут вектора швидкості до осі X, ° | [0; 360] |
| v₀ | Початкова швидкість, м/с | [0; 500] |
| a | Прискорення, м/с² | [-50; 50] |

---

## Git-коміти (порядок виконання)

```bash
git init
git add README.md
git commit -m "init: ініціалізація репозиторію та структура проєкту"

git add kinematics.js validation.js
git commit -m "feat: обчислювальне ядро (kinematics.js) та валідація (validation.js)"

git add index.html styles.css
git commit -m "feat: HTML5-форма введення параметрів та CSS3-стилізація"

git add canvas-render.js main.js
git commit -m "feat: Canvas-рендеринг з анімацією польоту м'яча та науковою сіткою"

git add d3-render.js
git commit -m "feat: D3.js v7 рендеринг з анімацією stroke-dashoffset та позначкою кінцевої точки"

git add .
git commit -m "docs: README, тестування граничних значень, фінальна здача"

git remote add origin https://github.com/<YOUR_USERNAME>/<REPO_NAME>.git
git push -u origin main
```

---

## Тестові сценарії

| Сценарій | x₀ | y₀ | α | v₀ | a | Очікуваний результат |
|----------|----|----|---|----|---|----------------------|
| Рівномірний рух | 0 | 0 | 0° | 10 | 0 | Пряма лінія, x(1)=10 м |
| Рівноприскорений | 0 | 0 | 0° | 0 | 5 | Парабола x(t)=2.5t² |
| Гравітація | 0 | 0 | 45° | 30 | -9.81 | Парабола польоту |
| Гальмування | 0 | 0 | 0° | 20 | -10 | Зупинка при t=2 с, x=20 м |
| Нерухома точка | 0 | 0 | 0° | 0 | 0 | Точка на місці |
