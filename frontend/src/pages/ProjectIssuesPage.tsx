import { useMemo, useState, type SubmitEvent } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link, useParams } from "react-router";
import { apiRequest } from "../api/client";
import { useAuth } from "../auth/AuthContext";
import { useCurrentUser } from "../auth/useCurrentUser";
import IssueBoard, { type BoardIssue } from "../components/IssueBoard";
import IssueConversation from "../components/IssueConversation";

type Props = { mode: "sprint" | "backlog" };
type Project = { id: number; workspaceId: number; name: string; projectKey: string; visibility: "WORKSPACE" | "RESTRICTED" };
type Sprint = { id: number; projectId: number; name: string; startDate: string | null; endDate: string | null; status: string; goal: string | null; leadId: number | null };
type Member = { userId: number; name: string; email: string; role: string };
type ProjectMember = { userId: number; name: string; email: string; role: "ADMIN" | "MEMBER" | "VIEWER" };
type Issue = { id: number; projectId: number; title: string; description: string | null; status: string; priority: string; sprintId: number | null; assigneeId: number | null; dueDate: string | null; labels: string[] };
type IssuePage = { content: Issue[]; totalPages: number };

const STATUSES = ["TODO", "IN_PROGRESS", "IN_REVIEW", "DONE"];
const PRIORITIES = ["LOW", "MEDIUM", "HIGH", "URGENT"];
const EMPTY_ISSUES: Issue[] = [];

export default function ProjectIssuesPage({ mode }: Props) {
  const { projectId: projectIdParam, sprintId: sprintIdParam } = useParams();
  const projectId = Number(projectIdParam);
  const sprintId = Number(sprintIdParam);
  const validProjectId = Number.isInteger(projectId) && projectId > 0;
  const validSprintId = mode === "backlog" || (Number.isInteger(sprintId) && sprintId > 0);
  const { email, logout, token } = useAuth();
  const currentUserQuery = useCurrentUser();
  const queryClient = useQueryClient();
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [priority, setPriority] = useState("MEDIUM");
  const [dueDate, setDueDate] = useState("");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [priorityFilter, setPriorityFilter] = useState("");
  const [view, setView] = useState<"list" | "board">("list");
  const [editingIssue, setEditingIssue] = useState<Issue | null>(null);
  const [editTitle, setEditTitle] = useState("");
  const [editDescription, setEditDescription] = useState("");
  const [editPriority, setEditPriority] = useState("MEDIUM");
  const [editDueDate, setEditDueDate] = useState("");
  const [editLabels, setEditLabels] = useState("");

  const projectQuery = useQuery({
    queryKey: ["project", projectId, email],
    enabled: validProjectId,
    queryFn: () => {
      if (!token) throw new Error("Your session expired. Please sign in again.");
      return apiRequest<Project>(`/api/projects/${projectId}`, { token });
    },
  });
  const sprintQuery = useQuery({
    queryKey: ["sprint", sprintId, email],
    enabled: mode === "sprint" && validSprintId,
    queryFn: () => {
      if (!token) throw new Error("Your session expired. Please sign in again.");
      return apiRequest<Sprint>(`/api/sprints/${sprintId}`, { token });
    },
  });
  const sprintsQuery = useQuery({
    queryKey: ["sprints", projectId, email],
    enabled: validProjectId,
    queryFn: () => {
      if (!token) throw new Error("Your session expired. Please sign in again.");
      return apiRequest<Sprint[]>(`/api/sprints?projectId=${projectId}`, { token });
    },
  });
  const membersQuery = useQuery({
    queryKey: ["workspace-members", projectQuery.data?.workspaceId, email],
    enabled: projectQuery.data !== undefined,
    queryFn: () => {
      if (!token || !projectQuery.data) throw new Error("Could not load workspace members.");
      return apiRequest<Member[]>(`/api/workspaces/${projectQuery.data.workspaceId}/members`, { token });
    },
  });
  const projectMembersQuery = useQuery({
    queryKey: ["project-members", projectId, email],
    enabled: validProjectId,
    queryFn: () => {
      if (!token) throw new Error("Your session expired. Please sign in again.");
      return apiRequest<ProjectMember[]>(`/api/projects/${projectId}/members`, { token });
    },
  });

  const issuesQuery = useQuery({
    queryKey: ["issues", projectId, email, mode, mode === "sprint" ? sprintId : "backlog"],
    enabled: validProjectId && validSprintId && (mode === "backlog" || sprintQuery.data?.projectId === projectId),
    queryFn: async () => {
      if (!token) throw new Error("Your session expired. Please sign in again.");
      const fetchPage = (page: number) => {
        const params = new URLSearchParams({ projectId: String(projectId), page: String(page), size: "100", sortBy: "id", direction: "DESC" });
        if (mode === "backlog") params.set("backlog", "true");
        else params.set("sprintId", String(sprintId));
        return apiRequest<IssuePage>(`/api/issues?${params}`, { token });
      };
      const first = await fetchPage(0);
      const issues = [...first.content];
      for (let page = 1; page < first.totalPages; page += 1) issues.push(...(await fetchPage(page)).content);
      return issues;
    },
  });

  const members = membersQuery.data ?? [];
  const projectMembers = projectMembersQuery.data ?? [];
  const assignableMembers = members.filter((member) => {
    if (member.role === "OWNER" || member.role === "ADMIN") return true;
    const projectRole = projectMembers.find((projectMember) => projectMember.userId === member.userId)?.role;
    if (projectQuery.data?.visibility === "RESTRICTED") return Boolean(projectRole && projectRole !== "VIEWER");
    return (projectRole ?? member.role) !== "VIEWER";
  });
  const sprints = sprintsQuery.data ?? [];
  const issues = issuesQuery.data ?? EMPTY_ISSUES;
  const currentWorkspaceRole = members.find((member) => member.email.toLowerCase() === email.toLowerCase())?.role;
  const currentProjectRole = projectMembers.find((member) => member.email.toLowerCase() === email.toLowerCase())?.role;
  const currentRole = currentWorkspaceRole === "OWNER" || currentWorkspaceRole === "ADMIN" ? currentWorkspaceRole : (projectQuery.data?.visibility === "RESTRICTED" ? currentProjectRole : currentProjectRole ?? currentWorkspaceRole);
  const canEditIssues = currentUserQuery.data?.globalRole === "ROOT" || currentRole === "OWNER" || currentRole === "ADMIN" || currentRole === "MEMBER";
  const issueKey = ["issues", projectId, email] as const;
  const currentSprintIsInProject = mode === "backlog" || sprintQuery.data?.projectId === projectId;

  const visibleIssues = useMemo(() => issues.filter((issue) => {
    const matchesTitle = issue.title.toLowerCase().includes(search.trim().toLowerCase());
    const matchesStatus = !statusFilter || issue.status === statusFilter;
    const matchesPriority = !priorityFilter || issue.priority === priorityFilter;
    return matchesTitle && matchesStatus && matchesPriority;
  }), [issues, search, statusFilter, priorityFilter]);

  const invalidateIssues = () => {
    void queryClient.invalidateQueries({ queryKey: issueKey });
    void queryClient.invalidateQueries({ queryKey: ["backlog-count", projectId, email] });
  };

  const createIssue = useMutation({
    mutationFn: async () => {
      if (!token) throw new Error("Your session expired. Please sign in again.");
      const created = await apiRequest<Issue>("/api/issues", {
        method: "POST", token,
        body: JSON.stringify({ projectId, title: title.trim(), description: description.trim() || null, priority, dueDate: dueDate || null }),
      });
      if (mode === "sprint") {
        return apiRequest<Issue>(`/api/issues/${created.id}/sprint`, {
          method: "PATCH", token, body: JSON.stringify({ sprintId }),
        });
      }
      return created;
    },
    onSuccess: () => { setTitle(""); setDescription(""); setPriority("MEDIUM"); setDueDate(""); invalidateIssues(); },
  });
  const updateIssue = useMutation({
    mutationFn: () => {
      if (!token || !editingIssue) throw new Error("Could not update this issue.");
      return apiRequest<Issue>(`/api/issues/${editingIssue.id}`, { method: "PATCH", token, body: JSON.stringify({ title: editTitle.trim(), description: editDescription.trim(), priority: editPriority, dueDate: editDueDate || null, clearDueDate: !editDueDate, labels: editLabels.split(",").map(label=>label.trim()).filter(Boolean) }) });
    },
    onSuccess: () => { setEditingIssue(null); invalidateIssues(); },
  });
  const deleteIssue = useMutation({
    mutationFn: (id: number) => {
      if (!token) throw new Error("Your session expired. Please sign in again.");
      return apiRequest<void>(`/api/issues/${id}`, { method: "DELETE", token });
    },
    onSuccess: invalidateIssues,
  });
  const updateStatus = useMutation({
    mutationFn: ({ id, status }: { id: number; status: string }) => {
      if (!token) throw new Error("Your session expired. Please sign in again.");
      return apiRequest<Issue>(`/api/issues/${id}/status`, { method: "PATCH", token, body: JSON.stringify({ status }) });
    },
    onSuccess: invalidateIssues,
  });
  const updateSprint = useMutation({
    mutationFn: ({ issue, nextSprintId }: { issue: Issue; nextSprintId: number | null }) => {
      if (!token) throw new Error("Your session expired. Please sign in again.");
      if (nextSprintId === null) return apiRequest<Issue>(`/api/issues/${issue.id}/sprint`, { method: "DELETE", token });
      return apiRequest<Issue>(`/api/issues/${issue.id}/sprint`, { method: "PATCH", token, body: JSON.stringify({ sprintId: nextSprintId }) });
    },
    onSuccess: invalidateIssues,
  });
  const updateAssignee = useMutation({
    mutationFn: ({ issueId, assigneeEmail }: { issueId: number; assigneeEmail: string | null }) => {
      if (!token) throw new Error("Your session expired. Please sign in again.");
      if (!assigneeEmail) return apiRequest<Issue>(`/api/issues/${issueId}/assignee`, { method: "DELETE", token });
      return apiRequest<Issue>(`/api/issues/${issueId}/assignee`, { method: "PATCH", token, body: JSON.stringify({ email: assigneeEmail }) });
    },
    onSuccess: invalidateIssues,
  });

  function handleCreate(event: SubmitEvent<HTMLFormElement>) { event.preventDefault(); createIssue.mutate(); }
  function beginEdit(issue: Issue) { setEditingIssue(issue); setEditTitle(issue.title); setEditDescription(issue.description ?? ""); setEditPriority(issue.priority); setEditDueDate(issue.dueDate ?? ""); setEditLabels(issue.labels?.join(", ") ?? ""); }
  function handleEdit(event: SubmitEvent<HTMLFormElement>) { event.preventDefault(); updateIssue.mutate(); }
  function removeIssue(issue: Issue) { if (window.confirm(`Delete "${issue.title}"? This cannot be undone.`)) deleteIssue.mutate(issue.id); }

  const boardIssues: BoardIssue[] = visibleIssues;
  const heading = mode === "backlog" ? "Backlog" : sprintQuery.data?.name ?? "Sprint issues";

  return (
    <main className="dashboard-page">
      <header className="dashboard-header">
        <Link className="brand" to="/app"><span className="brand-mark">SF</span><span>SprintForge</span></Link>
        <button className="signout-button" onClick={logout} type="button">Sign out</button>
      </header>
      <section className="dashboard-main hierarchy-main">
        {projectQuery.data && <Link className="back-link" to={`/projects/${projectId}`}>← Back to {projectQuery.data.name}</Link>}
        {!validProjectId && <p className="error-message" role="alert">That project address is not valid.</p>}
        {!validSprintId && <p className="error-message" role="alert">That sprint address is not valid.</p>}
        {projectQuery.isPending && validProjectId && <p className="workspace-status">Loading project…</p>}
        {projectQuery.isError && <p className="error-message" role="alert">Could not load project: {projectQuery.error.message}</p>}
        {mode === "sprint" && sprintQuery.isError && <p className="error-message" role="alert">Could not load sprint: {sprintQuery.error.message}</p>}
        {mode === "sprint" && sprintQuery.isSuccess && sprintQuery.data.projectId !== projectId && <p className="error-message" role="alert">This sprint does not belong to the selected project.</p>}
        {projectQuery.data && (mode === "backlog" || (sprintQuery.data && currentSprintIsInProject)) && (
          <>
            <div className="issues-page-heading">
              <div><p className="eyebrow">{projectQuery.data.projectKey} · {mode === "backlog" ? "PROJECT BACKLOG" : "SPRINT"}</p><h1>{heading}</h1><p className="dashboard-description">{mode === "backlog" ? "Keep ideas here until you are ready to add them to a sprint." : `${projectQuery.data.name} · ${sprintQuery.data?.startDate ?? "No start date"} → ${sprintQuery.data?.endDate ?? "No end date"}${sprintQuery.data?.leadId ? ` · Lead: ${members.find((member) => member.userId === sprintQuery.data?.leadId)?.name ?? "Workspace member"}` : ""}`}</p>{mode === "sprint" && sprintQuery.data?.goal && <p className="section-subtitle">Goal: {sprintQuery.data.goal}</p>}</div>
              {mode === "sprint" && <span className={`sprint-status status-${(sprintQuery.data?.status ?? "planned").toLowerCase()}`}>{sprintQuery.data?.status}</span>}
            </div>
            <div className="issue-toolbar">
              <label>Search issues<input onChange={(event) => setSearch(event.target.value)} placeholder="Type an issue title" value={search} /></label>
              <label>Status<select onChange={(event) => setStatusFilter(event.target.value)} value={statusFilter}><option value="">All statuses</option>{STATUSES.map((status) => <option key={status} value={status}>{status.replaceAll("_", " ")}</option>)}</select></label>
              <label>Priority<select onChange={(event) => setPriorityFilter(event.target.value)} value={priorityFilter}><option value="">All priorities</option>{PRIORITIES.map((item) => <option key={item} value={item}>{item}</option>)}</select></label>
              <div className="issue-view-toggle" role="group" aria-label="Issue view"><button aria-pressed={view === "list"} className="issue-view-toggle-button" onClick={() => setView("list")} type="button">List</button><button aria-pressed={view === "board"} className="issue-view-toggle-button" onClick={() => setView("board")} type="button">Board</button></div>
            </div>
            {canEditIssues && <form className="create-workspace-form issue-create-form" onSubmit={handleCreate}>
              <label className="workspace-name-field">New issue<input maxLength={200} onChange={(event) => setTitle(event.target.value)} placeholder="For example, Add login page" required value={title} /></label>
              <label className="workspace-name-field">Description<input maxLength={2000} onChange={(event) => setDescription(event.target.value)} placeholder="Optional details" value={description} /></label>
              <label className="priority-field">Priority<select onChange={(event) => setPriority(event.target.value)} value={priority}>{PRIORITIES.map((item) => <option key={item} value={item}>{item}</option>)}</select></label>
              <label className="date-field">Due date<input onChange={(event) => setDueDate(event.target.value)} type="date" value={dueDate} /></label>
              <button className="primary-button workspace-create-button" disabled={createIssue.isPending} type="submit">{createIssue.isPending ? "Adding…" : "Add issue"}</button>
            </form>}
            {!canEditIssues && currentRole === "VIEWER" && <p className="workspace-status">You can view issues. Members with edit access can create and update them.</p>}
            {createIssue.isError && <p className="error-message" role="alert">Could not add issue: {createIssue.error.message}</p>}
            {issuesQuery.isPending && <p className="workspace-status">Loading issues…</p>}
            {issuesQuery.isError && <p className="error-message" role="alert">Could not load issues: {issuesQuery.error.message}</p>}
            {issuesQuery.isSuccess && visibleIssues.length === 0 && <div className="workspace-empty-state compact-empty"><span className="empty-state-mark">I</span><h2>{issues.length ? "No issues match" : mode === "backlog" ? "Backlog is clear" : "No issues in this sprint yet"}</h2><p>{issues.length ? "Try changing your search or filters." : canEditIssues ? "Add an issue above to get started." : "There are no issues here yet."}</p></div>}
            {view === "board" && visibleIssues.length > 0 && <IssueBoard canEditIssues={canEditIssues} issues={boardIssues} members={members} onStatusChange={(id, status) => updateStatus.mutate({ id, status })} pendingIssueId={updateStatus.isPending ? updateStatus.variables?.id : undefined} sprints={sprints} />}
            {view === "list" && visibleIssues.length > 0 && <div className="issue-list issue-list-new">{visibleIssues.map((issue) => {
              const assignee = members.find((member) => member.userId === issue.assigneeId);
              return <article className="issue-card issue-card-new" key={issue.id}>
                <div className="issue-information"><div className="issue-title-line"><h3>{issue.title}</h3><span className="issue-priority">{issue.priority}</span></div><p>{issue.description || "No description"}</p>{issue.dueDate&&<small>Due {new Date(`${issue.dueDate}T00:00:00`).toLocaleDateString()}</small>}{issue.labels?.length>0&&<p>{issue.labels.join(" · ")}</p>}</div>
                <IssueConversation issueId={issue.id} />
        {canEditIssues && <div className="issue-controls issue-controls-new">
                  <label>Status<select aria-label={`Status for ${issue.title}`} onChange={(event) => updateStatus.mutate({ id: issue.id, status: event.target.value })} value={issue.status}>{STATUSES.map((status) => <option key={status} value={status}>{status.replaceAll("_", " ")}</option>)}</select></label>
                  <label>{mode === "backlog" ? "Add to sprint" : "Sprint"}<select aria-label={`Sprint for ${issue.title}`} onChange={(event) => updateSprint.mutate({ issue, nextSprintId: event.target.value ? Number(event.target.value) : null })} value={issue.sprintId ?? ""}><option value="">Backlog (no sprint)</option>{sprints.map((sprint) => <option key={sprint.id} value={sprint.id}>{sprint.name}</option>)}</select></label>
                  <label>Assignee<select aria-label={`Assignee for ${issue.title}`} onChange={(event) => updateAssignee.mutate({ issueId: issue.id, assigneeEmail: event.target.value || null })} value={assignee?.email ?? ""}><option value="">Unassigned</option>{assignee && !assignableMembers.some((member) => member.userId === assignee.userId) && <option disabled value={assignee.email}>{assignee.name} (no project access)</option>}{assignableMembers.map((member) => <option key={member.userId} value={member.email}>{member.name}{member.email.toLowerCase() === email.toLowerCase() ? " (you)" : ""}</option>)}</select></label>
                </div>}
                {canEditIssues && <div className="issue-record-actions"><button className="small-action-button" onClick={() => beginEdit(issue)} type="button">Edit</button><button className="remove-member-button" onClick={() => removeIssue(issue)} type="button">Delete</button></div>}
                {editingIssue?.id === issue.id && <form className="issue-edit-form issue-edit-form-new" onSubmit={handleEdit}>
                  <label>Title<input maxLength={200} onChange={(event) => setEditTitle(event.target.value)} required value={editTitle} /></label>
                  <label>Description<input maxLength={2000} onChange={(event) => setEditDescription(event.target.value)} value={editDescription} /></label>
                  <label>Priority<select onChange={(event) => setEditPriority(event.target.value)} value={editPriority}>{PRIORITIES.map((item) => <option key={item} value={item}>{item}</option>)}</select></label>
                  <label>Due date<input onChange={(event) => setEditDueDate(event.target.value)} type="date" value={editDueDate} /></label>
                  <label>Labels (comma separated)<input onChange={(event) => setEditLabels(event.target.value)} placeholder="backend, urgent" value={editLabels} /></label>
                  <button className="primary-button workspace-create-button" disabled={updateIssue.isPending} type="submit">Save</button><button className="secondary-action-button" onClick={() => setEditingIssue(null)} type="button">Cancel</button>
                </form>}
              </article>;
            })}</div>}
            {(updateIssue.isError || deleteIssue.isError || updateStatus.isError || updateSprint.isError || updateAssignee.isError) && <p className="error-message" role="alert">{updateIssue.error?.message ?? deleteIssue.error?.message ?? updateStatus.error?.message ?? updateSprint.error?.message ?? updateAssignee.error?.message}</p>}
          </>
        )}
      </section>
    </main>
  );
}
