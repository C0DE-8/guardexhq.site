# guardexhq.site

## Development

- Frontend: `cd frontend && npm install && npm run dev`
- API: `cd backend && npm install && npm run dev`
- Vite proxies `/api` requests to `http://localhost:4000` during development.

## DBMS Gateway

The API uses the local `backend/diamond-sql.js` client adapted from the `test/shop-backend` example and reads only gateway settings from `backend/.env`. Copy `backend/.env.example` to `backend/.env`, then set the full `SITE_ID` and `API_KEY` issued for this app. The DBMS Gateway must already have this project registered with its MySQL details. Direct MySQL connection values do not belong in this app.

`GET /health` and `GET /api/health` call `db.status()`. `GET /api/safety-tips` reads published records from `safety_tips` (`id`, `title`, `summary`, `category`, `is_published`, and `sort_order`). Until gateway credentials and the table are configured, the frontend displays its built-in general tips.

Run `cd backend && npm run migrate` to apply ordered JavaScript migrations from `backend/migrations`. The migration runner records completed migrations in `schema_migrations`; the safety tips migration creates the table and seeds four starter tips without overwriting existing tips.

## Support inbox and admin access

The support chat stores visitor sessions, conversations, and messages through the DBMS Gateway. Visitors resume their previous chat in the same browser with an HTTP-only session cookie; entering an email address alone never grants access to an existing conversation. Replies are polled into the chat every few seconds. `/admin` is the staff inbox; admin credentials are configured only on the backend.

To enable admin login, set `ADMIN_EMAIL` in `backend/.env`, run `cd backend && npm run admin:hash`, and paste the generated `scrypt$...` value into `ADMIN_PASSWORD_HASH`. The password prompt is hidden. Set `ADMIN_NAME` if desired, then restart the backend. Keep `backend/.env` private. The admin configuration is deliberately not populated with a default account.
