import serverless from 'serverless-http';
import { createApp } from '../../server/app.ts';

// Netlify Function entry point (classic AWS-Lambda-compatible format,
// which serverless-http is built for). netlify.toml redirects /api/*
// requests to /.netlify/functions/api/:splat, so we strip that wrapper
// back down to "/api/..." before handing the event to Express — none
// of the route definitions in server/app.ts need to know they're
// running inside a function.

const app = createApp();
const expressHandler = serverless(app);

export const handler = async (event: any, context: any) => {
  const rewrittenEvent = {
    ...event,
    path: event.path.replace(/^\/\.netlify\/functions\/api/, '') || '/api',
  };
  if (!rewrittenEvent.path.startsWith('/api')) {
    rewrittenEvent.path = `/api${rewrittenEvent.path}`;
  }
  return expressHandler(rewrittenEvent, context);
};
