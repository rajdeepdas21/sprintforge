package com.sprintforge.service;

import com.sprintforge.dto.CommentRequest;
import com.sprintforge.entity.Issue;
import com.sprintforge.entity.IssueActivity;
import com.sprintforge.entity.IssueComment;
import com.sprintforge.repository.IssueActivityRepository;
import com.sprintforge.repository.IssueCommentRepository;
import com.sprintforge.repository.IssueRepository;
import com.sprintforge.repository.ProjectRepository;
import com.sprintforge.repository.WorkspaceMemberRepository;
import com.sprintforge.repository.UserRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;
import java.util.List;

@Service
public class IssueCollaborationService {
    private final IssueRepository issues;
    private final IssueCommentRepository comments;
    private final IssueActivityRepository activities;
    private final ProjectRepository projects;
    private final WorkspaceMemberRepository workspaceMembers;
    private final UserService users;
    private final NotificationService notifications;
    private final UserRepository userRepository;
    public IssueCollaborationService(IssueRepository issues, IssueCommentRepository comments, IssueActivityRepository activities, ProjectRepository projects, WorkspaceMemberRepository workspaceMembers, UserService users, NotificationService notifications, UserRepository userRepository) {
        this.issues = issues; this.comments = comments; this.activities = activities; this.projects = projects; this.workspaceMembers = workspaceMembers; this.users = users; this.notifications = notifications; this.userRepository = userRepository;
    }
    public List<IssueComment> comments(Long issueId, String email) { authorized(issueId, email, false); return comments.findAllByIssueIdOrderByCreatedAtAsc(issueId); }
    public IssueComment addComment(Long issueId, CommentRequest request, String email) {
        Issue issue = authorized(issueId, email, true);
        Long actor = users.getUserIdByEmail(email);
        IssueComment comment = new IssueComment(); comment.setIssueId(issueId); comment.setAuthorId(actor); comment.setBody(request.body().trim());
        IssueComment saved = comments.save(comment); activity(issueId, actor, "COMMENTED", "Added a comment");
        if (issue.getAssigneeId() != null) notifications.notify(issue.getAssigneeId(), actor, issueId, "New comment on assigned issue: " + issue.getTitle());
        java.util.regex.Matcher matcher = java.util.regex.Pattern.compile("(?i)(?<![\\w.+-])([\\w.+-]+@[\\w.-]+\\.[A-Z]{2,})").matcher(request.body());
        while (matcher.find()) userRepository.findByEmailIgnoreCase(matcher.group(1)).filter(u -> projects.isAccessibleByUser(issue.getProjectId(), u.getId())).ifPresent(u -> notifications.notify(u.getId(), actor, issueId, "You were mentioned on issue: " + issue.getTitle()));
        return saved;
    }
    public List<IssueActivity> activity(Long issueId, String email) { authorized(issueId, email, false); return activities.findAllByIssueIdOrderByCreatedAtDesc(issueId); }
    public void activity(Long issueId, Long actorId, String action, String details) { IssueActivity row = new IssueActivity(); row.setIssueId(issueId); row.setActorId(actorId); row.setAction(action); row.setDetails(details); activities.save(row); }
    private Issue authorized(Long issueId, String email, boolean write) {
        Issue issue = issues.findById(issueId).orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Issue not found"));
        Long userId = users.getUserIdByEmail(email);
        if (!projects.isAccessibleByUser(issue.getProjectId(), userId)) throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Access denied");
        if (write) {
            Long workspaceId = projects.findWorkspaceIdByProjectId(issue.getProjectId()).orElseThrow();
            String workspaceRole = workspaceMembers.findRole(workspaceId, userId).orElse(null);
            String projectRole = projects.findProjectRole(issue.getProjectId(), userId).orElse(null);
            if (!users.isRoot(userId) && !("OWNER".equals(workspaceRole) || "ADMIN".equals(workspaceRole) || "ADMIN".equals(projectRole) || "MEMBER".equals(projectRole) || ("WORKSPACE".equals(projects.findVisibility(issue.getProjectId()).orElse("WORKSPACE")) && "MEMBER".equals(workspaceRole)))) throw new ResponseStatusException(HttpStatus.FORBIDDEN, "You do not have permission to comment");
        }
        return issue;
    }
}
