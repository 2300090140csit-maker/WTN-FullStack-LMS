package com.learnhub.enrollment.controller;

import com.learnhub.enrollment.entity.Enrollment;
import com.learnhub.enrollment.entity.StudentProgress;
import com.learnhub.enrollment.repository.EnrollmentRepository;
import com.learnhub.enrollment.repository.StudentProgressRepository;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.kafka.core.KafkaTemplate;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDateTime;
import java.util.*;

@RestController
@RequestMapping("/api")
@Tag(name = "Enrollments & Progress", description = "Course enrollment, status, and lesson progress tracking")
public class EnrollmentController {

    private final EnrollmentRepository enrollmentRepo;
    private final StudentProgressRepository progressRepo;
    private final JdbcTemplate jdbcTemplate;
    private final KafkaTemplate<String, String> kafkaTemplate;

    public EnrollmentController(EnrollmentRepository enrollmentRepo, StudentProgressRepository progressRepo,
                                JdbcTemplate jdbcTemplate, KafkaTemplate<String, String> kafkaTemplate) {
        this.enrollmentRepo = enrollmentRepo;
        this.progressRepo = progressRepo;
        this.jdbcTemplate = jdbcTemplate;
        this.kafkaTemplate = kafkaTemplate;
    }

    @GetMapping("/enrollments")
    public ResponseEntity<List<Enrollment>> list(
            @RequestParam(required = false) Long studentId,
            @RequestParam(required = false) Long courseId) {
        if (studentId != null && courseId != null) {
            return ResponseEntity.ok(enrollmentRepo.findByStudentIdAndCourseId(studentId, courseId)
                    .map(List::of).orElse(List.of()));
        }
        if (studentId != null) return ResponseEntity.ok(enrollmentRepo.findByStudentIdOrderByLastAccessedAtDesc(studentId));
        if (courseId != null) return ResponseEntity.ok(enrollmentRepo.findByCourseId(courseId));
        return ResponseEntity.ok(enrollmentRepo.findAll());
    }

    @PostMapping("/enrollments")
    @Transactional
    public ResponseEntity<Enrollment> enroll(@RequestBody Map<String, Object> body) {
        Long studentId = Long.valueOf(String.valueOf(body.get("studentId")));
        Long courseId = Long.valueOf(String.valueOf(body.get("courseId")));

        Optional<Enrollment> existing = enrollmentRepo.findByStudentIdAndCourseId(studentId, courseId);
        if (existing.isPresent()) {
            return ResponseEntity.ok(existing.get());
        }

        Enrollment e = new Enrollment();
        e.setStudentId(studentId);
        e.setCourseId(courseId);
        e.setStatus("ACTIVE");
        e.setProgressPercent(0.0);
        Enrollment saved = enrollmentRepo.save(e);

        try {
            String payload = String.format(
                    "{\"userId\":%d,\"title\":\"Course Enrollment Confirmed\",\"message\":\"You have successfully enrolled in course #%d.\",\"type\":\"ENROLLMENT\"}",
                    studentId, courseId);
            kafkaTemplate.send("learnhub-notifications", payload);
        } catch (Exception ignored) {}

        return ResponseEntity.status(HttpStatus.CREATED).body(saved);
    }

    @PatchMapping("/enrollments/{id}/access")
    public ResponseEntity<Enrollment> markAccessed(@PathVariable Long id) {
        Enrollment e = enrollmentRepo.findById(id).orElseThrow(() -> new IllegalArgumentException("Enrollment not found"));
        e.setLastAccessedAt(LocalDateTime.now());
        return ResponseEntity.ok(enrollmentRepo.save(e));
    }

    @PatchMapping("/enrollments/{id}/status")
    public ResponseEntity<Enrollment> updateStatus(@PathVariable Long id, @RequestBody Map<String, String> body) {
        Enrollment e = enrollmentRepo.findById(id).orElseThrow(() -> new IllegalArgumentException("Enrollment not found"));
        String status = body.getOrDefault("status", "ACTIVE");
        e.setStatus(status);
        if ("COMPLETED".equalsIgnoreCase(status)) {
            e.setCompletedAt(LocalDateTime.now());
            e.setProgressPercent(100.0);
        }
        return ResponseEntity.ok(enrollmentRepo.save(e));
    }

    @DeleteMapping("/enrollments/{id}")
    public ResponseEntity<Map<String, String>> unenroll(@PathVariable Long id) {
        enrollmentRepo.deleteById(id);
        return ResponseEntity.ok(Map.of("message", "Enrollment removed"));
    }

    @GetMapping("/enrollments/stats")
    public ResponseEntity<Map<String, Object>> stats() {
        return ResponseEntity.ok(Map.of(
                "totalEnrollments", enrollmentRepo.count(),
                "activeEnrollments", enrollmentRepo.countByStatus("ACTIVE"),
                "completedEnrollments", enrollmentRepo.countByStatus("COMPLETED")
        ));
    }

    @GetMapping("/progress")
    public ResponseEntity<List<StudentProgress>> getProgress(
            @RequestParam Long studentId,
            @RequestParam(required = false) Long courseId) {
        return ResponseEntity.ok(courseId != null
                ? progressRepo.findByStudentIdAndCourseId(studentId, courseId)
                : progressRepo.findByStudentId(studentId));
    }

    @PostMapping("/progress/complete")
    @Transactional
    public ResponseEntity<Map<String, Object>> completeLesson(@RequestBody Map<String, Object> body) {
        Long studentId = Long.valueOf(String.valueOf(body.get("studentId")));
        Long courseId = Long.valueOf(String.valueOf(body.get("courseId")));
        Long contentId = Long.valueOf(String.valueOf(body.get("contentId")));

        StudentProgress sp = progressRepo.findByStudentIdAndContentId(studentId, contentId)
                .orElseGet(() -> {
                    StudentProgress p = new StudentProgress();
                    p.setStudentId(studentId);
                    p.setCourseId(courseId);
                    p.setContentId(contentId);
                    return p;
                });
        sp.setCompleted(true);
        sp.setCompletedAt(LocalDateTime.now());
        progressRepo.save(sp);

        double percent = recalculateProgress(studentId, courseId);
        return ResponseEntity.ok(Map.of("completed", true, "progressPercent", percent, "courseId", courseId));
    }

    private double recalculateProgress(Long studentId, Long courseId) {
        Integer totalContents = jdbcTemplate.queryForObject(
                "SELECT COUNT(*) FROM course_contents WHERE course_id = ?", Integer.class, courseId);
        long completed = progressRepo.countByStudentIdAndCourseIdAndCompletedTrue(studentId, courseId);
        double pct = (totalContents == null || totalContents == 0) ? 100.0 : Math.min(100.0, (completed * 100.0) / totalContents);
        pct = Math.round(pct * 10.0) / 10.0;

        double finalPct = pct;
        enrollmentRepo.findByStudentIdAndCourseId(studentId, courseId).ifPresent(e -> {
            e.setProgressPercent(finalPct);
            e.setLastAccessedAt(LocalDateTime.now());
            if (finalPct >= 100.0 && !"COMPLETED".equalsIgnoreCase(e.getStatus())) {
                e.setStatus("COMPLETED");
                e.setCompletedAt(LocalDateTime.now());
            }
            enrollmentRepo.save(e);
        });
        return finalPct;
    }
}
