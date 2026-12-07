package com.sprintforge.service;

import com.sprintforge.dto.CreateProjectRequest;
import com.sprintforge.entity.Project;
import com.sprintforge.repository.ProjectRepository;
import com.sprintforge.repository.WorkspaceMemberRepository;
import com.sprintforge.repository.WorkspaceRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;
import com.sprintforge.dto.UpdateProjectRequest;
import com.sprintforge.dto.ProjectMemberRequest;
import com.sprintforge.dto.ProjectMemberResponse;
import com.sprintforge.entity.ProjectMember;
import com.sprintforge.repository.ProjectMemberRepository;
import com.sprintforge.repository.IssueRepository;
import com.sprintforge.repository.SprintRepository;
import org.springframework.transaction.annotation.Transactional;
import java.util.List;
import java.util.Set;

@Service
public class ProjectService {

    private final ProjectRepository projectRepository;
    private final WorkspaceRepository workspaceRepository;
    private final WorkspaceMemberRepository workspaceMemberRepository;
    private final UserService userService;
    private final SprintRepository sprintRepository;
private final IssueRepository issueRepository;
    private final ProjectMemberRepository projectMemberRepository;

    public ProjectService(
        ProjectRepository projectRepository,
        WorkspaceRepository workspaceRepository,
        WorkspaceMemberRepository workspaceMemberRepository,
        SprintRepository sprintRepository,
        IssueRepository issueRepository,
        ProjectMemberRepository projectMemberRepository,
        UserService userService) {
    this.projectRepository = projectRepository;
    this.workspaceRepository = workspaceRepository;
    this.workspaceMemberRepository = workspaceMemberRepository;
    this.sprintRepository = sprintRepository;
    this.issueRepository = issueRepository;
    this.projectMemberRepository = projectMemberRepository;
    this.userService = userService;
}

    public Project createProject(CreateProjectRequest request, String email) {
        Long userId = userService.getUserIdByEmail(email);
        Long workspaceId = request.getWorkspaceId();

        if (!workspaceRepository.existsById(workspaceId)) {
            throw new ResponseStatusException(
                    HttpStatus.NOT_FOUND,
                    "Workspace not found");
        }

        requireWorkspaceAdmin(workspaceId, userId);

        if (projectRepository.existsByWorkspaceIdAndProjectKey(
                workspaceId, request.getProjectKey())) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Project key already exists in this workspace");
        }

        Project project = new Project();
        project.setWorkspaceId(workspaceId);
        project.setName(request.getName());
        project.setProjectKey(request.getProjectKey());

        return projectRepository.save(project);
    }

    public Project getProjectById(Long id, String email) {
        Long userId = userService.getUserIdByEmail(email);

        Project project = projectRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Project not found"));

        if (!projectRepository.isAccessibleByUser(id, userId)) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "You do not have access to this project");
        }

        return project;
    }

    public List<Project> getAllProjects(String email) {
        Long userId = userService.getUserIdByEmail(email);
        return projectRepository.findAllByUserId(userId);
    }

    public List<ProjectMemberResponse> getProjectMembers(Long projectId, String email) {
        Project project = getProjectOr404(projectId);
        Long userId = userService.getUserIdByEmail(email);
        if (!projectRepository.isAccessibleByUser(projectId, userId)) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Access denied");
        }
        return projectMemberRepository.findMemberDetailsByProjectId(project.getId());
    }

    public ProjectMemberResponse addProjectMember(Long projectId, ProjectMemberRequest request, String email) {
        Project project = getProjectOr404(projectId);
        Long requesterId = userService.getUserIdByEmail(email);
        requireProjectAdmin(projectId, project.getWorkspaceId(), requesterId);
        if (!workspaceMemberRepository.existsByWorkspaceIdAndUserId(project.getWorkspaceId(), request.userId())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Project members must already belong to the workspace");
        }
        if (projectMemberRepository.existsByProjectIdAndUserId(projectId, request.userId())) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "User is already a project member");
        }
        String memberRole = request.role() == null ? "MEMBER" : request.role();
        ProjectMember member = projectMemberRepository.save(new ProjectMember(projectId, request.userId(), memberRole));
        return projectMemberRepository.findMemberDetailsByProjectId(projectId).stream()
                .filter(row -> row.userId().equals(member.getUserId())).findFirst().orElseThrow();
    }

    @Transactional
    public ProjectMemberResponse updateProjectMemberRole(Long projectId, Long targetUserId, ProjectMemberRequest request, String email) {
        Project project = getProjectOr404(projectId);
        Long requesterId = userService.getUserIdByEmail(email);
        requireProjectAdmin(projectId, project.getWorkspaceId(), requesterId);
        ProjectMember member = projectMemberRepository.findByProjectIdAndUserId(projectId, targetUserId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Project member not found"));
        String nextRole = request.role();
        if (nextRole == null) throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Project role is required");
        ensureProjectAdminRemains(project, member, nextRole);
        member.setRole(nextRole);
        projectMemberRepository.save(member);
        if ("VIEWER".equals(nextRole)) issueRepository.clearAssignee(projectId, targetUserId);
        return projectMemberRepository.findMemberDetailsByProjectId(projectId).stream()
                .filter(row -> row.userId().equals(targetUserId)).findFirst().orElseThrow();
    }

    @Transactional
    public void removeProjectMember(Long projectId, Long targetUserId, String email) {
        Project project = getProjectOr404(projectId);
        Long requesterId = userService.getUserIdByEmail(email);
        requireProjectAdmin(projectId, project.getWorkspaceId(), requesterId);
        ProjectMember member = projectMemberRepository.findByProjectIdAndUserId(projectId, targetUserId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Project member not found"));
        ensureProjectAdminRemains(project, member, null);
        issueRepository.clearAssignee(projectId, targetUserId);
        projectMemberRepository.delete(member);
    }

    private void ensureProjectAdminRemains(Project project, ProjectMember changing, String nextRole) {
        if (!"RESTRICTED".equals(project.getVisibility()) || !"ADMIN".equals(changing.getRole())) return;
        if ("ADMIN".equals(nextRole)) return;
        if (projectMemberRepository.countByProjectIdAndRole(project.getId(), "ADMIN") <= 1) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "A restricted project must keep at least one project admin");
        }
    }

    private Project getProjectOr404(Long projectId) {
        return projectRepository.findById(projectId).orElseThrow(() ->
                new ResponseStatusException(HttpStatus.NOT_FOUND, "Project not found"));
    }

    private void requireProjectAdmin(Long projectId, Long workspaceId, Long userId) {
        if (userService.isRoot(userId)) return;
        String workspaceRole = workspaceMemberRepository.findRole(workspaceId, userId).orElse(null);
        String projectRole = projectRepository.findProjectRole(projectId, userId).orElse(null);
        if (!"OWNER".equals(workspaceRole) && !"ADMIN".equals(workspaceRole) && !"ADMIN".equals(projectRole)) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Only workspace admins or project admins can manage project members");
        }
    }

    private void requireWorkspaceAdmin(Long workspaceId, Long userId) {
        if (userService.isRoot(userId)) return;
        String role = workspaceMemberRepository
                .findRole(workspaceId, userId)
                .orElse(null);

        if (!"OWNER".equals(role) && !"ADMIN".equals(role)) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "Only OWNER or ADMIN can manage projects");
        }
    }

    // Only the workspace OWNER or ADMIN can edit a project.
@Transactional
public Project updateProject(
        Long projectId, UpdateProjectRequest request, String email) {
    Project project = projectRepository.findById(projectId)
            .orElseThrow(() -> new ResponseStatusException(
                    HttpStatus.NOT_FOUND, "Project not found"));

    Long userId = userService.getUserIdByEmail(email);
    requireProjectAdmin(projectId, project.getWorkspaceId(), userId);

    // Keep project keys unique within their workspace.
    if (projectRepository.existsByWorkspaceIdAndProjectKeyAndIdNot(
            project.getWorkspaceId(),
            request.getProjectKey(),
            projectId)) {
        throw new ResponseStatusException(
                HttpStatus.CONFLICT,
                "Project key already exists in this workspace");
    }

    project.setName(request.getName());
    project.setProjectKey(request.getProjectKey());
    if (request.getVisibility() != null) {
        if (!Set.of("WORKSPACE", "RESTRICTED").contains(request.getVisibility())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Visibility must be WORKSPACE or RESTRICTED");
        }
        if ("RESTRICTED".equals(request.getVisibility())
                && !projectMemberRepository.existsByProjectIdAndUserId(projectId, userId)) {
            projectMemberRepository.save(new ProjectMember(projectId, userId, "ADMIN"));
        }
        project.setVisibility(request.getVisibility());
    }

    return projectRepository.save(project);
}

// Refuse deletion while child records exist, so no data is lost.
@Transactional
public void deleteProject(Long projectId, String email) {
    Project project = projectRepository.findById(projectId)
            .orElseThrow(() -> new ResponseStatusException(
                    HttpStatus.NOT_FOUND, "Project not found"));

    Long userId = userService.getUserIdByEmail(email);
    requireWorkspaceAdmin(project.getWorkspaceId(), userId);

    if (sprintRepository.existsByProjectId(projectId)
            || issueRepository.existsByProjectId(projectId)) {
        throw new ResponseStatusException(
                HttpStatus.CONFLICT,
                "Delete or move this project's sprints and issues first");
    }

    projectRepository.delete(project);
}
}
