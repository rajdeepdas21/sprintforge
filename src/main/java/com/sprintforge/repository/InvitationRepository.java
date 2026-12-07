package com.sprintforge.repository;
import com.sprintforge.entity.Invitation;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;
public interface InvitationRepository extends JpaRepository<Invitation, Long> {
    Optional<Invitation> findByToken(String token);
    List<Invitation> findAllByWorkspaceIdAndStatusOrderByCreatedAtDesc(Long workspaceId, String status);
    List<Invitation> findAllByEmailIgnoreCaseAndStatusOrderByCreatedAtDesc(String email, String status);
    boolean existsByEmailIgnoreCaseAndWorkspaceIdAndProjectIdIsNullAndStatus(String email, Long workspaceId, String status);
    boolean existsByEmailIgnoreCaseAndProjectIdAndStatus(String email, Long projectId, String status);
}
