package com.sprintforge.repository;

import com.sprintforge.dto.ProjectMemberResponse;
import com.sprintforge.entity.ProjectMember;
import com.sprintforge.entity.ProjectMemberId;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface ProjectMemberRepository extends JpaRepository<ProjectMember, ProjectMemberId> {
    Optional<ProjectMember> findByProjectIdAndUserId(Long projectId, Long userId);
    boolean existsByProjectIdAndUserId(Long projectId, Long userId);
    List<ProjectMember> findAllByProjectId(Long projectId);
    long countByProjectIdAndRole(Long projectId, String role);
    void deleteByProjectIdAndUserId(Long projectId, Long userId);

    @Query("""
        SELECT new com.sprintforge.dto.ProjectMemberResponse(u.id, u.name, u.email, pm.role, pm.joinedAt)
        FROM ProjectMember pm JOIN User u ON u.id = pm.userId
        WHERE pm.projectId = :projectId
        ORDER BY u.name
        """)
    List<ProjectMemberResponse> findMemberDetailsByProjectId(@Param("projectId") Long projectId);
}
