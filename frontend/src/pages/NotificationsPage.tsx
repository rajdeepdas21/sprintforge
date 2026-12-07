import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link } from "react-router";
import { apiRequest } from "../api/client";
import { useAuth } from "../auth/AuthContext";
type Notice = { id: number; issueId: number | null; message: string; readAt: string | null; createdAt: string };
export default function NotificationsPage() {
 const { token }=useAuth(); const qc=useQueryClient(); const key=["notifications"];
 const query=useQuery({queryKey:key,queryFn:()=>apiRequest<Notice[]>("/api/notifications",{token:token??undefined})});
 const read=useMutation({mutationFn:(id:number)=>apiRequest(`/api/notifications/${id}/read`,{method:"PATCH",token:token??undefined}),onSuccess:()=>void qc.invalidateQueries({queryKey:key})});
 const readAll=useMutation({mutationFn:()=>apiRequest("/api/notifications/read-all",{method:"POST",token:token??undefined}),onSuccess:()=>void qc.invalidateQueries({queryKey:key})});
 return <main className="dashboard-page"><header className="dashboard-header"><Link className="brand" to="/app"><span className="brand-mark">SF</span><span>SprintForge</span></Link></header><section className="dashboard-main"><div className="dashboard-intro"><p className="eyebrow">YOUR UPDATES</p><h1>Notifications</h1><button className="secondary-button" onClick={()=>readAll.mutate()} type="button">Mark all as read</button></div>{query.isError&&<p className="error-message">{query.error.message}</p>}{query.data?.map(item=><article className="workspace-card" key={item.id}><div><strong>{item.message}</strong><p>{new Date(item.createdAt).toLocaleString()}</p></div>{item.readAt?<span>Read</span>:<button className="small-action-button" onClick={()=>read.mutate(item.id)} type="button">Mark read</button>}{item.issueId&&<Link to={`/app`}>View</Link>}</article>)}{query.data?.length===0&&<p>No notifications yet.</p>}</section></main>;
}
