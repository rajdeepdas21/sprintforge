# SprintForge API

The backend API runs at `http://localhost:8080`. Requests from the Vite website use `/api` and are forwarded to the backend.

## Sign in

Registration and login are public. All other routes require the token returned by login:

```http
Authorization: Bearer <accessToken>
```

The token is valid for 24 hours. If a protected request returns `401 Unauthorized`, sign in again to get a fresh token.

### Account

| Method | Route | What it does |
| --- | --- | --- |
| POST | `/api/auth/register` | Create an account |
| POST | `/api/auth/login` | Sign in and receive an access token |

### Workspaces and members

| Method | Route | What it does |
| --- | --- | --- |
| POST | `/api/workspaces` | Create a workspace |
| GET | `/api/workspaces` | List your workspaces |
| GET | `/api/workspaces/{workspaceId}` | Get a workspace |
| PUT | `/api/workspaces/{workspaceId}` | Update a workspace |
| DELETE | `/api/workspaces/{workspaceId}` | Delete a workspace |
| GET | `/api/workspaces/{workspaceId}/members` | List workspace members |
| POST | `/api/workspaces/{workspaceId}/members` | Add a member |
| PATCH | `/api/workspaces/{workspaceId}/members/{userId}/role` | Change a member's role |
| DELETE | `/api/workspaces/{workspaceId}/members/{userId}` | Remove a member |
| PATCH | `/api/workspaces/{workspaceId}/owner` | Transfer workspace ownership |

### Projects

| Method | Route | What it does |
| --- | --- | --- |
| POST | `/api/projects` | Create a project |
| GET | `/api/projects` | List your projects |
| GET | `/api/projects/{projectId}` | Get a project |
| PUT | `/api/projects/{projectId}` | Update a project |
| DELETE | `/api/projects/{projectId}` | Delete a project |

### Sprints

| Method | Route | What it does |
| --- | --- | --- |
| POST | `/api/sprints` | Create a sprint |
| GET | `/api/sprints?projectId={id}` | List a project's sprints |
| GET | `/api/sprints/{sprintId}` | Get a sprint |
| PATCH | `/api/sprints/{sprintId}/status` | Change sprint status |
| PUT | `/api/sprints/{sprintId}` | Update a sprint |
| DELETE | `/api/sprints/{sprintId}` | Delete a sprint |

### Issues

| Method | Route | What it does |
| --- | --- | --- |
| POST | `/api/issues` | Create an issue |
| GET | `/api/issues/{issueId}` | Get an issue |
| GET | `/api/issues?projectId={id}` | List and filter project issues |
| GET | `/api/issues?sprintId={id}` | List issues in a sprint |
| PATCH | `/api/issues/{issueId}` | Edit an issue |
| PATCH | `/api/issues/{issueId}/status` | Change issue status |
| PATCH | `/api/issues/{issueId}/sprint` | Assign an issue to a sprint |
| DELETE | `/api/issues/{issueId}/sprint` | Remove an issue from its sprint |
| PATCH | `/api/issues/{issueId}/assignee` | Assign an issue to a user |
| DELETE | `/api/issues/{issueId}/assignee` | Remove an issue's assignee |
| DELETE | `/api/issues/{issueId}` | Delete an issue |

The project issue list accepts `page` (starts at `0`), `size` (1 to 100), `sortBy` (`id`, `title`, `status`, `priority`, or `sprintId`), `direction` (`ASC` or `DESC`), and optional `status`, `priority`, `sprintId`, and `title` filters. For example:

```text
/api/issues?projectId=1&page=0&size=10&sortBy=id&direction=DESC&sprintId=1
```

For exact request body fields, see the DTO classes in `src/main/java/com/sprintforge/dto` or the Postman collection under `postman/collections`.
# Additional team-workflow APIs

All routes below require a bearer token unless otherwise noted.

## Invitations

- `POST /api/workspaces/{workspaceId}/invitations` — create a workspace invitation.
- `GET /api/workspaces/{workspaceId}/invitations` — list pending workspace invitations (admins).
- `POST /api/projects/{projectId}/invitations` — invite a workspace member to a project.
- `GET /api/projects/{projectId}/invitations` — list pending project invitations (project/workspace admins).
- `GET /api/invitations` — list invitations for the signed-in email.
- `POST /api/invitations/accept` — accept with `{ "token": "…" }`.
- `DELETE /api/invitations/{id}` — revoke a pending invitation (workspace admins).

## Issues, notifications, search, and reports

- `GET /api/issues/{id}/comments`, `POST /api/issues/{id}/comments` — issue discussion. Mention an account with its email address to notify it.
- `GET /api/issues/{id}/activity` — issue change history.
- `GET /api/notifications`, `GET /api/notifications/unread-count`, `PATCH /api/notifications/{id}/read`, `POST /api/notifications/read-all` — in-app notifications.
- `GET /api/search?q=term&page=0&size=20` — search issue titles and descriptions across projects visible to the caller.
- `GET /api/reports/projects/{projectId}` — issue totals by status and priority, plus overdue work.
- Issue create/update accepts optional `dueDate` and `labels` fields. Assigned users receive due-today notifications.
- Completing a sprint moves unfinished issues to the backlog by default. Pass `carryForwardSprintId` to move them to a different incomplete sprint in the same project.

## Root APIs

These require the configured platform `ROOT` role (`SPRINTFORGE_ROOT_EMAIL`): `GET /api/root/overview`, `GET /api/root/users`, and `GET /api/root/audit`. Root API requests are logged.
