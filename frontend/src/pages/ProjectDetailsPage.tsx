import { useState, type SubmitEvent } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link, useNavigate, useParams } from "react-router";
import { apiRequest } from "../api/client";
import { useAuth } from "../auth/AuthContext";

type Project = { id: number; workspaceId: number; name: string; projectKey: string };
type Sprint = {
  id: number;
  projectId: number;
  name: string;
  startDate: string | null;
  endDate: string | null;
  status: string;
};
type WorkspaceMember = { userId: number; email: string; role: string };
type IssuePage = { totalElements: number };

export default function ProjectDetailsPage() {
  const { projectId: projectIdParam } = useParams();
  const projectId = Number(projectIdParam);
  const validId = Number.isInteger(projectId) && projectId > 0;
  const { email, logout, token } = useAuth();
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const [name, setName] = useState<string | null>(null);
  const [key, setKey] = useState<string | null>(null);
  const [sprintName, setSprintName] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [dateError, setDateError] = useState("");
  const [editingSprint, setEditingSprint] = useState<Sprint | null>(null);
  const [editName, setEditName] = useState("");
  const [editStart, setEditStart] = useState("");
  const [editEnd, setEditEnd] = useState("");

  const projectQuery = useQuery({
    queryKey: ["project", projectId, email],
    enabled: validId,
    queryFn: () => {
      if (!token) throw new Error("Your session expired. Please sign in again.");
      return apiRequest<Project>(`/api/projects/${projectId}`, { token });
    },
  });
  const workspaceId = projectQuery.data?.workspaceId;
  const membersQuery = useQuery({
    queryKey: ["workspace-members", workspaceId, email],
    enabled: workspaceId !== undefined,
    queryFn: () => {
      if (!token || workspaceId === undefined) throw new Error("Could not load workspace members.");
      return apiRequest<WorkspaceMember[]>(`/api/workspaces/${workspaceId}/members`, { token });
    },
  });
  const sprintsQuery = useQuery({
    queryKey: ["sprints", projectId, email],
    enabled: validId,
    queryFn: () => {
      if (!token) throw new Error("Your session expired. Please sign in again.");
      return apiRequest<Sprint[]>(`/api/sprints?projectId=${projectId}`, { token });
    },
  });
  const backlogQuery = useQuery({
    queryKey: ["backlog-count", projectId, email],
    enabled: validId,
    queryFn: () => {
      if (!token) throw new Error("Your session expired. Please sign in again.");
      return apiRequest<IssuePage>(`/api/issues?projectId=${projectId}&page=0&size=1&backlog=true`, { token });
    },
  });

  const role = membersQuery.data?.find((member) => member.email.toLowerCase() === email.toLowerCase())?.role;
  const canManage = role === "OWNER" || role === "ADMIN";
  const sprintsKey = ["sprints", projectId, email] as const;

  const updateProject = useMutation({
    mutationFn: () => {
      if (!token) throw new Error("Your session expired. Please sign in again.");
      return apiRequest<Project>(`/api/projects/${projectId}`, {
        method: "PUT", token,
        body: JSON.stringify({
          name: (name ?? projectQuery.data?.name ?? "").trim(),
          projectKey: (key ?? projectQuery.data?.projectKey ?? "").trim().toUpperCase(),
        }),
      });
    },
    onSuccess: () => {
      setName(null);
      setKey(null);
      void queryClient.invalidateQueries({ queryKey: ["project", projectId, email] });
      void queryClient.invalidateQueries({ queryKey: ["projects", email] });
    },
  });
  const deleteProject = useMutation({
    mutationFn: () => {
      if (!token) throw new Error("Your session expired. Please sign in again.");
      return apiRequest<void>(`/api/projects/${projectId}`, { method: "DELETE", token });
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["projects", email] });
      navigate(`/workspaces/${workspaceId}`, { replace: true });
    },
  });
  const createSprint = useMutation({
    mutationFn: () => {
      if (!token) throw new Error("Your session expired. Please sign in again.");
      return apiRequest<Sprint>("/api/sprints", {
        method: "POST", token,
        body: JSON.stringify({ projectId, name: sprintName.trim(), startDate: startDate || null, endDate: endDate || null }),
      });
    },
    onSuccess: () => {
      setSprintName(""); setStartDate(""); setEndDate("");
      void queryClient.invalidateQueries({ queryKey: sprintsKey });
    },
  });
  const updateSprint = useMutation({
    mutationFn: () => {
      if (!token || !editingSprint) throw new Error("Could not update this sprint.");
      return apiRequest<Sprint>(`/api/sprints/${editingSprint.id}`, {
        method: "PUT", token,
        body: JSON.stringify({ name: editName.trim(), startDate: editStart || null, endDate: editEnd || null }),
      });
    },
    onSuccess: () => {
      setEditingSprint(null);
      void queryClient.invalidateQueries({ queryKey: sprintsKey });
    },
  });
  const deleteSprint = useMutation({
    mutationFn: (id: number) => {
      if (!token) throw new Error("Your session expired. Please sign in again.");
      return apiRequest<void>(`/api/sprints/${id}`, { method: "DELETE", token });
    },
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: sprintsKey }),
  });
  const startSprint = useMutation({
    mutationFn: (id: number) => {
      if (!token) throw new Error("Your session expired. Please sign in again.");
      return apiRequest<Sprint>(`/api/sprints/${id}/status`, {
        method: "PATCH", token, body: JSON.stringify({ status: "ACTIVE" }),
      });
    },
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: sprintsKey }),
  });

  function createSprintSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    if (startDate && endDate && startDate > endDate) {
      setDateError("The end date must be the same as or after the start date.");
      return;
    }
    setDateError("");
    createSprint.mutate();
  }
  function updateSprintSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    updateSprint.mutate();
  }
  function removeProject() {
    if (window.confirm("Delete this project? Its sprints and issues must be deleted first.")) deleteProject.mutate();
  }
  function removeSprint(sprint: Sprint) {
    if (window.confirm(`Delete "${sprint.name}"? It must not have issues assigned to it.`)) deleteSprint.mutate(sprint.id);
  }

  return (
    <main className="dashboard-page">
      <header className="dashboard-header">
        <Link className="brand" to="/app"><span className="brand-mark">SF</span><span>SprintForge</span></Link>
        <button className="signout-button" onClick={logout} type="button">Sign out</button>
      </header>
      <section className="dashboard-main hierarchy-main">
        {projectQuery.data && <Link className="back-link" to={`/workspaces/${projectQuery.data.workspaceId}`}>← Back to workspace</Link>}
        {!validId && <p className="error-message" role="alert">That project address is not valid.</p>}
        {validId && projectQuery.isPending && <p className="workspace-status">Loading project…</p>}
        {projectQuery.isError && <p className="error-message" role="alert">Could not load project: {projectQuery.error.message}</p>}
        {projectQuery.data && (
          <>
            <div className="projects-heading hierarchy-heading">
              <div><p className="eyebrow">PROJECT · {projectQuery.data.projectKey}</p><h1>{projectQuery.data.name}</h1><p className="dashboard-description">Choose a sprint to work on its issues, or open the backlog.</p></div>
              <div className="heading-actions">
                {role && <span className="role-pill">{role}</span>}
                {workspaceId && <Link className="small-action-button small-action-link" to={`/workspaces/${workspaceId}/members`}>Workspace members</Link>}
              </div>
            </div>

            <div className="planning-links">
              <Link className="planning-link-card" to={`/projects/${projectId}/backlog`}>
                <span className="planning-icon">↳</span>
                <span><strong>Backlog</strong><small>Issues that are not in a sprint yet</small></span>
                <b>{backlogQuery.data?.totalElements ?? "…"}</b>
              </Link>
            </div>

            <section className="project-section">
              <div className="section-heading"><div><h2>Sprints</h2><p className="section-subtitle">Open a sprint to see and manage its issues.</p></div><span className="section-note">{sprintsQuery.data?.length ?? 0} total</span></div>
              {canManage && (
                <form className="create-workspace-form project-form sprint-create-form" onSubmit={createSprintSubmit}>
                  <label className="workspace-name-field" htmlFor="new-sprint-name">New sprint<input id="new-sprint-name" maxLength={120} onChange={(event) => setSprintName(event.target.value)} placeholder="For example, Sprint 2" required value={sprintName} /></label>
                  <label className="date-field">Start date<input onChange={(event) => setStartDate(event.target.value)} type="date" value={startDate} /></label>
                  <label className="date-field">End date<input onChange={(event) => setEndDate(event.target.value)} type="date" value={endDate} /></label>
                  <button className="primary-button workspace-create-button" disabled={createSprint.isPending} type="submit">{createSprint.isPending ? "Creating…" : "Create sprint"}</button>
                </form>
              )}
              {!canManage && role === "MEMBER" && <p className="workspace-status">Only workspace owners and admins can create sprints.</p>}
              {dateError && <p className="error-message" role="alert">{dateError}</p>}
              {sprintsQuery.isPending && <p className="workspace-status">Loading sprints…</p>}
              {sprintsQuery.isError && <p className="error-message" role="alert">Could not load sprints: {sprintsQuery.error.message}</p>}
              {createSprint.isError && <p className="error-message" role="alert">Could not create sprint: {createSprint.error.message}</p>}
              {sprintsQuery.data?.length === 0 && <div className="workspace-empty-state compact-empty"><span className="empty-state-mark">S</span><h2>No sprints yet</h2><p>Create a sprint above, then add issues to it.</p></div>}
              <div className="sprint-list">
                {(sprintsQuery.data ?? []).map((sprint) => (
                  <article className="sprint-card sprint-card-new" key={sprint.id}>
                    <Link className="sprint-open-area" to={`/projects/${projectId}/sprints/${sprint.id}`}>
                      <span className="workspace-card-mark sprint-mark">S</span>
                      <span className="sprint-card-copy"><strong>{sprint.name}</strong><small>{sprint.startDate ?? "No start date"} → {sprint.endDate ?? "No end date"}</small></span>
                      <span className={`sprint-status status-${sprint.status.toLowerCase()}`}>{sprint.status}</span>
                      <span className="sprint-open-label">Open sprint →</span>
                    </Link>
                    {canManage && <div className="sprint-actions">
                      {sprint.status === "PLANNED" && <button className="small-action-button" disabled={startSprint.isPending} onClick={() => startSprint.mutate(sprint.id)} type="button">Start</button>}
                      <button className="small-action-button" onClick={() => { setEditingSprint(sprint); setEditName(sprint.name); setEditStart(sprint.startDate ?? ""); setEditEnd(sprint.endDate ?? ""); }} type="button">Edit</button>
                      <button className="remove-member-button" onClick={() => removeSprint(sprint)} type="button">Delete</button>
                    </div>}
                  </article>
                ))}
              </div>
              {(updateSprint.isError || deleteSprint.isError || startSprint.isError) && <p className="error-message" role="alert">{updateSprint.error?.message ?? deleteSprint.error?.message ?? startSprint.error?.message}</p>}
            </section>

            {editingSprint && <div className="modal-backdrop" role="presentation" onClick={() => setEditingSprint(null)}><section className="edit-dialog" role="dialog" aria-modal="true" aria-labelledby="edit-sprint-title" onClick={(event) => event.stopPropagation()}>
              <h2 id="edit-sprint-title">Edit sprint</h2>
              <form className="edit-dialog-form" onSubmit={updateSprintSubmit}>
                <label className="workspace-name-field">Sprint name<input maxLength={120} onChange={(event) => setEditName(event.target.value)} required value={editName} /></label>
                <label className="date-field">Start date<input onChange={(event) => setEditStart(event.target.value)} type="date" value={editStart} /></label>
                <label className="date-field">End date<input onChange={(event) => setEditEnd(event.target.value)} type="date" value={editEnd} /></label>
                <div className="dialog-actions"><button className="secondary-action-button" onClick={() => setEditingSprint(null)} type="button">Cancel</button><button className="primary-button workspace-create-button" disabled={updateSprint.isPending} type="submit">Save changes</button></div>
              </form>
            </section></div>}

            {canManage && <details className="project-settings-details"><summary>Project settings</summary>
              <form className="create-workspace-form project-form" onSubmit={(event) => { event.preventDefault(); updateProject.mutate(); }}>
                <label className="workspace-name-field">Project name<input maxLength={120} onChange={(event) => setName(event.target.value)} required value={name ?? projectQuery.data.name} /></label>
                <label className="project-key-field">Project key<input maxLength={10} minLength={2} onChange={(event) => setKey(event.target.value.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 10))} required value={key ?? projectQuery.data.projectKey} /></label>
                <button className="primary-button workspace-create-button" disabled={updateProject.isPending} type="submit">Save project</button>
                <button className="remove-member-button" onClick={removeProject} type="button">Delete project</button>
              </form>
              {(updateProject.isError || deleteProject.isError) && <p className="error-message" role="alert">{updateProject.error?.message ?? deleteProject.error?.message}</p>}
            </details>}
          </>
        )}
      </section>
    </main>
  );
}
