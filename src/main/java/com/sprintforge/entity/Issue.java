
package com.sprintforge.entity;

import jakarta.persistence.*;
import java.time.LocalDate;
import java.util.LinkedHashSet;
import java.util.Set;

@Entity
@Table(name = "issues")
public class Issue {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "project_id", nullable = false)
    private Long projectId;

    @Column(nullable = false, length = 200)
    private String title;

    @Column(columnDefinition = "TEXT")
    private String description;

    @Column(nullable = false, length = 20)
    private String status = "TODO";

    @Column(nullable = false, length = 20)
    private String priority = "MEDIUM";

    @Column(name = "sprint_id")
private Long sprintId;

@Column(name = "assignee_id")
private Long assigneeId;

    @Column(name = "due_date") private LocalDate dueDate;
    @ElementCollection
    @CollectionTable(name = "issue_labels", joinColumns = @JoinColumn(name = "issue_id"))
    @Column(name = "label", nullable = false, length = 40)
    private Set<String> labels = new LinkedHashSet<>();

    public Issue() {
    }

    public Long getId() {
        return id;
    }

    public Long getProjectId() {
        return projectId;
    }

    public void setProjectId(Long projectId) {
        this.projectId = projectId;
    }

    public String getTitle() {
        return title;
    }

    public void setTitle(String title) {
        this.title = title;
    }

    public String getDescription() {
        return description;
    }

    public void setDescription(String description) {
        this.description = description;
    }

    public String getStatus() {
        return status;
    }

    public void setStatus(String status) {
        this.status = status;
    }

    public String getPriority() {
        return priority;
    }

    public void setPriority(String priority) {
        this.priority = priority;
    }

    public Long getSprintId() {
    return sprintId;
}

public void setSprintId(Long sprintId) {
    this.sprintId = sprintId;
}

public Long getAssigneeId() {
    return assigneeId;
}

public void setAssigneeId(Long assigneeId) {
    this.assigneeId = assigneeId;
}
public LocalDate getDueDate() { return dueDate; }
public void setDueDate(LocalDate dueDate) { this.dueDate = dueDate; }
public Set<String> getLabels() { return labels; }
public void setLabels(Set<String> labels) { this.labels = labels == null ? new LinkedHashSet<>() : new LinkedHashSet<>(labels); }
}
