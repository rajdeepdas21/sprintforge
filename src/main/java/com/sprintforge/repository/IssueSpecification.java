
package com.sprintforge.repository;

import com.sprintforge.entity.Issue;
import org.springframework.data.jpa.domain.Specification;
import java.util.Collection;

public class IssueSpecification {

    private IssueSpecification() {
    }

    public static Specification<Issue> hasProjectId(Long projectId) {
        return (root, query, cb) ->
                cb.equal(root.get("projectId"), projectId);
    }

    public static Specification<Issue> hasStatus(String status) {
        return (root, query, cb) ->
                cb.equal(root.get("status"), status);
    }

    public static Specification<Issue> hasPriority(String priority) {
        return (root, query, cb) ->
                cb.equal(root.get("priority"), priority);
    }

    public static Specification<Issue> hasSprintId(Long sprintId) {
        return (root, query, cb) ->
                cb.equal(root.get("sprintId"), sprintId);
    }

    public static Specification<Issue> hasNoSprint() {
        return (root, query, cb) -> cb.isNull(root.get("sprintId"));
    }

    public static Specification<Issue> titleContains(String title) {
        return (root, query, cb) ->
                cb.like(
                        cb.lower(root.get("title")),
                        "%" + title.toLowerCase() + "%"
                );
    }

    public static Specification<Issue> inProjects(Collection<Long> projectIds) {
        return (root, query, cb) -> root.get("projectId").in(projectIds);
    }

    public static Specification<Issue> matchesText(String text) {
        return (root, query, cb) -> {
            String pattern = "%" + text.toLowerCase().replace("%", "\\%").replace("_", "\\_") + "%";
            return cb.or(cb.like(cb.lower(root.get("title")), pattern, '\\'), cb.like(cb.lower(root.get("description")), pattern, '\\'));
        };
    }
}
