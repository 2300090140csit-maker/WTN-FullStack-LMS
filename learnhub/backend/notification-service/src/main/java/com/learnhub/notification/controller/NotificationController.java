package com.learnhub.notification.controller;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.learnhub.notification.entity.Notification;
import com.learnhub.notification.repository.NotificationRepository;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.kafka.annotation.KafkaListener;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/notifications")
@Tag(name = "Notifications", description = "Kafka-driven and REST notification management")
public class NotificationController {
    private static final Logger log = LoggerFactory.getLogger(NotificationController.class);
    private final NotificationRepository repo;
    private final ObjectMapper mapper = new ObjectMapper();

    public NotificationController(NotificationRepository repo) {
        this.repo = repo;
    }

    @KafkaListener(topics = "learnhub-notifications", groupId = "learnhub-notification-group")
    public void consume(String message) {
        try {
            JsonNode node = mapper.readTree(message);
            Notification n = new Notification();
            n.setUserId(node.path("userId").asLong(1L));
            n.setTitle(node.path("title").asText("LearnHub Update"));
            n.setMessage(node.path("message").asText(message));
            n.setType(node.path("type").asText("GENERAL"));
            repo.save(n);
            log.info("Kafka notification saved for user {}", n.getUserId());
        } catch (Exception e) {
            log.error("Failed to process Kafka notification: {}", e.getMessage());
        }
    }

    @GetMapping
    public ResponseEntity<List<Notification>> list(@RequestParam Long userId) {
        return ResponseEntity.ok(repo.findByUserIdOrderByCreatedAtDesc(userId));
    }

    @GetMapping("/unread-count")
    public ResponseEntity<Map<String, Long>> unreadCount(@RequestParam Long userId) {
        return ResponseEntity.ok(Map.of("count", repo.countByUserIdAndIsReadFalse(userId)));
    }

    @PostMapping
    public ResponseEntity<Notification> create(@RequestBody Notification notification) {
        return ResponseEntity.status(HttpStatus.CREATED).body(repo.save(notification));
    }

    @PatchMapping("/{id}/read")
    public ResponseEntity<Notification> markRead(@PathVariable Long id) {
        Notification n = repo.findById(id).orElseThrow(() -> new IllegalArgumentException("Notification not found"));
        n.setIsRead(true);
        return ResponseEntity.ok(repo.save(n));
    }

    @PatchMapping("/read-all")
    public ResponseEntity<Map<String, String>> markAllRead(@RequestParam Long userId) {
        List<Notification> list = repo.findByUserIdOrderByCreatedAtDesc(userId);
        list.forEach(n -> n.setIsRead(true));
        repo.saveAll(list);
        return ResponseEntity.ok(Map.of("message", "All notifications marked as read"));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Map<String, String>> delete(@PathVariable Long id) {
        repo.deleteById(id);
        return ResponseEntity.ok(Map.of("message", "Notification deleted"));
    }
}
