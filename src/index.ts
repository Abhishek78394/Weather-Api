import dotenv from 'dotenv';
dotenv.config();

import express from 'express';
import cors from 'cors';
import analyticsRoutes from './routes/analytics';

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.get('/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

app.use('/analytics', analyticsRoutes);

// Error handling middleware
app.use((err: any, req: express.Request, res: express.Response, next: express.NextFunction) => {
  console.error('Unhandled error:', err);
  res.status(500).json({
    error: 'Internal server error',
    message: process.env.NODE_ENV === 'development' ? err.message : undefined,
  });
});

app.use((req, res) => {
  res.status(404).json({
    error: 'Route not found',
    path: req.path,
  });
});

app.listen(PORT, () => {
  console.log(`Weather Analytics API server running on port ${PORT}`);
  console.log(`Health check: http://localhost:${PORT}/health`);
  console.log(`Analytics endpoints:`);
  console.log(`   POST http://localhost:${PORT}/analytics/cities`);
  console.log(`   GET  http://localhost:${PORT}/analytics/city/:name`);
});

export default app;

