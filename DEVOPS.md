# SprintForge DevOps plan

This file records the infrastructure choices and what is already automated. The aim is to keep the setup small while the app is a solo project, then add services only when the app needs them.

## Database choice

Use PostgreSQL for every environment. SprintForge already uses PostgreSQL and has related records for workspaces, projects, sprints, issues, and members. Keeping the same database in development, CI, and production avoids differences that can hide bugs.

| Where | Database | How it is kept separate |
| --- | --- | --- |
| Your computer | PostgreSQL 17 in Docker Compose | Local data volume on your computer |
| CI checks | A new PostgreSQL 17 container for each run | Test-only name and password; removed when the run ends |
| Staging | A managed PostgreSQL database | Separate from production so test data cannot affect real data |
| Production | A managed PostgreSQL database | Private connection, backups, and a tested restore process |

SQLite can be useful for small isolated examples, but it would not match the PostgreSQL database this app actually runs on. MySQL is reasonable when a team already operates it or a hosting provider requires it. MongoDB is a better fit when the main records are flexible documents rather than connected records. SprintForge has no current need to switch to either. Add Redis only if later measurements show a need for caching or background jobs.

Flyway already manages database changes. Keep schema changes in new migration files; do not edit migrations that have already been used by another environment.

## Continuous integration

The GitHub Actions workflow at `.github/workflows/ci.yml` runs for pull requests and pushes to `main`:

1. The backend gets Java 25 and a temporary PostgreSQL database, then runs Maven verification, including the existing backend tests. It also checks that the production Docker image builds.
2. The website installs the exact packages recorded in its lock file, runs lint, and creates a production build.

The workflow uses fake test credentials. It does not read `.env` or production secrets. It does not deploy the app yet.

After the workflow has run successfully on GitHub, turn on branch protection for `main` and require the CI check before merging. A local successful build alone does not make GitHub require this check.

Invitation email delivery uses Resend when `SPRINTFORGE_EMAIL_API_KEY`, `SPRINTFORGE_EMAIL_FROM`, and `SPRINTFORGE_APP_URL` are configured on the API service. The email request runs after the invitation transaction commits; a provider outage does not undo the invitation. Keep the existing in-app invitation path available as a fallback.

## Delivery plan

1. **Continuous integration — in place:** build and check the backend and website for each change.
2. **Container image — in place:** the Java API has a production Dockerfile. CI checks that it builds, and Docker Compose can run the API with PostgreSQL locally. The image is not published to a registry yet. Keep database passwords out of the image.
3. **Staging — after choosing a host:** deploy the website, API, and a separate managed PostgreSQL database. Store database passwords and the JWT signing key in the host's private settings, not in Git.
4. **Production — after staging works:** use a separate database, automatic backups, a tested restore, and deploy only after CI passes. Check the health endpoint after each deploy and keep a way to roll back.
5. **Monitoring — as the app gets users:** track uptime, application errors, database health, and backup success. The app already exposes `/actuator/health` for a basic health check.

## Hosting decision still needed

The repository is hosted on GitHub, so GitHub Actions is the simplest CI choice. For a first hosted demo, Render is one option because it can build Java services from Dockerfiles and host static websites and managed PostgreSQL. Its free web services can sleep when idle, and its free PostgreSQL databases expire after 30 days, so those free options are for trying the demo, not keeping important data online. Choose a hosting plan only after deciding whether this is a temporary portfolio demo or a service that must stay available and keep data.
