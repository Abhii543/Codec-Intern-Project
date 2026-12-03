# Codec internship projects

**M Abhiram** · [GitHub](https://github.com/Abhii543)

| Project | Stack | Local URL |
| --- | --- | --- |
| [Personal Portfolio](portfolio/) | HTML, CSS, JavaScript, Express, MongoDB, SMTP | [localhost:3000](http://localhost:3000) |
| [To-Do List](todo/) | React, Vite, Express, MongoDB, JWT | [localhost:3002](http://localhost:3002) |

## Run both projects with Docker

Install Docker with Compose. Generate a local signing secret and bring up the stack from the repository root. The command uses local Node.js to generate the `.env` file with a random 256-bit secret.

```sh
node -e "require('node:fs').writeFileSync('.env', 'JWT_SECRET=' + require('node:crypto').randomBytes(32).toString('hex') + '\n', { flag: 'wx' })"
docker compose up --build -d
```

Compose seeds the portfolio on startup and persists both databases in a named volume. Contact submissions reach the local [Mailpit inbox](http://localhost:8025). The database, applications, and mail inbox bind to loopback on the host. Stop the containers with `docker compose down`.

## Run with Node.js

Use Node.js 22.12 or newer. Start MongoDB and a local SMTP inbox with `docker compose up -d mongo mailpit`, or use your own services. Run the two apps in separate terminals. Create each app's `.env` file from its `.env.example` and fill in the values before starting the server. Set `SMTP_HOST=127.0.0.1` for Mailpit and generate a separate `JWT_SECRET` for `todo/.env`.

```sh
cd portfolio
npm ci
npm start
```

```sh
cd todo
npm ci
npm run build
npm start
```

The To-Do List also supports Vite hot reload. Run `npm run dev:server` and `npm run dev:client` in separate terminals under `todo/`, then open [localhost:5173](http://localhost:5173). The Vite proxy forwards `/api` to port 3002.

## Personal Portfolio

Express serves the vanilla JavaScript frontend and public REST endpoints. MongoDB supplies the profile, skills, and project cards. The contact endpoint validates submissions, stores them in MongoDB, and sends a server-side SMTP notification. Update the seed content to personalize the profile and projects.

| Method | Endpoint | Purpose |
| --- | --- | --- |
| GET | `/api/profile` | Profile |
| GET | `/api/skills` | Skill groups |
| GET | `/api/projects` | Projects |
| POST | `/api/contact` | Submit a message |
| GET | `/api/health` | Process liveness |
| GET | `/api/ready` | Database readiness |

## To-Do List

Create an account to open a private task list. Tasks can be created, edited, moved among Pending, In Progress, and Completed, or deleted. The list supports status filters, sorting, and page navigation. The server stores a password hash, issues a JWT in an HttpOnly cookie, and scopes tasks to the authenticated account.

| Method | Endpoint | Purpose |
| --- | --- | --- |
| POST | `/api/auth/register`, `/api/auth/login` | Create an account or sign in |
| GET | `/api/auth/session` | Current signed-in user |
| POST | `/api/auth/logout` | Sign out |
| GET | `/api/tasks` | List tasks with `status`, `sort`, `page`, and `limit` |
| POST | `/api/tasks` | Create a task |
| GET, PATCH, DELETE | `/api/tasks/:id` | Read, update, or delete a task |
| GET | `/api/health` | Database readiness |

Use `pending`, `in-progress`, or `completed` for `status`, and `newest`, `oldest`, or `title` for `sort`.

## Production deployment

Build each application's Docker image from its directory. Both images use a non-root runtime and expose an HTTP health check. Configure each host with the environment variables from its `.env.example`, a separate authenticated MongoDB database or least-privilege database user, and HTTPS at a reverse proxy or managed ingress. Supply secrets through your hosting platform's environment or secrets manager.

For the portfolio, configure your SMTP provider's authenticated TLS transport and an authorized sender address. The server fills in missing portfolio content on startup. Use `/api/ready` for the health probe. For the To-Do List, generate a unique high-entropy `JWT_SECRET` and keep the production Secure cookie enabled. Use `/api/health` for the health probe.

## Verification

Run `npm test` in each project and `npm run build` in `todo/`. To include the To-Do List's MongoDB integration tests locally, set `MONGODB_TEST_URI` to a disposable MongoDB instance before running `npm test` in `todo/`. GitHub Actions runs the tests and builds on pushes and pull requests.
