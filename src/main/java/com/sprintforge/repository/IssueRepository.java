
package com.sprintforge.repository;

import com.sprintforge.entity.Issue;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;

import java.util.List;
import java.time.LocalDate;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface IssueRepository extends JpaRepository<Issue, Long>,
        JpaSpecificationExecutor<Issue> {

    List<Issue> findByProjectId(Long projectId);

    List<Issue> findBySprintId(Long sprintId);

    // Used to prevent deleting a project or sprint that still has issues.
boolean existsByProjectId(Long projectId);
boolean existsBySprintId(Long sprintId);
List<Issue> findByDueDateAndStatusNotAndAssigneeIdIsNotNull(LocalDate dueDate, String status);
@Modifying @Query("UPDATE Issue i SET i.assigneeId = null WHERE i.projectId = :projectId AND i.assigneeId = :userId")
int clearAssignee(@Param("projectId") Long projectId, @Param("userId") Long userId);
@Modifying @Query("UPDATE Issue i SET i.assigneeId = null WHERE i.assigneeId = :userId AND i.projectId IN (SELECT p.id FROM Project p WHERE p.workspaceId = :workspaceId)")
int clearAssigneeFromWorkspace(@Param("workspaceId") Long workspaceId, @Param("userId") Long userId);
}
