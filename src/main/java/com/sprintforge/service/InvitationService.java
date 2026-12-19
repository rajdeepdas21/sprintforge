package com.sprintforge.service;

import com.sprintforge.dto.InvitationRequest;
import com.sprintforge.entity.*;
import com.sprintforge.repository.*;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;
import java.time.OffsetDateTime;
import java.util.List;
import java.util.UUID;

@Service
public class InvitationService {
    private final InvitationRepository invitations;
    private final WorkspaceRepository workspaces;
    private final WorkspaceMemberRepository workspaceMembers;
    private final ProjectRepository projects;
    private final ProjectMemberRepository projectMembers;
    private final UserService users;
    private final ApplicationEventPublisher events;
    public InvitationService(InvitationRepository invitations, WorkspaceRepository workspaces, WorkspaceMemberRepository workspaceMembers, ProjectRepository projects, ProjectMemberRepository projectMembers, UserService users, ApplicationEventPublisher events) {
        this.invitations = invitations; this.workspaces = workspaces; this.workspaceMembers = workspaceMembers; this.projects = projects; this.projectMembers = projectMembers; this.users = users; this.events = events;
    }
    @Transactional
    public Invitation inviteWorkspace(Long workspaceId, InvitationRequest request, String actorEmail) {
        Long actor = users.getUserIdByEmail(actorEmail);
        String role = workspaceMembers.findRole(workspaceId, actor).orElse(null);
        if (!users.isRoot(actor) && !"OWNER".equals(role) && !"ADMIN".equals(role)) throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Only workspace owners and admins can invite members");
        if ("ADMIN".equals(request.role()) && !users.isRoot(actor) && !"OWNER".equals(role)) throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Only the workspace owner can invite an admin");
        return create(workspaceId, null, request, actor);
    }
    @Transactional
    public Invitation inviteProject(Long projectId, InvitationRequest request, String actorEmail) {
        Project p = projects.findById(projectId).orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Project not found"));
        Long actor = users.getUserIdByEmail(actorEmail);
        String workspaceRole = workspaceMembers.findRole(p.getWorkspaceId(), actor).orElse(null);
        String projectRole = projects.findProjectRole(projectId, actor).orElse(null);
        if (!users.isRoot(actor) && !"OWNER".equals(workspaceRole) && !"ADMIN".equals(workspaceRole) && !"ADMIN".equals(projectRole)) throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Only project admins can invite members");
        Long inviteeId = users.findUserByEmail(request.email()).map(User::getId).orElse(null);
        if (inviteeId == null || !workspaceMembers.existsByWorkspaceIdAndUserId(p.getWorkspaceId(), inviteeId)) throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Invite the user to the workspace first");
        return create(p.getWorkspaceId(), projectId, request, actor);
    }
    private Invitation create(Long workspaceId, Long projectId, InvitationRequest request, Long actor) {
        String normalizedEmail = request.email().trim().toLowerCase();
        boolean pending = projectId == null
                ? invitations.existsByEmailIgnoreCaseAndWorkspaceIdAndProjectIdIsNullAndStatus(normalizedEmail, workspaceId, "PENDING")
                : invitations.existsByEmailIgnoreCaseAndProjectIdAndStatus(normalizedEmail, projectId, "PENDING");
        if (pending) throw new ResponseStatusException(HttpStatus.CONFLICT, "A pending invitation already exists for this email");
        var user = users.findUserByEmail(normalizedEmail).orElse(null);
        boolean member = user != null && (projectId == null ? workspaceMembers.existsByWorkspaceIdAndUserId(workspaceId, user.getId()) : projectMembers.existsByProjectIdAndUserId(projectId, user.getId()));
        if (member) throw new ResponseStatusException(HttpStatus.CONFLICT, "User already has access");
        Invitation item = new Invitation(); item.setToken(UUID.randomUUID().toString().replace("-", "")); item.setEmail(user == null ? normalizedEmail : user.getEmail()); item.setWorkspaceId(workspaceId); item.setProjectId(projectId); item.setRole(request.role() == null ? "MEMBER" : request.role()); item.setInvitedBy(actor); item.setExpiresAt(OffsetDateTime.now().plusDays(7));
        Invitation saved = invitations.save(item);
        events.publishEvent(new InvitationEmailRequested(saved.getEmail(), workspaceId, projectId));
        return saved;
    }
    public List<Invitation> pendingForMe(String email) { return invitations.findAllByEmailIgnoreCaseAndStatusOrderByCreatedAtDesc(email, "PENDING"); }
    public List<Invitation> pendingForWorkspace(Long workspaceId, String email) {
        Long actor = users.getUserIdByEmail(email); String role = workspaceMembers.findRole(workspaceId, actor).orElse(null);
        if (!users.isRoot(actor) && !"OWNER".equals(role) && !"ADMIN".equals(role)) throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Access denied");
        return invitations.findAllByWorkspaceIdAndStatusOrderByCreatedAtDesc(workspaceId, "PENDING").stream().filter(i -> i.getProjectId() == null).toList();
    }
    public List<Invitation> pendingForProject(Long projectId, String email) {
        Project p = projects.findById(projectId).orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Project not found"));
        Long actor=users.getUserIdByEmail(email); String wr=workspaceMembers.findRole(p.getWorkspaceId(),actor).orElse(null); String pr=projects.findProjectRole(projectId,actor).orElse(null);
        if (!users.isRoot(actor) && !"OWNER".equals(wr) && !"ADMIN".equals(wr) && !"ADMIN".equals(pr)) throw new ResponseStatusException(HttpStatus.FORBIDDEN,"Access denied");
        return invitations.findAllByWorkspaceIdAndStatusOrderByCreatedAtDesc(p.getWorkspaceId(),"PENDING").stream().filter(i -> projectId.equals(i.getProjectId())).toList();
    }
    @Transactional
    public Invitation accept(String token, String email) {
        Invitation item = invitations.findByToken(token).orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Invitation not found"));
        if (!item.getEmail().equalsIgnoreCase(email)) throw new ResponseStatusException(HttpStatus.FORBIDDEN, "This invitation belongs to another email address");
        if (!"PENDING".equals(item.getStatus())) throw new ResponseStatusException(HttpStatus.CONFLICT, "Invitation is no longer pending");
        if (item.getExpiresAt().isBefore(OffsetDateTime.now())) { item.setStatus("EXPIRED"); invitations.save(item); throw new ResponseStatusException(HttpStatus.GONE, "Invitation expired"); }
        Long userId = users.getUserIdByEmail(email);
        if (item.getProjectId() == null) {
            if (!workspaceMembers.existsByWorkspaceIdAndUserId(item.getWorkspaceId(), userId)) workspaceMembers.save(new WorkspaceMember(item.getWorkspaceId(), userId, item.getRole()));
        } else {
            if (!workspaceMembers.existsByWorkspaceIdAndUserId(item.getWorkspaceId(), userId)) throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Join the workspace before accepting this project invitation");
            if (!projectMembers.existsByProjectIdAndUserId(item.getProjectId(), userId)) projectMembers.save(new ProjectMember(item.getProjectId(), userId, item.getRole()));
        }
        item.setStatus("ACCEPTED"); return invitations.save(item);
    }
    @Transactional
    public void revoke(Long id, String email) {
        Invitation item = invitations.findById(id).orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Invitation not found"));
        Long actor = users.getUserIdByEmail(email);
        String role = workspaceMembers.findRole(item.getWorkspaceId(), actor).orElse(null);
        String projectRole = item.getProjectId() == null ? null : projects.findProjectRole(item.getProjectId(), actor).orElse(null);
        if (!users.isRoot(actor) && !"OWNER".equals(role) && !"ADMIN".equals(role) && !"ADMIN".equals(projectRole)) throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Only workspace or project admins can revoke invitations");
        if (!"PENDING".equals(item.getStatus())) throw new ResponseStatusException(HttpStatus.CONFLICT, "Invitation is no longer pending");
        item.setStatus("REVOKED"); invitations.save(item);
    }
}
