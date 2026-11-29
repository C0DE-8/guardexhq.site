# guardexhq.site

## Development

- Frontend: `cd frontend && npm install && npm run dev`
- API: `cd backend && npm install && npm run dev`
- Vite proxies `/api` requests to `http://localhost:4000` during development.

## DBMS Gateway

The API uses the local `backend/diamond-sql.js` client adapted from the `test/shop-backend` example and reads only gateway settings from `backend/.env`. Copy `backend/.env.example` to `backend/.env`, then set the full `SITE_ID` and `API_KEY` issued for this app. The DBMS Gateway must already have this project registered with its MySQL details. Direct MySQL connection values do not belong in this app.

`GET /health` and `GET /api/health` call `db.status()`. `GET /api/safety-tips` reads published records from `safety_tips` (`id`, `title`, `summary`, `category`, `is_published`, and `sort_order`). Until gateway credentials and the table are configured, the frontend displays its built-in general tips.

Run `cd backend && npm run migrate` to apply ordered JavaScript migrations from `backend/migrations`. The migration runner records completed migrations in `schema_migrations`; the safety tips migration creates the table and seeds four starter tips without overwriting existing tips.
