
package com.sprintforge.controller;

import com.sprintforge.dto.CreateProjectRequest;
import com.sprintforge.entity.Project;
import com.sprintforge.service.ProjectService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import java.util.List;
import com.sprintforge.dto.UpdateProjectRequest;
import com.sprintforge.dto.ProjectMemberRequest;
import com.sprintforge.dto.ProjectMemberResponse;
@RestController
@RequestMapping("/api/projects")
public class ProjectController {

    private final ProjectService projectService;

    public ProjectController(ProjectService projectService) {
        this.projectService = projectService;
    }

    @PostMapping
@ResponseStatus(HttpStatus.CREATED)
public Project createProject(
        @Valid @RequestBody CreateProjectRequest request,
        @AuthenticationPrincipal String email) {

    return projectService.createProject(request, email);
}
    
@GetMapping("/{id}")
public Project getProjectById(
        @PathVariable Long id,
        @AuthenticationPrincipal String email
) {
    return projectService.getProjectById(id, email);
}

    
@GetMapping
public List<Project> getAllProjects(
        @AuthenticationPrincipal String email
) {
    return projectService.getAllProjects(email);
}

// Replace the project's editable fields.
@PutMapping("/{id}")
public Project updateProject(
        @PathVariable Long id,
        @Valid @RequestBody UpdateProjectRequest request,
        @AuthenticationPrincipal String email) {
    return projectService.updateProject(id, request, email);
}

// Delete only when the project has no sprints or issues.
@DeleteMapping("/{id}")
@ResponseStatus(HttpStatus.NO_CONTENT)
public void deleteProject(
        @PathVariable Long id,
        @AuthenticationPrincipal String email) {
    projectService.deleteProject(id, email);
}

@GetMapping("/{id}/members")
public List<ProjectMemberResponse> getProjectMembers(
        @PathVariable Long id,
        @AuthenticationPrincipal String email) {
    return projectService.getProjectMembers(id, email);
}

@PostMapping("/{id}/members")
@ResponseStatus(HttpStatus.CREATED)
public ProjectMemberResponse addProjectMember(
        @PathVariable Long id,
        @Valid @RequestBody ProjectMemberRequest request,
        @AuthenticationPrincipal String email) {
    return projectService.addProjectMember(id, request, email);
}

@PatchMapping("/{projectId}/members/{userId}/role")
public ProjectMemberResponse updateProjectMemberRole(
        @PathVariable Long projectId,
        @PathVariable Long userId,
        @Valid @RequestBody ProjectMemberRequest request,
        @AuthenticationPrincipal String email) {
    return projectService.updateProjectMemberRole(projectId, userId, request, email);
}

@DeleteMapping("/{projectId}/members/{userId}")
@ResponseStatus(HttpStatus.NO_CONTENT)
public void removeProjectMember(
        @PathVariable Long projectId,
        @PathVariable Long userId,
        @AuthenticationPrincipal String email) {
    projectService.removeProjectMember(projectId, userId, email);
}

}
