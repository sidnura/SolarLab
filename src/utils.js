/**
 * Удаляет приставки типа "г.", "город", "посёлок" из названия города
 * @param {string} city - исходное название города
 * @returns {string} - нормализованное название города
 */
export function normalizeCityName(city) {
  return city.replace(/^(г\.?|город|посёлок|п\.?|д\.?|село|рп)\s*/i, '').trim();
}