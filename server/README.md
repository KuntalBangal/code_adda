# code_ADDA backend

A small Node.js + SQLite API. It stores your **projects**, the community **ratings** and the **comments**.

| Who | Can do |
| --- | --- |
| Anyone | read projects & comments, rate a project (one vote each), post comments, mark comments helpful |
| Your team (password) | add, edit and delete projects, delete comments |

Safety built in: team password is checked in constant time and wrong guesses are rate-limited, every
input is validated, only `http(s)` links are accepted (no `javascript:` links), SQL is parameterised,
secure headers are on, and public actions are rate-limited.

## Run it
```
cd server
npm install
copy .env.example .env        (Mac/Linux: cp .env.example .env)
npm run token                 <- prints a long random password; paste it after ADMIN_TOKEN= in .env
npm run dev
```
You should see `code_ADDA API running on http://localhost:4000`.

## Check it
```
npm test
```

## Your data
Everything is in one file: `server/data/code-adda.db`. Copy that file to back it up.
It is created automatically the first time the server starts.

## API
| Method | Path | Who |
| --- | --- | --- |
| GET | `/api/projects`, `/api/comments` | anyone |
| PUT / DELETE | `/api/projects/:id/rating` | anyone (needs `X-Visitor-Id`) |
| POST | `/api/comments`, `/api/comments/:id/helpful` | anyone |
| POST | `/api/admin/login` | team |
| POST / PUT / DELETE | `/api/projects`, `/api/projects/:id` | team |
| DELETE | `/api/comments/:id` | team |
