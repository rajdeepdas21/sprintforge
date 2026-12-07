import { useState, type SubmitEvent } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "../api/client";
import { useAuth } from "../auth/AuthContext";
type Comment={id:number;authorId:number;body:string;createdAt:string};type Activity={id:number;actorId:number;action:string;details:string;createdAt:string};
export default function IssueConversation({issueId}:{issueId:number}){
 const {token}=useAuth();const qc=useQueryClient();const[key,setKey]=useState(false);const[text,setText]=useState("");
 const comments=useQuery({queryKey:["issue-comments",issueId],enabled:key,queryFn:()=>apiRequest<Comment[]>(`/api/issues/${issueId}/comments`,{token:token??undefined})});
 const activity=useQuery({queryKey:["issue-activity",issueId],enabled:key,queryFn:()=>apiRequest<Activity[]>(`/api/issues/${issueId}/activity`,{token:token??undefined})});
 const send=useMutation({mutationFn:()=>apiRequest<Comment>(`/api/issues/${issueId}/comments`,{method:"POST",token:token??undefined,body:JSON.stringify({body:text})}),onSuccess:()=>{setText("");void qc.invalidateQueries({queryKey:["issue-comments",issueId]});void qc.invalidateQueries({queryKey:["issue-activity",issueId]})}});
 function submit(e:SubmitEvent<HTMLFormElement>){e.preventDefault();if(text.trim())send.mutate()}
 return <section className="issue-conversation"><button className="small-action-button" onClick={()=>setKey(v=>!v)} type="button">{key?"Hide discussion":"Comments & activity"}</button>{key&&<div className="conversation-panel"><h4>Comments</h4>{comments.data?.map(c=><article className="conversation-item" key={c.id}><p>{c.body}</p><small>{new Date(c.createdAt).toLocaleString()}</small></article>)}{comments.data?.length===0&&<p>No comments yet. Use @email to notify a teammate.</p>}<form onSubmit={submit}><label className="workspace-name-field">Add a comment<textarea maxLength={5000} onChange={e=>setText(e.target.value)} required value={text}/></label><button className="small-action-button" disabled={send.isPending} type="submit">{send.isPending?"Posting…":"Post comment"}</button></form>{send.isError&&<p className="error-message">{send.error.message}</p>}<h4>Activity</h4>{activity.data?.map(a=><p className="conversation-item" key={a.id}>{a.action.replaceAll("_"," ")}: {a.details} <small>{new Date(a.createdAt).toLocaleString()}</small></p>)}</div>}</section>
}
