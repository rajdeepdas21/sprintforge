import { useState } from "react";
import { Link } from "react-router";
import { useQuery } from "@tanstack/react-query";
import { apiRequest } from "../api/client";
import { useAuth } from "../auth/AuthContext";

type SearchResult = { id: number; title: string; description: string | null; status: string; priority: string; projectId: number; projectName: string; sprintId: number | null; assigneeId: number | null };
type SearchPageResult = { content: SearchResult[]; totalElements: number; totalPages: number };
export default function SearchPage() {
  const { token } = useAuth(); const [query, setQuery] = useState("");
  const results = useQuery({ queryKey: ["global-search", query], enabled: query.trim().length >= 2, queryFn: () => apiRequest<SearchPageResult>(`/api/search?q=${encodeURIComponent(query)}&size=50`, { token: token ?? undefined }) });
  return <main className="dashboard-page"><header className="dashboard-header"><Link className="brand" to="/app"><span className="brand-mark">SF</span><span>SprintForge</span></Link><Link to="/notifications">Notifications</Link></header><section className="dashboard-main"><p className="eyebrow">FIND WORK</p><h1>Search issues</h1><label className="workspace-name-field">Search across your projects<input autoFocus onChange={e => setQuery(e.target.value)} placeholder="Type at least 2 characters" value={query}/></label>{results.isError && <p className="error-message">{results.error.message}</p>}{results.isPending && query.trim().length >= 2 && <p>Searching…</p>}{results.data && <p>{results.data.totalElements} results</p>}<div className="issue-list">{results.data?.content.map(issue => <article className="issue-card" key={issue.id}><h2>{issue.title}</h2><p>{issue.projectName} · {issue.status.replaceAll("_", " ")} · {issue.priority}</p><p>{issue.description}</p><Link to={issue.sprintId ? `/projects/${issue.projectId}/sprints/${issue.sprintId}` : `/projects/${issue.projectId}/backlog`}>Open issue list</Link></article>)}</div></section></main>;
}
