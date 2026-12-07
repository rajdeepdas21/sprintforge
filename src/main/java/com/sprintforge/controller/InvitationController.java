package com.sprintforge.controller;
import com.sprintforge.dto.*;
import com.sprintforge.entity.Invitation;
import com.sprintforge.service.InvitationService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;
import java.util.List;
@RestController @RequestMapping("/api")
public class InvitationController {
    private final InvitationService service;
    public InvitationController(InvitationService service) { this.service = service; }
    @PostMapping("/workspaces/{id}/invitations") @ResponseStatus(HttpStatus.CREATED)
    public Invitation workspace(@PathVariable Long id, @Valid @RequestBody InvitationRequest request, @AuthenticationPrincipal String email) { return service.inviteWorkspace(id, request, email); }
    @PostMapping("/projects/{id}/invitations") @ResponseStatus(HttpStatus.CREATED)
    public Invitation project(@PathVariable Long id, @Valid @RequestBody InvitationRequest request, @AuthenticationPrincipal String email) { return service.inviteProject(id, request, email); }
    @GetMapping("/invitations") public List<Invitation> pending(@AuthenticationPrincipal String email) { return service.pendingForMe(email); }
    @GetMapping("/workspaces/{id}/invitations") public List<Invitation> workspacePending(@PathVariable Long id, @AuthenticationPrincipal String email) { return service.pendingForWorkspace(id, email); }
    @GetMapping("/projects/{id}/invitations") public List<Invitation> projectPending(@PathVariable Long id, @AuthenticationPrincipal String email) { return service.pendingForProject(id, email); }
    @PostMapping("/invitations/accept") public Invitation accept(@Valid @RequestBody AcceptInvitationRequest request, @AuthenticationPrincipal String email) { return service.accept(request.token(), email); }
    @DeleteMapping("/invitations/{id}") @ResponseStatus(HttpStatus.NO_CONTENT)
    public void revoke(@PathVariable Long id, @AuthenticationPrincipal String email) { service.revoke(id, email); }
}
