package com.learnhub.course.controller;

import com.learnhub.course.entity.Course;
import com.learnhub.course.entity.Feedback;
import com.learnhub.course.repository.CourseRepository;
import com.learnhub.course.repository.FeedbackRepository;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.kafka.core.KafkaTemplate;
import org.springframework.web.bind.annotation.*;

import java.util.*;

@RestController
@RequestMapping("/api")
@Tag(name = "Courses & Feedback", description = "Course CRUD, search, ratings, and feedback")
public class CourseController {

    private final CourseRepository courseRepository;
    private final FeedbackRepository feedbackRepository;
    private final KafkaTemplate<String, String> kafkaTemplate;

    private static final String[] PALETTE = {"#374348", "#8BC34A", "#A68A4A", "#E75B9B", "#6B6B6B", "#7A6A4F", "#A90000", "#5A6650"};
    private static final String[] PATTERNS = {"squares", "triangles", "hexagons", "diamonds", "circles", "grid"};

    public CourseController(CourseRepository courseRepository, FeedbackRepository feedbackRepository,
                            KafkaTemplate<String, String> kafkaTemplate) {
        this.courseRepository = courseRepository;
        this.feedbackRepository = feedbackRepository;
        this.kafkaTemplate = kafkaTemplate;
    }

    @GetMapping("/courses")
    public ResponseEntity<List<Course>> getCourses(
            @RequestParam(required = false) String search,
            @RequestParam(required = false) String category,
            @RequestParam(required = false) Long instructorId,
            @RequestParam(required = false, defaultValue = "title") String sort) {
        List<Course> list;
        if (instructorId != null) {
            list = courseRepository.findByInstructorId(instructorId);
        } else if (search != null && !search.isBlank()) {
            list = courseRepository.findByTitleContainingIgnoreCaseOrCourseCodeContainingIgnoreCase(search, search);
        } else if (category != null && !category.isBlank() && !category.equalsIgnoreCase("ALL")) {
            list = courseRepository.findByCategoryIgnoreCase(category);
        } else {
            list = courseRepository.findAll();
        }
        list = new ArrayList<>(list);
        if ("latest".equalsIgnoreCase(sort)) {
            list.sort(Comparator.comparing(Course::getCreatedAt, Comparator.nullsLast(Comparator.reverseOrder())));
        } else if ("code".equalsIgnoreCase(sort)) {
            list.sort(Comparator.comparing(Course::getCourseCode, Comparator.nullsLast(String::compareToIgnoreCase)));
        } else {
            list.sort(Comparator.comparing(Course::getTitle, Comparator.nullsLast(String::compareToIgnoreCase)));
        }
        return ResponseEntity.ok(list);
    }

    @GetMapping("/courses/{id}")
    public ResponseEntity<Map<String, Object>> getCourse(@PathVariable Long id) {
        Course c = courseRepository.findById(id).orElseThrow(() -> new IllegalArgumentException("Course not found: " + id));
        List<Feedback> fbs = feedbackRepository.findByCourseIdOrderByCreatedAtDesc(id);
        double avgRating = fbs.isEmpty() ? 0 : fbs.stream().mapToInt(Feedback::getRating).average().orElse(0);
        Map<String, Object> res = new LinkedHashMap<>();
        res.put("course", c);
        res.put("averageRating", Math.round(avgRating * 10.0) / 10.0);
        res.put("feedbackCount", fbs.size());
        return ResponseEntity.ok(res);
    }

    @PostMapping("/courses")
    public ResponseEntity<Course> createCourse(@Valid @RequestBody Course course) {
        if (course.getCourseCode() == null || course.getCourseCode().isBlank()) {
            course.setCourseCode("CS-" + (1000 + new Random().nextInt(8999)));
        }
        if (courseRepository.existsByCourseCode(course.getCourseCode())) {
            throw new IllegalArgumentException("Course code already exists: " + course.getCourseCode());
        }
        if (course.getBannerColor() == null || course.getBannerColor().isBlank()) {
            course.setBannerColor(PALETTE[new Random().nextInt(PALETTE.length)]);
        }
        if (course.getBannerPattern() == null || course.getBannerPattern().isBlank()) {
            course.setBannerPattern(PATTERNS[new Random().nextInt(PATTERNS.length)]);
        }
        Course saved = courseRepository.save(course);
        publishEvent("New Course Published", "Course " + saved.getTitle() + " (" + saved.getCourseCode() + ") is now available.", saved.getInstructorId(), "COURSE");
        return ResponseEntity.status(HttpStatus.CREATED).body(saved);
    }

    @PutMapping("/courses/{id}")
    public ResponseEntity<Course> updateCourse(@PathVariable Long id, @RequestBody Course updated) {
        Course c = courseRepository.findById(id).orElseThrow(() -> new IllegalArgumentException("Course not found: " + id));
        if (updated.getTitle() != null) c.setTitle(updated.getTitle());
        if (updated.getSubtitle() != null) c.setSubtitle(updated.getSubtitle());
        if (updated.getDescription() != null) c.setDescription(updated.getDescription());
        if (updated.getCategory() != null) c.setCategory(updated.getCategory());
        if (updated.getAcademicTerm() != null) c.setAcademicTerm(updated.getAcademicTerm());
        if (updated.getYearLabel() != null) c.setYearLabel(updated.getYearLabel());
        if (updated.getPassingScore() != null) c.setPassingScore(updated.getPassingScore());
        if (updated.getPublished() != null) c.setPublished(updated.getPublished());
        if (updated.getBannerColor() != null) c.setBannerColor(updated.getBannerColor());
        if (updated.getBannerPattern() != null) c.setBannerPattern(updated.getBannerPattern());
        return ResponseEntity.ok(courseRepository.save(c));
    }

    @DeleteMapping("/courses/{id}")
    public ResponseEntity<Map<String, String>> deleteCourse(@PathVariable Long id) {
        courseRepository.deleteById(id);
        return ResponseEntity.ok(Map.of("message", "Course deleted successfully"));
    }

    @GetMapping("/courses/stats")
    public ResponseEntity<Map<String, Object>> stats() {
        List<Course> all = courseRepository.findAll();
        long published = all.stream().filter(c -> Boolean.TRUE.equals(c.getPublished())).count();
        return ResponseEntity.ok(Map.of("totalCourses", all.size(), "publishedCourses", published, "totalFeedbacks", feedbackRepository.count()));
    }

    @GetMapping("/feedback")
    public ResponseEntity<List<Feedback>> getFeedback(@RequestParam(required = false) Long courseId) {
        return ResponseEntity.ok(courseId != null
                ? feedbackRepository.findByCourseIdOrderByCreatedAtDesc(courseId)
                : feedbackRepository.findAllByOrderByCreatedAtDesc());
    }

    @PostMapping("/feedback")
    public ResponseEntity<Feedback> addFeedback(@RequestBody Feedback feedback) {
        if (feedback.getRating() == null || feedback.getRating() < 1 || feedback.getRating() > 5) {
            throw new IllegalArgumentException("Rating must be between 1 and 5");
        }
        return ResponseEntity.status(HttpStatus.CREATED).body(feedbackRepository.save(feedback));
    }

    private void publishEvent(String title, String message, Long userId, String type) {
        try {
            String json = String.format("{\"userId\":%d,\"title\":\"%s\",\"message\":\"%s\",\"type\":\"%s\"}",
                    userId != null ? userId : 1L, title, message.replace("\"", ""), type);
            kafkaTemplate.send("learnhub-notifications", json);
        } catch (Exception ignored) {}
    }

    @ExceptionHandler(IllegalArgumentException.class)
    public ResponseEntity<Map<String, String>> handleError(IllegalArgumentException ex) {
        return ResponseEntity.badRequest().body(Map.of("message", ex.getMessage()));
    }
}
