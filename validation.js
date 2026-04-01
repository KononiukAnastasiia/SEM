/**
 * @module validation
 * @description Двоетапна валідація вхідних даних: тип + допустимий діапазон.
 */

/** Специфікація допустимих діапазонів полів форми (ФВ-02) */
const FIELD_SPECS = [
  { field: 'x0',    min: -1000, max:  1000 },
  { field: 'y0',    min: -1000, max:  1000 },
  { field: 'alpha', min:     0, max:   360 },
  { field: 'v0',    min:     0, max:   500 },
  { field: 'a',     min:   -50, max:    50 },
];

/**
 * Перевіряє об'єкт вхідних даних.
 * @param {Object} data
 * @returns {{ valid: boolean, errors: Object<string, string> }}
 */
function validateInputs(data) {
  const errors = {};

  for (const { field, min, max } of FIELD_SPECS) {
    const raw = data[field];

    if (raw === '' || raw === null || raw === undefined || Number.isNaN(raw)) {
      errors[field] = `Введіть числове значення`;
      continue;
    }

    const num = parseFloat(raw);
    if (Number.isNaN(num)) {
      errors[field] = `Введіть числове значення`;
    } else if (num < min || num > max) {
      errors[field] = `Діапазон: [${min}; ${max}]`;
    }
  }

  return { valid: Object.keys(errors).length === 0, errors };
}

/**
 * Показує повідомлення про помилку під конкретним полем.
 * @param {string} field
 * @param {string} msg
 */
function showError(field, msg) {
  const input = document.getElementById(field);
  const errEl = document.getElementById(`err-${field}`);
  if (input) input.classList.add('invalid');
  if (errEl) errEl.textContent = msg;
}

/**
 * Очищає всі повідомлення про помилки.
 */
function clearErrors() {
  for (const { field } of FIELD_SPECS) {
    const input = document.getElementById(field);
    const errEl = document.getElementById(`err-${field}`);
    if (input) input.classList.remove('invalid');
    if (errEl) errEl.textContent = '';
  }
}

/**
 * Зчитує значення форми у об'єкт.
 * @returns {{ x0:number, y0:number, alpha:number, v0:number, a:number, color:string }}
 */
function readFormData() {
  return {
    x0:    parseFloat(document.getElementById('x0').value),
    y0:    parseFloat(document.getElementById('y0').value),
    alpha: parseFloat(document.getElementById('alpha').value),
    v0:    parseFloat(document.getElementById('v0').value),
    a:     parseFloat(document.getElementById('a').value),
    color: document.getElementById('color').value,
  };
}
