package com.sprintforge.controller;
import com.sprintforge.dto.AdminUserResponse;
import com.sprintforge.entity.RootAuditEvent;
import com.sprintforge.repository.*;
import com.sprintforge.service.UserService;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;
import java.util.List;
import java.util.Map;
@RestController @RequestMapping("/api/root")
public class RootAdminController {
    private final UserService userService; private final UserRepository users; private final WorkspaceRepository workspaces; private final ProjectRepository projects; private final IssueRepository issues; private final RootAuditRepository audit;
    public RootAdminController(UserService userService, UserRepository users, WorkspaceRepository workspaces, ProjectRepository projects, IssueRepository issues, RootAuditRepository audit) { this.userService=userService; this.users=users; this.workspaces=workspaces; this.projects=projects; this.issues=issues; this.audit=audit; }
    private void requireRoot(String email) { if (!userService.isRoot(email)) throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Root access required"); }
    @GetMapping("/overview") public Map<String,Long> overview(@AuthenticationPrincipal String email) { requireRoot(email); return Map.of("users",users.count(),"workspaces",workspaces.count(),"projects",projects.count(),"issues",issues.count()); }
    @GetMapping("/users") public List<AdminUserResponse> listUsers(@AuthenticationPrincipal String email) { requireRoot(email); return users.findAll().stream().map(u -> new AdminUserResponse(u.getId(),u.getName(),u.getEmail(),u.getGlobalRole(),u.getCreatedAt())).toList(); }
    @GetMapping("/audit") public List<RootAuditEvent> audit(@AuthenticationPrincipal String email) { requireRoot(email); return audit.findTop200ByOrderByCreatedAtDesc(); }
}
