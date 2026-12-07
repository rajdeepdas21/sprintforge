import { useQuery } from "@tanstack/react-query";
import { apiRequest } from "../api/client";
import { useAuth } from "./AuthContext";
type CurrentUser = { id:number; name:string; email:string; globalRole:string; createdAt:string };
export function useCurrentUser() {
  const { token, email } = useAuth();
  return useQuery({ queryKey:["current-user", email], enabled:Boolean(token), queryFn:()=>apiRequest<CurrentUser>("/api/auth/me",{token:token??undefined}) });
}
