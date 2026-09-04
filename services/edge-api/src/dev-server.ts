import { serve } from '@hono/node-server';
import { app } from './index';

if (!process.env.DEMO_MODE) process.env.DEMO_MODE = 'true';

serve({ fetch: app.fetch, port: 8787 }, () => {
  console.log('[API] Edge API listening on http://localhost:8787');
});
