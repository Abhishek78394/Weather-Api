import { Router, Request, Response } from 'express';
import analyticsService from '../services/analyticsService';

const router = Router();

router.post('/cities', async (req: Request, res: Response) => {
  try {
    const { cities } = req.body;

    if (!cities || !Array.isArray(cities) || cities.length === 0) {
      return res.status(400).json({
        error: 'Invalid input. Expected an object with a "cities" array containing at least one city name.',
      });
    }

    const analytics = await analyticsService.getCitiesAnalytics(cities);
    res.json(analytics);
  } catch (error: any) {
    console.error('Error in POST /analytics/cities:', error);
    res.status(500).json({
      error: error.message || 'Failed to fetch city analytics',
    });
  }
});

router.get('/city/:name', async (req: Request, res: Response) => {
  try {
    const cityName = req.params.name;

    if (!cityName || cityName.trim() === '') {
      return res.status(400).json({
        error: 'City name is required',
      });
    }

    const analytics = await analyticsService.getCityAnalytics(cityName.trim());
    res.json(analytics);
  } catch (error: any) {
    console.error(`Error in GET /analytics/city/${req.params.name}:`, error);
    
    if (error.message.includes('not found')) {
      return res.status(404).json({
        error: error.message,
      });
    }

    res.status(500).json({
      error: error.message || 'Failed to fetch city analytics',
    });
  }
});

export default router;

