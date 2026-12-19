# STS · Support Ticket System (MERN)
<div align="center">
  <img src="./sts.png" alt="STS Support Ticket System" width="100%" />
</div>

# STS · Support Ticket System
MongoDB · Express · React · Node — a full-stack rewrite of the Spring Boot + React project. It keeps the same
features (landing page, sign-up/sign-in, role-based dashboard, ticket CRUD, conversations, notifications, profile)
and adds the improvements listed below.

## Quick start

Requirements: **Node 20+** and **MongoDB** (local, Docker, or Atlas).

```bash
npm run install:all                 # installs server + client
cp server/.env.example server/.env  # then edit MONGO_URI / JWT_SECRET if needed
npm run seed                        # optional: demo admins, a user and sample tickets

npm run dev:server                  # API + WebSocket on http://localhost:5000
npm run dev:client                  # React app on http://localhost:5173 (proxies /api to :5000)
```

Seeded accounts: `admin@sts.local / Admin@12345` (admin) and `demo@sts.local / Demo@12345` (user).
Change these anywhere beyond local development.

### Production / Docker

```bash
echo "JWT_SECRET=$(node -e "console.log(require('crypto').randomBytes(48).toString('hex'))")" > .env
docker compose up --build                          # app + MongoDB on http://localhost:5000
docker compose exec app node server/src/seed.js    # optional demo data
```

Without Docker: `npm run build && NODE_ENV=production npm start` — Express serves the built client and the API
from one port. If you serve over HTTPS, keep `COOKIE_SECURE=true`.

## What changed from the Spring Boot version

| Area | Before | Now |
|---|---|---|
| Passwords | stored in **plain text** | bcrypt (cost 12), strength rules, strength meter |
| Auth | none — user object in `localStorage`, every endpoint public | JWT in an **httpOnly cookie**, `protect` / `requireRole` middleware, other sessions end on password change |
| Roles | client could send `role: "admin"` at sign-up | role is never read from the request; admins manage roles on the **Users** page |
| Data exposure | `/api/users`, `/api/auth/users`, `/api/tickets` open to anyone | users see only their own tickets, admins see all; rate-limited auth, Helmet, zod validation |
| Replies | only a counter was incremented; text lost on refresh | **persisted conversation** with author, role and time |
| Attachments | UI only, never uploaded | real uploads (5 files · 5 MB · allow-listed types), access-controlled downloads, image previews |
| Notifications | derived client-side on page load | stored in MongoDB and pushed live over **Socket.IO** (new ticket, assignment, reply, status/resolved) |
| Profile | edits and password form did nothing | saved to the database; working change-password; notification preferences persisted |
| Tickets | `findAll()` + client-side filtering | server-side filters, search, pagination; sequential IDs `TK-1001…`; activity timeline |
| Categories | different lists on different screens | one list: Technical, Billing, General, Feature Request, Bug Report |
| New | – | forgot/reset password, admin Users page, dashboard charts + resolution stats, working global search, persisted light/dark theme, mobile layout, 404 page |

Behaviour rules: an agent's first reply moves an *open* ticket to *in progress*; a customer replying on a
*resolved* ticket reopens it; customers can resolve/reopen their own tickets, while admins control status and
assignment.

## Layout

```
server/  Express API (src/{models,controllers,routes,middleware,validators,utils}, socket.js, seed.js, test/)
client/  React + Vite + Tailwind v4 (src/{pages,components,context,layout,api,lib})
```

### API summary (all under `/api`)

- Auth: `POST /auth/register · /auth/login · /auth/logout · /auth/forgot-password · /auth/reset-password/:token`, `GET /auth/me`
- Users: `GET /users/admins`, `PATCH /users/me`, `PATCH /users/me/password`; admin only: `GET /users`, `PATCH /users/:id`
- Tickets: `GET /tickets` (`status, priority, category, q, assignee, page, limit`), `GET /tickets/stats`, `POST /tickets` (multipart),
  `GET|PATCH|DELETE /tickets/:id`, `POST /tickets/:id/comments` (multipart), `GET /tickets/:id/attachments/:file`
- Notifications: `GET /notifications`, `PATCH /notifications/read-all`, `PATCH /notifications/:id/read`

### Tests

`npm test` runs 17 end-to-end API tests (auth, access control, uploads, notifications, sockets, …) against
`mongodb://127.0.0.1:27017/sts-test`. **It drops that database**, so never point it at real data.

## Notes

- **Existing data is not migrated.** Old users have plain-text passwords and tickets reference users by an email string,
  so the schema differs. Start fresh, or write a one-off script that hashes passwords and maps requesters to user ids.
- Emails (reset links, "email notifications") are printed to the server console until you set `SMTP_*` in `server/.env`.
- "Sign in with Google" and the 2FA placeholder were removed because they never worked; OAuth/2FA can be added on top of
  the current auth module.
- Uploaded files live in `server/uploads` (a Docker volume in compose). For multi-server deployments, move them to S3 or similar.
