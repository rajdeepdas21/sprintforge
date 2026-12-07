package com.sprintforge.service;
import com.sprintforge.dto.SearchIssueResult;
import com.sprintforge.entity.Project;
import com.sprintforge.repository.IssueRepository;
import com.sprintforge.repository.IssueSpecification;
import com.sprintforge.repository.ProjectRepository;
import com.sprintforge.repository.SprintRepository;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;
import java.util.List;
import java.util.Map;
import java.util.function.Function;
import java.util.stream.Collectors;
@Service
public class SearchService {
    private final ProjectRepository projects; private final IssueRepository issues; private final SprintRepository sprints; private final UserService users;
    public SearchService(ProjectRepository projects, IssueRepository issues, SprintRepository sprints, UserService users) { this.projects = projects; this.issues = issues; this.sprints=sprints; this.users = users; }
    public Page<SearchIssueResult> search(String q, String email, int page, int size) {
        if (q == null || q.trim().length() < 2) throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Search text must contain at least 2 characters");
        if (page < 0 || size < 1 || size > 100) throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Invalid pagination values");
        List<Project> visible = projects.findAllByUserId(users.getUserIdByEmail(email));
        if (visible.isEmpty()) return Page.empty(PageRequest.of(page, size));
        Map<Long, Project> projectMap = visible.stream().collect(Collectors.toMap(Project::getId, Function.identity()));
        Specification<com.sprintforge.entity.Issue> spec = IssueSpecification.inProjects(projectMap.keySet()).and(IssueSpecification.matchesText(q.trim()));
        return issues.findAll(spec, PageRequest.of(page, size, Sort.by(Sort.Direction.DESC, "id"))).map(i -> {
            Project p = projectMap.get(i.getProjectId()); return new SearchIssueResult(i.getId(), i.getTitle(), i.getDescription(), i.getStatus(), i.getPriority(), p.getId(), p.getName(), i.getSprintId(), i.getAssigneeId());
        });
    }
    public Map<String, Object> projectReport(Long projectId, String email) {
        Long userId = users.getUserIdByEmail(email);
        if (!projects.isAccessibleByUser(projectId, userId)) throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Access denied");
        var all = issues.findByProjectId(projectId);
        Map<String, Long> byStatus = all.stream().collect(Collectors.groupingBy(com.sprintforge.entity.Issue::getStatus, Collectors.counting()));
        Map<String, Long> byPriority = all.stream().collect(Collectors.groupingBy(com.sprintforge.entity.Issue::getPriority, Collectors.counting()));
        long overdue = all.stream().filter(i -> i.getDueDate() != null && i.getDueDate().isBefore(java.time.LocalDate.now()) && !"DONE".equals(i.getStatus())).count();
        var projectSprints = sprints.findByProjectId(projectId);
        long done = all.stream().filter(i -> "DONE".equals(i.getStatus())).count();
        double completionRate = all.isEmpty() ? 0.0 : Math.round((done * 1000.0) / all.size()) / 10.0;
        return Map.of("totalIssues", all.size(), "byStatus", byStatus, "byPriority", byPriority, "overdueIssues", overdue, "sprintCount", projectSprints.size(), "activeSprints", projectSprints.stream().filter(s -> "ACTIVE".equals(s.getStatus())).count(), "completedSprints", projectSprints.stream().filter(s -> "COMPLETED".equals(s.getStatus())).count(), "completionRate", completionRate);
    }
}
