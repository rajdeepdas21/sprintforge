package com.sprintforge.entity;
import jakarta.persistence.*;
import java.time.OffsetDateTime;
@Entity @Table(name="root_audit_log")
public class RootAuditEvent {
    @Id @GeneratedValue(strategy=GenerationType.IDENTITY) private Long id;
    @Column(name="actor_id", nullable=false) private Long actorId;
    @Column(nullable=false, length=10) private String method;
    @Column(nullable=false, length=500) private String route;
    @Column(name="status_code", nullable=false) private int statusCode;
    @Column(name="source_ip", length=64) private String sourceIp;
    @Column(name="created_at", nullable=false) private OffsetDateTime createdAt;
    @PrePersist void create() { createdAt=OffsetDateTime.now(); }
    public Long getId(){return id;} public Long getActorId(){return actorId;} public void setActorId(Long v){actorId=v;}
    public String getMethod(){return method;} public void setMethod(String v){method=v;} public String getRoute(){return route;} public void setRoute(String v){route=v;}
    public int getStatusCode(){return statusCode;} public void setStatusCode(int v){statusCode=v;} public String getSourceIp(){return sourceIp;} public void setSourceIp(String v){sourceIp=v;} public OffsetDateTime getCreatedAt(){return createdAt;}
}
