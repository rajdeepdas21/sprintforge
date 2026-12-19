# SprintForge

SprintForge is a small project and sprint tracker. It has a React website and a Java backend. The backend saves workspaces, projects, sprints, and issues in PostgreSQL.

## What you need

- Java 25
- Node.js and npm
- Docker Desktop, to run PostgreSQL

## Start SprintForge on your computer

Open a terminal in the SprintForge folder. The folder should contain `mvnw`, `compose.yaml`, and `frontend`.

### 1. Set up local passwords

Make your private settings file by running this in the SprintForge folder:

```sh
cp .env.example .env
```

Open `.env` in VS Code and change `DB_PASSWORD` to a password you choose. Keep `.env` on your computer; it is ignored by Git and should not be uploaded.

The example JWT key works for local development only. Before hosting the app, create a private key with `openssl rand -base64 32` and put its output in `JWT_SECRET`.

### 2. Start the database

```sh
docker compose up -d postgres
```

The database keeps its data in a Docker volume, so stopping the container does not erase your work. To stop it later, run `docker compose down`.

### 3. Start the backend

In the SprintForge folder, load the settings from `.env` and start the Java server:

```sh
set -a
source .env
set +a
./mvnw spring-boot:run
```

Leave this terminal open. The backend runs at `http://localhost:8080`.

### 4. Start the website

Open a second terminal, go into `frontend`, install the packages, then start the website:

```sh
cd frontend
npm ci
npm run dev
```

Open the Local link printed in the terminal, usually `http://localhost:5173`. Keep this terminal open too. The website sends API requests through the Vite proxy to the backend.

To stop either server, click its terminal and press **Control+C**.

### Optional: run the backend and database in Docker

After creating `.env`, you can start PostgreSQL and the backend together instead of starting the backend with Java:

```sh
docker compose --profile app up --build
```

The backend is still at `http://localhost:8080`. Keep this terminal open while using SprintForge. Stop both containers with **Control+C**, then run `docker compose --profile app down` if you want them fully stopped. Your database data stays saved.

## Make a production build

Build the website from the `frontend` folder:

```sh
npm run build
```

Build the Java app from the SprintForge folder. Load `.env` first as in step 3, then run:

```sh
./mvnw -DskipTests package
```

The website files are written to `frontend/dist`; the Java app is written to `target`.

## Useful links

- Website during development: `http://localhost:5173`
- Backend: `http://localhost:8080`
- Health check: `http://localhost:8080/actuator/health`
- API route list: [API.md](API.md)
- Database and CI/CD plan: [DEVOPS.md](DEVOPS.md)

## Troubleshooting

- **The website says it cannot connect:** make sure the `npm run dev` terminal is still running.
- **A request shows 401:** log in again. Protected API routes need a current login token.
- **The backend cannot connect to PostgreSQL:** make sure Docker Desktop is open and `docker compose up -d postgres` has finished. Check that `.env` has the same database name, user, and password you use to start the backend.
- **The app does not start after changing `.env`:** stop and restart the backend terminal so it loads the new settings.

## Before hosting it online

The steps above run SprintForge on your computer; they do not publish it to the internet. Hosting needs a server, a production PostgreSQL database, a private `JWT_SECRET`, and a frontend API address for that server. Never use the example credentials or commit `.env` to GitHub.

### Optional platform owner access

To grant the platform owner the separate `ROOT` role, set `SPRINTFORGE_ROOT_EMAIL` to the email of an existing SprintForge account in the backend environment and restart the service. The app promotes that existing account at startup; it does not grant root to a newly registered account. Keep this value private and configure only one trusted account. Root API access is recorded in `root_audit_log` and can be reviewed in the Root console.

Workspace and project invitations are created with a one-time token. Recipients sign in (or create an account using the invited email), then accept from **Invitations**. Configure the optional email delivery below to notify recipients automatically; the in-app invitation flow remains available without email settings.

### Optional invitation email delivery

SprintForge can send invitation emails through [Resend](https://resend.com). Verify a sender address in Resend, then add these private environment variables to the backend service (for example, in Render):

- `SPRINTFORGE_EMAIL_API_KEY`: the Resend API key.
- `SPRINTFORGE_EMAIL_FROM`: the verified sender, such as `SprintForge <invites@example.com>`.
- `SPRINTFORGE_APP_URL`: the website address, such as `https://your-site.onrender.com`.

When both the API key and sender are set, new workspace and project invitations trigger an email after the invitation is safely saved. With email settings blank, invitations continue to work through the existing in-app invitation flow. Keep the API key private and never add it to `.env.example` with a real value.
