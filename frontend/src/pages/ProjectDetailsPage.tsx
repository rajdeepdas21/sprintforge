import { useState, type SubmitEvent } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link, useNavigate, useParams } from "react-router";
import { apiRequest } from "../api/client";
import { useAuth } from "../auth/AuthContext";
import { useCurrentUser } from "../auth/useCurrentUser";

type Project = { id: number; workspaceId: number; name: string; projectKey: string; visibility: "WORKSPACE" | "RESTRICTED" };
type Sprint = {
  id: number;
  projectId: number;
  name: string;
  startDate: string | null;
  endDate: string | null;
  status: string;
  goal: string | null;
  leadId: number | null;
};
type WorkspaceMember = { userId: number; name: string; email: string; role: string };
type ProjectMember = { userId: number; name: string; email: string; role: "ADMIN" | "MEMBER" | "VIEWER" };
type IssuePage = { totalElements: number };
type Invitation = { id: number; email: string; role: string; token: string; expiresAt: string };

export default function ProjectDetailsPage() {
  const { projectId: projectIdParam } = useParams();
  const projectId = Number(projectIdParam);
  const validId = Number.isInteger(projectId) && projectId > 0;
  const { email, logout, token } = useAuth();
  const currentUserQuery = useCurrentUser();
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const [name, setName] = useState<string | null>(null);
  const [key, setKey] = useState<string | null>(null);
  const [visibility, setVisibility] = useState<"WORKSPACE" | "RESTRICTED" | null>(null);
  const [newMemberId, setNewMemberId] = useState("");
  const [newMemberRole, setNewMemberRole] = useState<ProjectMember["role"]>("MEMBER");
  const [inviteEmail, setInviteEmail] = useState("");
  const [inviteRole, setInviteRole] = useState<ProjectMember["role"]>("MEMBER");
  const [createdInvite, setCreatedInvite] = useState<string | null>(null);
  const [sprintName, setSprintName] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [sprintGoal, setSprintGoal] = useState("");
  const [sprintLeadId, setSprintLeadId] = useState("");
  const [dateError, setDateError] = useState("");
  const [editingSprint, setEditingSprint] = useState<Sprint | null>(null);
  const [editName, setEditName] = useState("");
  const [editStart, setEditStart] = useState("");
  const [editEnd, setEditEnd] = useState("");
  const [editGoal, setEditGoal] = useState("");
  const [editLeadId, setEditLeadId] = useState("");
  const [carryForward, setCarryForward] = useState<Record<number, string>>({});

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
  const projectMembersQuery = useQuery({
    queryKey: ["project-members", projectId, email],
    enabled: projectQuery.data !== undefined,
    queryFn: () => {
      if (!token) throw new Error("Your session expired. Please sign in again.");
      return apiRequest<ProjectMember[]>(`/api/projects/${projectId}/members`, { token });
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
  const projectRole = projectMembersQuery.data?.find((member) => member.email.toLowerCase() === email.toLowerCase())?.role;
  const isRoot = currentUserQuery.data?.globalRole === "ROOT";
  const canManage = isRoot || role === "OWNER" || role === "ADMIN" || projectRole === "ADMIN";
  const invitationsQuery = useQuery({
    queryKey: ["project-invitations", projectId, email], enabled: canManage,
    queryFn: () => apiRequest<Invitation[]>(`/api/projects/${projectId}/invitations`, { token: token ?? undefined }),
  });
  const canDeleteProject = isRoot || role === "OWNER" || role === "ADMIN";
  const projectMembers = projectMembersQuery.data ?? [];
  const availableMembers = (membersQuery.data ?? []).filter((member) => !projectMembers.some((projectMember) => projectMember.userId === member.userId));
  const sprintCandidates = (membersQuery.data ?? []).filter((member) => {
    if (member.role === "OWNER" || member.role === "ADMIN") return true;
    const projectMember = projectMembers.find((candidate) => candidate.userId === member.userId);
    if (projectQuery.data?.visibility === "RESTRICTED") return Boolean(projectMember && projectMember.role !== "VIEWER");
    return (projectMember?.role ?? member.role) !== "VIEWER";
  });
  const sprintsKey = ["sprints", projectId, email] as const;

  const updateProject = useMutation({
    mutationFn: () => {
      if (!token) throw new Error("Your session expired. Please sign in again.");
      return apiRequest<Project>(`/api/projects/${projectId}`, {
        method: "PUT", token,
        body: JSON.stringify({
          name: (name ?? projectQuery.data?.name ?? "").trim(),
          projectKey: (key ?? projectQuery.data?.projectKey ?? "").trim().toUpperCase(),
          visibility: visibility ?? projectQuery.data?.visibility ?? "WORKSPACE",
        }),
      });
    },
    onSuccess: () => {
      setName(null);
      setKey(null);
      setVisibility(null);
      void queryClient.invalidateQueries({ queryKey: ["project", projectId, email] });
      void queryClient.invalidateQueries({ queryKey: ["projects", email] });
      void queryClient.invalidateQueries({ queryKey: ["project-members", projectId, email] });
    },
  });
  const addProjectMember = useMutation({
    mutationFn: () => {
      if (!token || !newMemberId) throw new Error("Choose a workspace member first.");
      return apiRequest<ProjectMember>(`/api/projects/${projectId}/members`, { method: "POST", token, body: JSON.stringify({ userId: Number(newMemberId), role: newMemberRole }) });
    },
    onSuccess: () => { setNewMemberId(""); void queryClient.invalidateQueries({ queryKey: ["project-members", projectId, email] }); },
  });
  const updateProjectMemberRole = useMutation({
    mutationFn: ({ userId, role: nextRole }: { userId: number; role: ProjectMember["role"] }) => {
      if (!token) throw new Error("Your session expired. Please sign in again.");
      return apiRequest<ProjectMember>(`/api/projects/${projectId}/members/${userId}/role`, { method: "PATCH", token, body: JSON.stringify({ userId, role: nextRole }) });
    },
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: ["project-members", projectId, email] }),
  });
  const removeProjectMember = useMutation({
    mutationFn: (userId: number) => {
      if (!token) throw new Error("Your session expired. Please sign in again.");
      return apiRequest<void>(`/api/projects/${projectId}/members/${userId}`, { method: "DELETE", token });
    },
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: ["project-members", projectId, email] }),
  });
  const inviteProjectMember = useMutation({
    mutationFn: () => apiRequest<Invitation>(`/api/projects/${projectId}/invitations`, { method: "POST", token: token ?? undefined, body: JSON.stringify({ email: inviteEmail.trim(), role: inviteRole }) }),
    onSuccess: (invitation) => { setInviteEmail(""); setCreatedInvite(invitation.token); void queryClient.invalidateQueries({ queryKey: ["project-invitations", projectId, email] }); },
  });
  const revokeProjectInvitation = useMutation({ mutationFn: (id: number) => apiRequest<void>(`/api/invitations/${id}`, { method: "DELETE", token: token ?? undefined }), onSuccess: () => void queryClient.invalidateQueries({ queryKey: ["project-invitations", projectId, email] }) });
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
        body: JSON.stringify({ projectId, name: sprintName.trim(), startDate: startDate || null, endDate: endDate || null, goal: sprintGoal.trim() || null, leadId: sprintLeadId ? Number(sprintLeadId) : null }),
      });
    },
    onSuccess: () => {
      setSprintName(""); setStartDate(""); setEndDate(""); setSprintGoal(""); setSprintLeadId("");
      void queryClient.invalidateQueries({ queryKey: sprintsKey });
    },
  });
  const updateSprint = useMutation({
    mutationFn: () => {
      if (!token || !editingSprint) throw new Error("Could not update this sprint.");
      return apiRequest<Sprint>(`/api/sprints/${editingSprint.id}`, {
        method: "PUT", token,
        body: JSON.stringify({ name: editName.trim(), startDate: editStart || null, endDate: editEnd || null, goal: editGoal.trim() || null, leadId: editLeadId ? Number(editLeadId) : null }),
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
  const completeSprint = useMutation({
    mutationFn: ({ id, target }: { id: number; target: string }) => {
      if (!token) throw new Error("Your session expired. Please sign in again.");
      return apiRequest<Sprint>(`/api/sprints/${id}/status`, { method: "PATCH", token, body: JSON.stringify({ status: "COMPLETED", carryForwardSprintId: target ? Number(target) : null }) });
    },
    onSuccess: () => { void queryClient.invalidateQueries({ queryKey: sprintsKey }); void queryClient.invalidateQueries({ queryKey: ["issues", projectId, email] }); void queryClient.invalidateQueries({ queryKey: ["backlog-count", projectId, email] }); },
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
                <Link className="small-action-button small-action-link" to={`/projects/${projectId}/report`}>Project report</Link>
                {(projectRole ?? role) && <span className="role-pill">{projectRole ? `PROJECT ${projectRole}` : role}</span>}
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
                  <label className="workspace-name-field">Sprint goal<input maxLength={2000} onChange={(event) => setSprintGoal(event.target.value)} placeholder="What should this sprint achieve?" value={sprintGoal} /></label>
                  <label className="workspace-name-field">Sprint lead<select onChange={(event) => setSprintLeadId(event.target.value)} value={sprintLeadId}><option value="">No lead</option>{sprintCandidates.map((member) => <option key={member.userId} value={member.userId}>{member.name}</option>)}</select></label>
                  <button className="primary-button workspace-create-button" disabled={createSprint.isPending} type="submit">{createSprint.isPending ? "Creating…" : "Create sprint"}</button>
                </form>
              )}
              {!canManage && role === "MEMBER" && <p className="workspace-status">A workspace admin or project admin can create and manage sprints.</p>}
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
                      <span className="sprint-card-copy"><strong>{sprint.name}</strong><small>{sprint.startDate ?? "No start date"} → {sprint.endDate ?? "No end date"}{sprint.leadId ? ` · Lead: ${sprintCandidates.find((member) => member.userId === sprint.leadId)?.name ?? "Workspace member"}` : " · No sprint lead"}</small>{sprint.goal && <small>{sprint.goal}</small>}</span>
                      <span className={`sprint-status status-${sprint.status.toLowerCase()}`}>{sprint.status}</span>
                      <span className="sprint-open-label">Open sprint →</span>
                    </Link>
                    {canManage && <div className="sprint-actions">
                      {sprint.status === "PLANNED" && <button className="small-action-button" disabled={startSprint.isPending} onClick={() => startSprint.mutate(sprint.id)} type="button">Start</button>}
                      {sprint.status === "ACTIVE" && <><label>Move unfinished issues<select aria-label={`Move unfinished issues from ${sprint.name}`} onChange={event => setCarryForward(current => ({ ...current, [sprint.id]: event.target.value }))} value={carryForward[sprint.id] ?? ""}><option value="">Backlog</option>{(sprintsQuery.data ?? []).filter(target => target.id !== sprint.id && target.status !== "COMPLETED").map(target => <option key={target.id} value={target.id}>{target.name}</option>)}</select></label><button className="small-action-button" disabled={completeSprint.isPending} onClick={() => { if(window.confirm("Complete this sprint? Unfinished issues will move to the selected sprint or backlog.")) completeSprint.mutate({ id: sprint.id, target: carryForward[sprint.id] ?? "" }); }} type="button">Complete sprint</button></>}
                      <button className="small-action-button" onClick={() => { setEditingSprint(sprint); setEditName(sprint.name); setEditStart(sprint.startDate ?? ""); setEditEnd(sprint.endDate ?? ""); setEditGoal(sprint.goal ?? ""); setEditLeadId(sprint.leadId ? String(sprint.leadId) : ""); }} type="button">Edit</button>
                      <button className="remove-member-button" onClick={() => removeSprint(sprint)} type="button">Delete</button>
                    </div>}
                  </article>
                ))}
              </div>
              {(updateSprint.isError || deleteSprint.isError || startSprint.isError || completeSprint.isError) && <p className="error-message" role="alert">{updateSprint.error?.message ?? deleteSprint.error?.message ?? startSprint.error?.message ?? completeSprint.error?.message}</p>}
            </section>

            {editingSprint && <div className="modal-backdrop" role="presentation" onClick={() => setEditingSprint(null)}><section className="edit-dialog" role="dialog" aria-modal="true" aria-labelledby="edit-sprint-title" onClick={(event) => event.stopPropagation()}>
              <h2 id="edit-sprint-title">Edit sprint</h2>
              <form className="edit-dialog-form" onSubmit={updateSprintSubmit}>
                <label className="workspace-name-field">Sprint name<input maxLength={120} onChange={(event) => setEditName(event.target.value)} required value={editName} /></label>
                <label className="date-field">Start date<input onChange={(event) => setEditStart(event.target.value)} type="date" value={editStart} /></label>
                <label className="date-field">End date<input onChange={(event) => setEditEnd(event.target.value)} type="date" value={editEnd} /></label>
                <label className="workspace-name-field">Sprint goal<input maxLength={2000} onChange={(event) => setEditGoal(event.target.value)} value={editGoal} /></label>
                <label className="workspace-name-field">Sprint lead<select onChange={(event) => setEditLeadId(event.target.value)} value={editLeadId}><option value="">No lead</option>{sprintCandidates.map((member) => <option key={member.userId} value={member.userId}>{member.name}</option>)}</select></label>
                <div className="dialog-actions"><button className="secondary-action-button" onClick={() => setEditingSprint(null)} type="button">Cancel</button><button className="primary-button workspace-create-button" disabled={updateSprint.isPending} type="submit">Save changes</button></div>
              </form>
            </section></div>}

            {canManage && <details className="project-settings-details"><summary>Project settings</summary>
              <form className="create-workspace-form project-form" onSubmit={(event) => { event.preventDefault(); updateProject.mutate(); }}>
                <label className="workspace-name-field">Project name<input maxLength={120} onChange={(event) => setName(event.target.value)} required value={name ?? projectQuery.data.name} /></label>
                <label className="project-key-field">Project key<input maxLength={10} minLength={2} onChange={(event) => setKey(event.target.value.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 10))} required value={key ?? projectQuery.data.projectKey} /></label>
                <label className="workspace-name-field">Who can access this project<select onChange={(event) => setVisibility(event.target.value as "WORKSPACE" | "RESTRICTED")} value={visibility ?? projectQuery.data.visibility}><option value="WORKSPACE">Everyone in the workspace</option><option value="RESTRICTED">Selected project members and workspace admins</option></select></label>
                <button className="primary-button workspace-create-button" disabled={updateProject.isPending} type="submit">Save project</button>
                {canDeleteProject && <button className="remove-member-button" onClick={removeProject} type="button">Delete project</button>}
              </form>
              {(updateProject.isError || deleteProject.isError) && <p className="error-message" role="alert">{updateProject.error?.message ?? deleteProject.error?.message}</p>}
            </details>}

            <section className="project-section project-access-section">
              <div className="section-heading"><div><h2>Project members</h2><p className="section-subtitle">Set each member’s access to this project. Workspace owners and admins always retain access.</p></div><span className="section-note">{projectMembers.length} assigned</span></div>
              {canManage && <form className="create-workspace-form project-form" onSubmit={(event) => { event.preventDefault(); addProjectMember.mutate(); }}>
                <label className="workspace-name-field">Workspace member<select onChange={(event) => setNewMemberId(event.target.value)} required value={newMemberId}><option value="">Select a member</option>{availableMembers.map((member) => <option key={member.userId} value={member.userId}>{member.name} · {member.email}</option>)}</select></label>
                <label className="workspace-name-field">Project role<select onChange={(event) => setNewMemberRole(event.target.value as ProjectMember["role"])} value={newMemberRole}><option value="ADMIN">Project admin</option><option value="MEMBER">Member</option><option value="VIEWER">Viewer</option></select></label>
                <button className="primary-button workspace-create-button" disabled={addProjectMember.isPending || availableMembers.length === 0} type="submit">{addProjectMember.isPending ? "Adding…" : "Add project member"}</button>
              </form>}
              {canManage && <form className="create-workspace-form project-form" onSubmit={(event) => { event.preventDefault(); inviteProjectMember.mutate(); }}>
                <label className="workspace-name-field">Invite workspace member by email<input type="email" onChange={(event) => setInviteEmail(event.target.value)} required value={inviteEmail} /></label>
                <label className="workspace-name-field">Invitation role<select onChange={(event) => setInviteRole(event.target.value as ProjectMember["role"])} value={inviteRole}><option value="ADMIN">Project admin</option><option value="MEMBER">Member</option><option value="VIEWER">Viewer</option></select></label>
                <button className="primary-button workspace-create-button" disabled={inviteProjectMember.isPending} type="submit">{inviteProjectMember.isPending ? "Creating invitation…" : "Create invitation"}</button>
              </form>}
              {createdInvite && <p className="workspace-status">Invitation created. Share this one-time token with {inviteEmail || "the invited teammate"}: <code>{createdInvite}</code></p>}
              {invitationsQuery.data?.map((invitation) => <article className="member-card" key={invitation.id}><div><strong>Pending invite · {invitation.email}</strong><p>{invitation.role} · expires {new Date(invitation.expiresAt).toLocaleDateString()} · token <code>{invitation.token}</code></p></div><button className="remove-member-button" onClick={() => revokeProjectInvitation.mutate(invitation.id)} type="button">Revoke</button></article>)}
              {projectMembersQuery.isPending && <p className="workspace-status">Loading project members…</p>}
              {projectMembersQuery.isError && <p className="error-message" role="alert">Could not load project members: {projectMembersQuery.error.message}</p>}
              {projectMembers.map((member) => <article className="member-card" key={member.userId}>
                <div className="member-identity"><span className="member-avatar">{member.name.slice(0, 1).toUpperCase()}</span><div><h2>{member.name}</h2><p>{member.email}</p></div></div>
                {canManage ? <div className="member-actions"><label className="member-role-control"><span className="sr-only">Role for {member.name}</span><select aria-label={`Role for ${member.name}`} onChange={(event) => updateProjectMemberRole.mutate({ userId: member.userId, role: event.target.value as ProjectMember["role"] })} value={member.role}><option value="ADMIN">Project admin</option><option value="MEMBER">Member</option><option value="VIEWER">Viewer</option></select></label><button className="remove-member-button" onClick={() => removeProjectMember.mutate(member.userId)} type="button">Remove</button></div> : <span className="role-pill">{member.role}</span>}
              </article>)}
              {(addProjectMember.isError || updateProjectMemberRole.isError || removeProjectMember.isError || inviteProjectMember.isError) && <p className="error-message" role="alert">{addProjectMember.error?.message ?? updateProjectMemberRole.error?.message ?? removeProjectMember.error?.message ?? inviteProjectMember.error?.message}</p>}
            </section>
          </>
        )}
      </section>
    </main>
  );
}
