package com.sprintforge.repository;
import com.sprintforge.entity.RootAuditEvent;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
public interface RootAuditRepository extends JpaRepository<RootAuditEvent, Long> { List<RootAuditEvent> findTop200ByOrderByCreatedAtDesc(); }
