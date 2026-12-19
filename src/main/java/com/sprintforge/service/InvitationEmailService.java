package com.sprintforge.service;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;
import org.springframework.transaction.event.TransactionPhase;
import org.springframework.transaction.event.TransactionalEventListener;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.time.Duration;

@Component
public class InvitationEmailService {
    private static final Logger log = LoggerFactory.getLogger(InvitationEmailService.class);
    private final HttpClient http = HttpClient.newHttpClient();
    private final String apiKey;
    private final String from;
    private final String appUrl;

    public InvitationEmailService(
            @Value("${sprintforge.email.api-key:}") String apiKey,
            @Value("${sprintforge.email.from:}") String from,
            @Value("${sprintforge.app-url:http://localhost:5173}") String appUrl) {
        this.apiKey = apiKey;
        this.from = from;
        this.appUrl = appUrl.replaceAll("/$", "");
    }

    @TransactionalEventListener(phase = TransactionPhase.AFTER_COMMIT)
    public void sendInvitation(InvitationEmailRequested invitation) {
        if (apiKey.isBlank() || from.isBlank()) return;
        String scope = invitation.projectId() == null ? "a workspace" : "a project";
        String text = "You have been invited to join " + scope + " in SprintForge.\n\n"
                + "Sign in or create an account using this email address, then open "
                + appUrl + "/invitations to accept the invitation.\n\n"
                + "If you were not expecting this invitation, you can ignore this message.";
        try {
            String body = "{\"from\":" + quote(from)
                    + ",\"to\":[" + quote(invitation.email())
                    + "],\"subject\":\"You have a SprintForge invitation\",\"text\":" + quote(text) + "}";
            HttpRequest request = HttpRequest.newBuilder(URI.create("https://api.resend.com/emails"))
                    .timeout(Duration.ofSeconds(8))
                    .header("Authorization", "Bearer " + apiKey)
                    .header("Content-Type", "application/json")
                    .POST(HttpRequest.BodyPublishers.ofString(body, StandardCharsets.UTF_8))
                    .build();
            HttpResponse<Void> response = http.send(request, HttpResponse.BodyHandlers.discarding());
            if (response.statusCode() < 200 || response.statusCode() >= 300) {
                log.warn("Invitation email provider returned HTTP {}", response.statusCode());
            }
        } catch (Exception e) {
            log.warn("Could not send SprintForge invitation email", e);
        }
    }

    private String quote(String value) {
        StringBuilder escaped = new StringBuilder("\"");
        for (char character : value.toCharArray()) {
            switch (character) {
                case '"' -> escaped.append("\\\"");
                case '\\' -> escaped.append("\\\\");
                case '\n' -> escaped.append("\\n");
                case '\r' -> escaped.append("\\r");
                case '\t' -> escaped.append("\\t");
                default -> {
                    if (character < 0x20) escaped.append(String.format("\\u%04x", (int) character));
                    else escaped.append(character);
                }
            }
        }
        return escaped.append('"').toString();
    }
}
