import { Hono } from 'hono';
import { resolveAppConfig } from './config/appConfig';
import { securityHeadersMiddleware } from './middleware/securityHeaders';
import { registerAssetRoutes } from './routes/assetsRoutes';
import { registerRedirectRoutes } from './routes/redirectRoutes';
import { registerShortenRoutes, type StoreFactory } from './routes/shortenRoutes';
import { UpstashStore } from './storage/upstashStore';
import type { Env } from './types';
import { renderErrorPage } from './ui/pages/ErrorPage';

export type { StoreFactory };

function wantsJsonResponse(path: string, acceptHeader?: string): boolean {
  return path.startsWith('/api/') || Boolean(acceptHeader?.includes('application/json'));
}

/**
 * Builds the Hono app with security headers, JSON and HTML error fallbacks,
 * static assets, API handlers, and redirect routes.
 */
export function createApp(storeFactory: StoreFactory = (env) => new UpstashStore(env)) {
  const app = new Hono<{ Bindings: Env }>();

  app.use('*', securityHeadersMiddleware);

  registerAssetRoutes(app);
  registerShortenRoutes(app, storeFactory);
  registerRedirectRoutes(app, storeFactory);

  app.notFound((c) => {
    if (wantsJsonResponse(c.req.path, c.req.header('accept'))) {
      return c.json({ error: 'Endpoint not found.' }, 404);
    }
    const config = resolveAppConfig(c.env, c.req.url);
    c.header('Cache-Control', 'no-store');
    return c.html(
      renderErrorPage({
        config,
        heading: 'PAGE NOT FOUND',
        pillText: '404 · Route Not Found',
        message: 'That path does not exist on this shortener.',
      }),
      404,
    );
  });

  app.onError((_err, c) => {
    if (wantsJsonResponse(c.req.path, c.req.header('accept'))) {
      return c.json({ error: 'Service temporarily unavailable. Please try again.' }, 503);
    }
    const config = resolveAppConfig(c.env, c.req.url);
    c.header('Cache-Control', 'no-store');
    return c.html(
      renderErrorPage({
        config,
        heading: 'TEMPORARY ERROR',
        pillText: '503 · Fallback Recovery',
        message: 'Something went wrong while handling your request. Existing links remain safe, so try again shortly.',
      }),
      503,
    );
  });

  return app;
}
