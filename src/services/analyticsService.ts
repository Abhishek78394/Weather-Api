import weatherService from './weatherService';
import { CityAnalytics, SingleCityAnalytics } from '../types/weather';

const HOT_TEMPERATURE_THRESHOLD = parseFloat(process.env.HOT_TEMPERATURE_THRESHOLD || '35');

class AnalyticsService {
  async getCitiesAnalytics(cities: string[]): Promise<CityAnalytics> {
    if (cities.length === 0) {
      throw new Error('Cities array cannot be empty');
    }

    const weatherData = await Promise.allSettled(
      cities.map((city) => weatherService.getCurrentWeather(city))
    );

    const temperatures: Array<{ city: string; temp: number }> = [];

    weatherData.forEach((result, index) => {
      if (result.status === 'fulfilled') {
        temperatures.push({
          city: cities[index],
          temp: result.value.main.temp,
        });
      }
    });

    if (temperatures.length === 0) {
      throw new Error('Failed to fetch weather data for any city');
    }

    const averageTemperature =
      temperatures.reduce((sum, item) => sum + item.temp, 0) / temperatures.length;

    const highest = temperatures.reduce((max, item) =>
      item.temp > max.temp ? item : max
    );
    const lowest = temperatures.reduce((min, item) =>
      item.temp < min.temp ? item : min
    );

    const hotCities = temperatures
      .filter((item) => item.temp > HOT_TEMPERATURE_THRESHOLD)
      .map((item) => item.city);

    return {
      averageTemperature: Math.round(averageTemperature * 10) / 10,
      highestTemperature: {
        city: highest.city,
        temp: Math.round(highest.temp * 10) / 10,
      },
      lowestTemperature: {
        city: lowest.city,
        temp: Math.round(lowest.temp * 10) / 10,
      },
      hotCities,
    };
  }

  async getCityAnalytics(cityName: string): Promise<SingleCityAnalytics> {
    const currentWeather = await weatherService.getCurrentWeather(cityName);
    
    let forecastData = await weatherService.getCachedForecast(cityName);
    if (!forecastData) {
      forecastData = await weatherService.getForecast(cityName);
    }

    const currentTemp = currentWeather.main.temp;
    const warnings: string[] = [];

    if (currentTemp > HOT_TEMPERATURE_THRESHOLD) {
      warnings.push(`High temperature warning: ${currentTemp.toFixed(1)}°C exceeds ${HOT_TEMPERATURE_THRESHOLD}°C threshold`);
    }

    const today = new Date();
    today.setHours(0, 0, 0, 0);
    
    const forecastByDay = new Map<string, {
      minTemp: number;
      maxTemp: number;
      descriptions: Set<string>;
    }>();

    forecastData.list.forEach((item) => {
      const itemDate = new Date(item.dt * 1000);
      if (itemDate < today) return;

      const dateKey = itemDate.toISOString().split('T')[0];
      
      if (!forecastByDay.has(dateKey)) {
        forecastByDay.set(dateKey, {
          minTemp: item.main.temp_min,
          maxTemp: item.main.temp_max,
          descriptions: new Set([item.weather[0]?.description || 'Clear']),
        });
      } else {
        const dayData = forecastByDay.get(dateKey)!;
        dayData.minTemp = Math.min(dayData.minTemp, item.main.temp_min);
        dayData.maxTemp = Math.max(dayData.maxTemp, item.main.temp_max);
        dayData.descriptions.add(item.weather[0]?.description || 'Clear');
      }
    });

    const forecast = Array.from(forecastByDay.entries())
      .slice(0, 5)
      .map(([date, dayData]) => {
        if (dayData.maxTemp > HOT_TEMPERATURE_THRESHOLD) {
          warnings.push(
            `Forecast warning: ${new Date(date).toLocaleDateString()} - High temperature expected: ${dayData.maxTemp.toFixed(1)}°C`
          );
        }

        return {
          date,
          minTemp: Math.round(dayData.minTemp * 10) / 10,
          maxTemp: Math.round(dayData.maxTemp * 10) / 10,
          description: Array.from(dayData.descriptions)[0] || 'Clear',
        };
      });

    return {
      city: cityName,
      currentTemperature: Math.round(currentTemp * 10) / 10,
      description: currentWeather.weather[0]?.description || 'Clear',
      forecast,
      warnings: [...new Set(warnings)],
    };
  }
}

export default new AnalyticsService();

