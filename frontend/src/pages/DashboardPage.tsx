import { useState, type SubmitEvent } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "../api/client";
import { useAuth } from "../auth/AuthContext";
import { Link } from "react-router";
import { useCurrentUser } from "../auth/useCurrentUser";
type Workspace = {
  id: number;
  name: string;
  ownerId: number;
};

export default function DashboardPage() {
  const { email, logout, token } = useAuth();
  const queryClient = useQueryClient();
  const [workspaceName, setWorkspaceName] = useState("");
  const currentUserQuery = useCurrentUser();
  const notificationsQuery = useQuery({
    queryKey: ["dashboard-unread-notifications", email],
    enabled: Boolean(token),
    queryFn: () => apiRequest<{ count: number }>("/api/notifications/unread-count", { token: token ?? undefined }),
  });
  const invitationsQuery = useQuery({
    queryKey: ["dashboard-pending-invitations", email],
    enabled: Boolean(token),
    queryFn: () => apiRequest<unknown[]>("/api/invitations", { token: token ?? undefined }),
  });

  // Load the workspaces visible to this signed-in user.
  const workspacesQuery = useQuery({
    queryKey: ["workspaces", email],
    queryFn: () => {
      if (!token) {
        throw new Error("Your session expired. Please sign in again.");
      }

      return apiRequest<Workspace[]>("/api/workspaces", { token });
    },
  });

  // Create a workspace, then refresh the list so it appears immediately.
  const createWorkspaceMutation = useMutation({
    mutationFn: (name: string) => {
      if (!token) {
        throw new Error("Your session expired. Please sign in again.");
      }

      return apiRequest<Workspace>("/api/workspaces", {
        method: "POST",
        token,
        body: JSON.stringify({ name }),
      });
    },
    onSuccess: () => {
      setWorkspaceName("");
      void queryClient.invalidateQueries({
        queryKey: ["workspaces", email],
      });
    },
  });

  function handleCreateWorkspace(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();

    const cleanedName = workspaceName.trim();
    if (cleanedName) {
      createWorkspaceMutation.mutate(cleanedName);
    }
  }

  return (
    <main className="dashboard-page">
      <header className="dashboard-header">
        <div className="brand">
          <span className="brand-mark">SF</span>
          <span>SprintForge</span>
        </div>

        <button className="signout-button" onClick={logout} type="button">
          Sign out
        </button>
      </header>

      <section className="dashboard-main">
        <section className="dashboard-tools" aria-labelledby="dashboard-tools-title">
          <div className="dashboard-tools-heading">
            <div>
              <p className="eyebrow">YOUR SHORTCUTS</p>
              <h2 id="dashboard-tools-title">Stay on top of your work</h2>
            </div>
          </div>
          <nav className="dashboard-tool-grid" aria-label="Workspace tools">
            <Link className="dashboard-tool-card" to="/search">
              <span className="dashboard-tool-icon" aria-hidden="true"><svg viewBox="0 0 24 24"><circle cx="10.8" cy="10.8" r="6.8"/><path d="m16 16 5 5"/></svg></span>
              <span className="dashboard-tool-copy"><strong>Search issues</strong><small>Find work across your projects</small></span>
              <span className="dashboard-tool-arrow" aria-hidden="true">→</span>
            </Link>
            <Link className="dashboard-tool-card" to="/notifications">
              <span className="dashboard-tool-icon" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 21h4"/></svg></span>
              <span className="dashboard-tool-copy"><strong>Notifications</strong><small>{notificationsQuery.isPending ? "Checking updates…" : notificationsQuery.data?.count ? "Updates that need your attention" : "You’re all caught up"}</small></span>
              {notificationsQuery.data?.count ? <span className="dashboard-tool-count">{notificationsQuery.data.count} new</span> : <span className="dashboard-tool-arrow" aria-hidden="true">→</span>}
            </Link>
            <Link className="dashboard-tool-card" to="/invitations">
              <span className="dashboard-tool-icon" aria-hidden="true"><svg viewBox="0 0 24 24"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="m4 7 8 6 8-6"/></svg></span>
              <span className="dashboard-tool-copy"><strong>Invitations</strong><small>{invitationsQuery.isPending ? "Checking invitations…" : invitationsQuery.data?.length ? "Workspace and project invites" : "No pending invitations"}</small></span>
              {invitationsQuery.data?.length ? <span className="dashboard-tool-count">{invitationsQuery.data.length} pending</span> : <span className="dashboard-tool-arrow" aria-hidden="true">→</span>}
            </Link>
            {currentUserQuery.data?.globalRole === "ROOT" && (
              <Link className="dashboard-tool-card" to="/root">
                <span className="dashboard-tool-icon" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M12 3 20 6v5c0 5-3.4 8.3-8 10-4.6-1.7-8-5-8-10V6l8-3Z"/><path d="m9 12 2 2 4-4"/></svg></span>
                <span className="dashboard-tool-copy"><strong>Root console</strong><small>Platform administration</small></span>
                <span className="dashboard-tool-arrow" aria-hidden="true">→</span>
              </Link>
            )}
          </nav>
        </section>
        <div className="dashboard-intro">
          <p className="eyebrow">WORKSPACE OVERVIEW</p>
          <h1>Your workspaces</h1>
          <p className="dashboard-description">
            Signed in as <strong>{email}</strong>
          </p>
        </div>

        <form
          className="create-workspace-form"
          onSubmit={handleCreateWorkspace}
        >
          <label className="workspace-name-field" htmlFor="workspace-name">
            New workspace
            <input
              id="workspace-name"
              maxLength={120}
              onChange={(event) => setWorkspaceName(event.target.value)}
              placeholder="For example, Product Team"
              required
              value={workspaceName}
            />
          </label>

          <button
            className="primary-button workspace-create-button"
            disabled={createWorkspaceMutation.isPending}
            type="submit"
          >
            {createWorkspaceMutation.isPending
              ? "Creating…"
              : "Create workspace"}
          </button>
        </form>

        {createWorkspaceMutation.isError && (
          <p className="error-message" role="alert">
            {createWorkspaceMutation.error.message}
          </p>
        )}

        {workspacesQuery.isPending && (
          <p className="workspace-status">Loading your workspaces…</p>
        )}

        {workspacesQuery.isError && (
          <p className="error-message" role="alert">
            Could not load workspaces: {workspacesQuery.error.message}
          </p>
        )}

        {workspacesQuery.isSuccess && workspacesQuery.data.length === 0 && (
          <div className="workspace-empty-state">
            <span className="empty-state-mark">W</span>
            <h2>No workspaces yet</h2>
            <p>Create a workspace above to start organizing your projects.</p>
          </div>
        )}

        {workspacesQuery.isSuccess && workspacesQuery.data.length > 0 && (
          <>
            <p className="workspace-count">
              {workspacesQuery.data.length}{" "}
              {workspacesQuery.data.length === 1 ? "workspace" : "workspaces"}
            </p>

            <div className="workspace-grid">
              {workspacesQuery.data.map((workspace) => (
                <Link
                  className="workspace-card workspace-card-link"
                  key={workspace.id}
                  to={`/workspaces/${workspace.id}`}
                >
                  <span className="workspace-card-mark">W</span>
                  <div>
                    <h2>{workspace.name}</h2>
                    <p>Workspace #{workspace.id}</p>
                  </div>
                </Link>
              ))}
            </div>
          </>
        )}
      </section>
    </main>
  );
}
