const API_KEYS = {
  DADATA_API_KEY: '08583bc118959740bcb6a8457b4c75dd348640e3',
  OPENWEATHER_API_KEY: '8e85752cf40007a571315a91a9278461'
};

const cityInput = document.getElementById('city-input');
const searchBtn = document.getElementById('search-btn');
const geolocationBtn = document.getElementById('geolocation-btn');
const autocompleteResults = document.getElementById('autocomplete-results');
const savedLocationsSelect = document.getElementById('saved-locations');
const clearHistoryBtn = document.getElementById('clear-history-btn');
const weatherContainer = document.getElementById('weather-container');
const mapContainer = document.getElementById('map-container');
const errorMessage = document.getElementById('error-message');

let selectedCityForSearch = null;

document.addEventListener('DOMContentLoaded', () => {
  loadSavedLocations();  
  
  cityInput.addEventListener('input', handleAutocomplete);
  searchBtn.addEventListener('click', handleSearch);
  geolocationBtn.addEventListener('click', handleGeolocation);
  savedLocationsSelect.addEventListener('change', handleSavedLocationSelect);
  clearHistoryBtn.addEventListener('click', handleClearHistory);
});

/**
 * Определяет категорию погоды по описанию 
 * @param {string} description - текстовое описание погоды
 * @returns {string} - категория погоды для выбора фонового изображения
 */
function getWeatherCategory(description) {
  description = description.toLowerCase();

  if (description.includes('ясно')) return 'clear';
  if (description.includes('небольшая облачность')) return 'few_clouds';
  if (
    description.includes('переменная облачность') ||
    description.includes('облачно с прояснениями')
  ) return 'partly_cloudy';
  if (description.includes('пасмурно') || description.includes('облачно')) return 'cloudy';
  if (description.includes('дожд')) return 'rain';
  if (description.includes('гроза')) return 'storm';
  if (description.includes('снег') || description.includes('метель') || description.includes('поземка')) return 'snow';
  if (
    description.includes('туман') ||
    description.includes('дым') ||
    description.includes('пыль') ||
    description.includes('песок')
  ) return 'fog';
  if (description.includes('ураган') || description.includes('шквал') || description.includes('торнадо')) return 'wind';

  return 'default';
}

/**
 * Устанавливает фон страницы в зависимости от категории погоды
 * @param {string} category - категория погоды
 */
function setWeatherBackground(category) {
  const body = document.body;
  const imagePath = `images/backgrounds/${category}.jpg`;
  
  const img = new Image();
  img.src = imagePath;
  
  img.onload = function() {
    body.style.background = `url(${imagePath}) no-repeat center center fixed`;
    body.style.backgroundSize = 'cover';
  };
  
  img.onerror = function() {
    body.style.background = 'linear-gradient(135deg, #f5f7fa 0%, #c3cfe2 100%)';
    body.style.backgroundSize = 'cover';
  };
}

/**
 * Удаляет приставки типа "г.", "город", "посёлок" из названия города
 * @param {string} city - исходное название города
 * @returns {string} - нормализованное название города
 */
function normalizeCityName(city) {
  return city.replace(/^(г\.?|город|посёлок|п\.?|д\.?|село|рп)\s*/i, '').trim();
}

/**
 * Отправляет запрос к DaData для нормализации и очистки названия города
 * @param {string} input - введённый пользователем город
 * @returns {Promise<{city: string, countryCode: string}>} - очищенное название и код страны
 */
async function getCleanCityName(input) {
  try {
    const response = await fetch('https://cleaner.dadata.ru/api/v1/clean/address', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Token ${API_KEYS.DADATA_API_KEY}`
      },
      body: JSON.stringify([input])
    });

    const data = await response.json();

    if (!data || !data[0]) return { city: input, countryCode: '' };

    const addr = data[0];

    const rawCity = addr.data.city 
      || addr.data.settlement 
      || addr.data.city_with_type 
      || addr.data.settlement_with_type 
      || input;

    const city = normalizeCityName(rawCity);

    const countryCode = addr.data.country_iso_code 
      ? addr.data.country_iso_code.toUpperCase() 
      : '';

    return { city, countryCode };
  } catch (error) {
    console.error('Ошибка очистки адреса:', error);
    return { city: input, countryCode: '' };
  }
}

/**
 * Обработчик ввода в поле города — вызывает автодополнение через DaData
 * @param {Event} e - событие ввода
 */
async function handleAutocomplete(e) {
  const query = e.target.value.trim();
  
  if (query.length < 2) {
    autocompleteResults.style.display = 'none';
    return;
  }
  
  try {
    const response = await fetch('https://suggestions.dadata.ru/suggestions/api/4_1/rs/suggest/address', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
        'Authorization': `Token ${API_KEYS.DADATA_API_KEY}`
      },
      body: JSON.stringify({
        query: query,
        count: 5,
        locations: [{ country: 'Россия' }, { country: 'Украина' }, { country: 'Беларусь' }, { country: 'Казахстан' }],
        restrict_value: true
      })
    });
    
    const data = await response.json();
    showAutocompleteResults(data.suggestions);
  } catch (err) {
    console.error('Ошибка автодополнения:', err);
  }
}

/**
 * Отображает список результатов автодополнения
 * @param {Array} suggestions - массив подсказок от DaData
 */
function showAutocompleteResults(suggestions) {
  autocompleteResults.innerHTML = '';

  if (suggestions.length === 0) {
    autocompleteResults.style.display = 'none';
    return;
  }

  suggestions.forEach(suggestion => {
    const item = document.createElement('div');
    item.className = 'autocomplete-item';
    item.textContent = suggestion.value;

    item.addEventListener('click', () => {
      cityInput.value = suggestion.value;

      const city = suggestion.data.city
        || suggestion.data.settlement
        || suggestion.data.city_with_type
        || suggestion.data.settlement_with_type
        || suggestion.value;

      selectedCityForSearch = normalizeCityName(city);

      autocompleteResults.style.display = 'none';
    });

    autocompleteResults.appendChild(item);
  });

  autocompleteResults.style.display = 'block';
}

/**
 * Функция для получения погоды по названию города или координатам
 * @param {Object} params - параметры запроса: { city, lat, lon }
 * @returns {Promise<Object>} - данные погоды от OpenWeatherMap
 */
async function fetchWeather({ city, lat, lon }) {
  let url = 'https://api.openweathermap.org/data/2.5/weather?units=metric&lang=ru&appid=' + API_KEYS.OPENWEATHER_API_KEY;

  if (city) {
    url += `&q=${encodeURIComponent(city)}`;
  } else if (typeof lat === 'number' && typeof lon === 'number') {
    url += `&lat=${lat}&lon=${lon}`;
  } else {
    throw new Error('Неверные параметры для запроса погоды');
  }

  const response = await fetch(url);

  if (!response.ok) {
    const errorData = await response.json().catch(() => null);
    const message = errorData && errorData.message 
      ? `Ошибка: ${errorData.message}` 
      : 'Ошибка получения данных о погоде';
    throw new Error(message);
  }

  return await response.json();
}

/**
 * Обработчик клика по кнопке поиска — получает и отображает погоду
 */
async function handleSearch() {
  autocompleteResults.style.display = 'none';

  const rawInput = selectedCityForSearch || cityInput.value.trim();

  if (!rawInput) {
    showError('Введите название города или координаты');
    return;
  }

  const coordsMatch = rawInput.match(/^(-?\d+(\.\d+)?),\s*(-?\d+(\.\d+)?)$/);

  try {
    let weatherData;

    if (coordsMatch) {
      const lat = parseFloat(coordsMatch[1]);
      const lon = parseFloat(coordsMatch[3]);
      
      weatherData = await fetchWeather({ lat, lon });
    } else {
      const { city, countryCode } = await getCleanCityName(rawInput);
      const query = countryCode ? `${city},${countryCode}` : city;
      
      weatherData = await fetchWeather({ city: query });
    }

    displayWeather(weatherData); 
    saveLocation(weatherData.name, weatherData.coord.lat, weatherData.coord.lon); 
    showMap(weatherData.coord.lat, weatherData.coord.lon); 
    hideError();

    selectedCityForSearch = null;

  } catch (err) {
    showError(err.message);
    console.error(err);
  }
}

/**
 * Обработчик кнопки геолокации — получает погоду по координатам пользователя
 */
function handleGeolocation() {
  if (!navigator.geolocation) {
    showError('Геолокация не поддерживается вашим браузером');
    return;
  }

  navigator.geolocation.getCurrentPosition(
    async (position) => {
      try {
        const { latitude, longitude } = position.coords;
        const weatherData = await fetchWeather({ lat: latitude, lon: longitude });
        displayWeather(weatherData);
        cityInput.value = weatherData.name;
        saveLocation(weatherData.name, latitude, longitude);
        showMap(latitude, longitude);
        hideError();
      } catch (err) {
        showError(err.message || 'Не удалось определить погоду для вашего местоположения');
        console.error(err);
      }
    },
    () => {
      showError('Не удалось получить ваше местоположение');
    }
  );
}

/**
 * Отображает данные о погоде на странице
 * @param {Object} data - данные погоды
 */
function displayWeather(data) {
  document.getElementById('city-name').textContent = data.name;
  document.getElementById('weather-description').textContent = data.weather[0].description;
  document.getElementById('temperature').textContent = Math.round(data.main.temp);
  document.getElementById('humidity').textContent = data.main.humidity;
  document.getElementById('wind-speed').textContent = data.wind.speed;
  
  // Добавляем новую информацию о погоде
  document.getElementById('feels-like').textContent = Math.round(data.main.feels_like);
  document.getElementById('pressure').textContent = data.main.pressure;
  document.getElementById('visibility').textContent = data.visibility ? (data.visibility / 1000).toFixed(1) : 'N/A';
  document.getElementById('clouds').textContent = data.clouds.all;
  
  const sunriseTime = new Date(data.sys.sunrise * 1000);
  const sunsetTime = new Date(data.sys.sunset * 1000);
  
  document.getElementById('sunrise').textContent = 
    `${sunriseTime.getHours().toString().padStart(2, '0')}:${sunriseTime.getMinutes().toString().padStart(2, '0')}`;
  
  document.getElementById('sunset').textContent = 
    `${sunsetTime.getHours().toString().padStart(2, '0')}:${sunsetTime.getMinutes().toString().padStart(2, '0')}`;
  
  const weatherCategory = getWeatherCategory(data.weather[0].description);
  setWeatherBackground(weatherCategory);
  
  weatherContainer.classList.remove('hidden');
}

/**
 * Отображает карту по заданным координатам с помощью виджета Яндекс.Карт
 * @param {number} lat - широта
 * @param {number} lon - долгота
 */
function showMap(lat, lon) {
  const mapIframe = document.getElementById('map-iframe');
  mapIframe.src = `https://yandex.ru/map-widget/v1/?ll=${lon},${lat}&z=12`;
  mapContainer.classList.remove('hidden');
}

/**
 * Сохраняет город и координаты в localStorage (если ещё не сохранён)
 * @param {string} name - название города
 * @param {number} lat - широта
 * @param {number} lon - долгота
 */
function saveLocation(name, lat, lon) {
  const savedLocations = JSON.parse(localStorage.getItem('savedLocations')) || [];
  
  if (!savedLocations.some(loc => loc.name === name)) {
    savedLocations.push({ name, lat, lon });
    localStorage.setItem('savedLocations', JSON.stringify(savedLocations));
    loadSavedLocations();
  }
}

/**
 * Загружает сохранённые города из localStorage и отображает их в селекте
 */
function loadSavedLocations() {
  const savedLocations = JSON.parse(localStorage.getItem('savedLocations')) || [];
  savedLocationsSelect.innerHTML = '<option value="">Сохранённые города</option>';
  
  savedLocations.forEach(location => {
    const option = document.createElement('option');
    option.value = location.name;
    option.textContent = location.name;
    savedLocationsSelect.appendChild(option);
  });
}

/**
 * Обработчик выбора сохранённого города — инициирует поиск погоды
 * @param {Event} e - событие выбора из списка
 */
function handleSavedLocationSelect(e) {
  const city = e.target.value;
  if (!city) return;
  
  cityInput.value = city;
  selectedCityForSearch = city;
  handleSearch();
}

/**
 * Обработчик кнопки очистки истории — удаляет все сохранённые города
 */
function handleClearHistory() {
  if (confirm('Вы уверены, что хотите удалить всю историю сохранённых городов?')) {
    localStorage.removeItem('savedLocations');
    loadSavedLocations();
  }
}

/**
 * Показывает сообщение об ошибке и скрывает данные погоды и карту
 * @param {string} message - текст ошибки
 */
function showError(message) {
  errorMessage.textContent = message;
  errorMessage.classList.remove('hidden');
  weatherContainer.classList.add('hidden');
  mapContainer.classList.add('hidden');
}

/**
 * Скрывает сообщение об ошибке
 */
function hideError() {
  errorMessage.classList.add('hidden');
}
