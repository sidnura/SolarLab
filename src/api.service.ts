import { normalizeCityName } from "./utils";

const API_KEYS = {
  DADATA_API_KEY: '08583bc118959740bcb6a8457b4c75dd348640e3',
  OPENWEATHER_API_KEY: '8e85752cf40007a571315a91a9278461'
};

export class ApiService {
  /**
   * Отправляет запрос к DaData для нормализации и очистки названия города
   * @param {string} input - введённый пользователем город
   * @returns {Promise<{city: string, countryCode: string}>} - очищенное название и код страны
   */
  async getCleanCityName(input) {
    try {
      debugger;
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

  async getAddressSuggestions(query) {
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
    
    return response.json();
  }
}
