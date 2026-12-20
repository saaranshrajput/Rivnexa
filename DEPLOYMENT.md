# Rivnexa deployment notes

## Environment variables

Copy `Backend/.env.example` to `Backend/.env` for local development. Put the MongoDB connection string and a long, unique JWT secret in the local file. Never commit `.env` files.

Copy `frontend/.env.example` to `frontend/.env` for local development. For production, set `VITE_API_URL` to the deployed backend URL ending in `/api`.

The repository includes `netlify.toml` for a frontend build from `frontend/`, with SPA routing fallbacks. Set `VITE_API_URL` in Netlify's site environment variables to the deployed backend URL ending in `/api`.

Set the backend `CLIENT_URL` to the deployed frontend origin. Multiple allowed origins can be separated with commas. Do not include a path after the origin.

## Build and PWA check

From `frontend`, run:

```sh
npm run build
npm run preview
```

Open the preview URL in Chrome DevTools under **Application → Manifest** and **Application → Service Workers**. Phone installation requires the deployed site to use HTTPS; on iPhone, open it in Safari and choose **Add to Home Screen**.

The service worker caches the app shell and static assets. API requests are network-only, so household data is not available offline.

## Backend checks

The backend health endpoint is `/health`. It returns HTTP 200 while MongoDB is connected and HTTP 503 otherwise.

Authentication routes are limited to 10 requests per IP in 15 minutes using the in-memory rate-limit store. If the backend is deployed behind a proxy or with multiple server instances, configure the correct Express proxy trust and a shared rate-limit store for that hosting setup.

## Still needed before public deployment

- Deploy the frontend to Netlify and the backend to a host you control.
- Set the production environment variables in each host's secret settings.
- Confirm MongoDB network access allows only the backend host.
- Test invitation approval, household isolation, and login from separate user accounts against the deployed database.
- Test installation and launch on Android and iPhone over HTTPS.
