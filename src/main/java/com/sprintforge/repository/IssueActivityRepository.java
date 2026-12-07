package com.sprintforge.repository;
import com.sprintforge.entity.IssueActivity;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
public interface IssueActivityRepository extends JpaRepository<IssueActivity, Long> {
    List<IssueActivity> findAllByIssueIdOrderByCreatedAtDesc(Long issueId);
}
