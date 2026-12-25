# Investerly

| Folder | What it is | Hosting |
|---|---|---|
| `fintech-frontend` | Public website (React, Vite) | Vercel project `investerly-web` |
| `fintech-admin` | Admin panel (React, Vite) | Vercel project `investerly-admin` |
| `fintech-backend` | API (Node 24, Express, MongoDB) | Vercel project `investerly-api` |

## Run locally

Copy each `.env.example` to `.env` and fill it in, then in each folder run
`npm ci` and `npm run dev`. The backend listens on port 5000; Vite forwards
`/api` to it.

## Deploy

**Backend (Vercel):** root directory `fintech-backend`, preset Express. Set the
variables from `fintech-backend/.env.example` (Vercel sets `NODE_ENV` itself).
Redeploy after changing them. Vercel has no fixed IP address, so the database
must accept connections from anywhere: use a long random password. Any other
Node host also works, with `npm ci` and `npm start`; it must allow outgoing
SMTP for the emails.

**Website and admin (Vercel):** root directory `fintech-frontend` or
`fintech-admin`, build `npm run build`, output `dist`. The website also needs
`VITE_TURNSTILE_SITE_KEY`. `VITE_` values are fixed at build time: redeploy
after changing them.

Both `vercel.json` files forward `/api` to `https://investerly-api.vercel.app`.
Change that address there if the backend moves.

## Make someone an admin

They register on the website first. Then, in `fintech-backend`:

    npm run set-role -- someone@example.com admin

## Old website

`/login.php` and `portal.investerly.in` are forwarded to the previous server
(137.59.55.62), which must stay online. See
`fintech-backend/middleware/legacyProxy.js`.
