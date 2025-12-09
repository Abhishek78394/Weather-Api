import axios from 'axios';
import { WeatherResponse, ForecastResponse } from '../types/weather';
import prisma from '../config/database';

const API_KEY = process.env.API_KEY || '1df85e6b5dbd44342b65eea519e027a8';
const BASE_URL = process.env.WEATHER_API_URL || 'https://api.openweathermap.org/data/2.5';

class WeatherService {
  async getCurrentWeather(city: string): Promise<WeatherResponse> {
    try {
      const cached = await prisma.weatherData.findFirst({
        where: {
          city: city,
          createdAt: {
            gte: new Date(Date.now() - 10 * 60 * 1000),
          },
        },
        orderBy: {
          createdAt: 'desc',
        },
      });

      if (cached) {
        return {
          coord: { lon: 0, lat: 0 },
          weather: [{ id: 0, main: 'Clear', description: cached.description || 'Clear', icon: '01d' }],
          base: 'stations',
          main: {
            temp: cached.temperature,
            feels_like: cached.temperature,
            temp_min: cached.temperature,
            temp_max: cached.temperature,
            pressure: cached.pressure || 1013,
            humidity: cached.humidity || 50,
          },
          visibility: 10000,
          wind: {
            speed: cached.windSpeed || 0,
            deg: 0,
          },
          clouds: { all: 0 },
          dt: Math.floor(cached.createdAt.getTime() / 1000),
          sys: { type: 1, id: 0, country: '', sunrise: 0, sunset: 0 },
          timezone: 0,
          id: 0,
          name: city,
          cod: 200,
        };
      }

      const response = await axios.get<WeatherResponse>(
        `${BASE_URL}/weather`,
        {
          params: {
            q: city,
            appid: API_KEY,
            units: 'metric',
          },
        }
      );

      await prisma.weatherData.create({
        data: {
          city: city,
          temperature: response.data.main.temp,
          description: response.data.weather[0]?.description || null,
          humidity: response.data.main.humidity,
          pressure: response.data.main.pressure,
          windSpeed: response.data.wind.speed,
        },
      });

      return response.data;
    } catch (error: any) {
      if (error.response?.status === 404) {
        throw new Error(`City "${city}" not found`);
      }
      throw new Error(`Failed to fetch weather for ${city}: ${error.message}`);
    }
  }

  async getForecast(city: string): Promise<ForecastResponse> {
    try {
      const response = await axios.get<ForecastResponse>(
        `${BASE_URL}/forecast`,
        {
          params: {
            q: city,
            appid: API_KEY,
            units: 'metric',
            cnt: 40,
          },
        }
      );

      const forecasts = response.data.list.map((item) => ({
        city: city,
        date: new Date(item.dt * 1000),
        minTemp: item.main.temp_min,
        maxTemp: item.main.temp_max,
        description: item.weather[0]?.description || null,
      }));

      await prisma.weatherForecast.deleteMany({
        where: { city: city },
      });

      await prisma.weatherForecast.createMany({
        data: forecasts,
      });

      return response.data;
    } catch (error: any) {
      if (error.response?.status === 404) {
        throw new Error(`City "${city}" not found`);
      }
      throw new Error(`Failed to fetch forecast for ${city}: ${error.message}`);
    }
  }

  async getCachedForecast(city: string): Promise<ForecastResponse | null> {
    const threeHoursAgo = new Date(Date.now() - 3 * 60 * 60 * 1000);
    
    const cached = await prisma.weatherForecast.findFirst({
      where: {
        city: city,
        createdAt: {
          gte: threeHoursAgo,
        },
      },
    });

    if (!cached) {
      return null;
    }

    const allCached = await prisma.weatherForecast.findMany({
      where: {
        city: city,
        date: {
          gte: new Date(),
        },
      },
      orderBy: {
        date: 'asc',
      },
    });

    if (allCached.length === 0) {
      return null;
    }

    return {
      list: allCached.map((item) => ({
        dt: Math.floor(item.date.getTime() / 1000),
        main: {
          temp: (item.minTemp + item.maxTemp) / 2,
          feels_like: (item.minTemp + item.maxTemp) / 2,
          temp_min: item.minTemp,
          temp_max: item.maxTemp,
          pressure: 1013,
          humidity: 50,
        },
        weather: [
          {
            id: 0,
            main: 'Clear',
            description: item.description || 'Clear',
            icon: '01d',
          },
        ],
        wind: {
          speed: 0,
          deg: 0,
        },
        dt_txt: item.date.toISOString(),
      })),
      city: {
        id: 0,
        name: city,
        coord: { lat: 0, lon: 0 },
        country: '',
        timezone: 0,
        sunrise: 0,
        sunset: 0,
      },
    };
  }
}

export default new WeatherService();

