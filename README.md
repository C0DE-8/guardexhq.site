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

The support chat stores visitor sessions, conversations, and messages through the DBMS Gateway. Visitor emails are normalized and unique; entering the same email resumes its open conversation and message history. The session cookie is HTTP-only and rotated when an existing visitor returns. Visitor sessions and admin sessions use separate DB tables and cookies. Visitor email is not verified, so the email acts as the chat resume identifier. Replies are polled into the chat every few seconds. Admin sign-in is at `/admin/auth`, and the protected dashboard is at `/admin/dashboard`; `/admin` and other unknown paths show the 404 page. The public site has no admin link. The backend CORS allowlist includes `http://localhost:5173` and `https://www.guardexhq.site`.

The frontend uses `/api` through the Vite proxy locally and `https://api.guardexhq.site/api` in production. Override the production API base with `VITE_API_URL` when building for another environment. Migration `006_unique_visitor_sessions.js` merges duplicate visitor rows, keeps the most recently active open thread with its messages, and enforces one session per email.

Admin accounts and password hashes are stored in the live database. Migrations `003_admin_accounts.js` and `004_reset_seed_admin.js` provision the temporary `admin@admin.com` account with password `123456` and require a password change on first sign-in. Change it right away from the dashboard’s Account tab. Admins can update their name, email, and password there, and manage/publish safety tips in the Safety tips tab. The `admin:hash` helper remains available for securely generating hashes if an account must be provisioned manually later.
