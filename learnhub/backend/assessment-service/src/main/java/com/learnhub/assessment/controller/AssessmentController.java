package com.learnhub.assessment.controller;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.learnhub.assessment.entity.*;
import com.learnhub.assessment.repository.AssessmentRepositories.*;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.kafka.core.KafkaTemplate;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDateTime;
import java.util.*;

@RestController
@RequestMapping("/api")
@Tag(name = "Assessments", description = "Assignments, submissions, grading, quizzes, questions, and attempts")
public class AssessmentController {

    private final AssignmentRepository assignmentRepo;
    private final SubmissionRepository submissionRepo;
    private final QuizRepository quizRepo;
    private final QuestionRepository questionRepo;
    private final QuizAttemptRepository attemptRepo;
    private final KafkaTemplate<String, String> kafkaTemplate;
    private final ObjectMapper objectMapper = new ObjectMapper();

    public AssessmentController(AssignmentRepository assignmentRepo, SubmissionRepository submissionRepo,
                                QuizRepository quizRepo, QuestionRepository questionRepo,
                                QuizAttemptRepository attemptRepo, KafkaTemplate<String, String> kafkaTemplate) {
        this.assignmentRepo = assignmentRepo;
        this.submissionRepo = submissionRepo;
        this.quizRepo = quizRepo;
        this.questionRepo = questionRepo;
        this.attemptRepo = attemptRepo;
        this.kafkaTemplate = kafkaTemplate;
    }

    // ---- Assignments ----
    @GetMapping("/assignments")
    public ResponseEntity<List<Assignment>> listAssignments(@RequestParam(required = false) Long courseId) {
        return ResponseEntity.ok(courseId != null ? assignmentRepo.findByCourseIdOrderByCreatedAtDesc(courseId) : assignmentRepo.findAll());
    }

    @PostMapping("/assignments")
    public ResponseEntity<Assignment> createAssignment(@RequestBody Assignment a) {
        Assignment saved = assignmentRepo.save(a);
        notifyKafka(a.getCreatedBy() != null ? a.getCreatedBy() : 1L, "New Assignment Posted", saved.getTitle() + " has been added.", "ASSIGNMENT");
        return ResponseEntity.status(HttpStatus.CREATED).body(saved);
    }

    @DeleteMapping("/assignments/{id}")
    public ResponseEntity<Map<String, String>> deleteAssignment(@PathVariable Long id) {
        assignmentRepo.deleteById(id);
        return ResponseEntity.ok(Map.of("message", "Assignment deleted"));
    }

    // ---- Submissions ----
    @GetMapping("/submissions")
    public ResponseEntity<List<AssignmentSubmission>> listSubmissions(
            @RequestParam(required = false) Long assignmentId,
            @RequestParam(required = false) Long studentId) {
        if (assignmentId != null) return ResponseEntity.ok(submissionRepo.findByAssignmentId(assignmentId));
        if (studentId != null) return ResponseEntity.ok(submissionRepo.findByStudentId(studentId));
        return ResponseEntity.ok(submissionRepo.findAll());
    }

    @PostMapping("/submissions")
    public ResponseEntity<AssignmentSubmission> submitAssignment(@RequestBody AssignmentSubmission req) {
        AssignmentSubmission sub = submissionRepo.findByAssignmentIdAndStudentId(req.getAssignmentId(), req.getStudentId())
                .orElseGet(AssignmentSubmission::new);
        sub.setAssignmentId(req.getAssignmentId());
        sub.setStudentId(req.getStudentId());
        sub.setStudentName(req.getStudentName());
        sub.setSubmissionText(req.getSubmissionText());
        sub.setFileName(req.getFileName());
        sub.setStatus("SUBMITTED");
        sub.setSubmittedAt(LocalDateTime.now());
        AssignmentSubmission saved = submissionRepo.save(sub);
        notifyKafka(saved.getStudentId(), "Assignment Submitted", "Submission received for assignment #" + saved.getAssignmentId(), "ASSIGNMENT");
        return ResponseEntity.status(HttpStatus.CREATED).body(saved);
    }

    @PutMapping("/submissions/{id}/grade")
    public ResponseEntity<AssignmentSubmission> gradeSubmission(@PathVariable Long id, @RequestBody Map<String, Object> body) {
        AssignmentSubmission sub = submissionRepo.findById(id).orElseThrow(() -> new IllegalArgumentException("Submission not found"));
        sub.setMarksObtained(Double.valueOf(String.valueOf(body.get("marksObtained"))));
        sub.setFeedback(String.valueOf(body.getOrDefault("feedback", "")));
        sub.setStatus("GRADED");
        sub.setGradedAt(LocalDateTime.now());
        AssignmentSubmission saved = submissionRepo.save(sub);
        notifyKafka(saved.getStudentId(), "Assignment Graded", "Your assignment #" + saved.getAssignmentId() + " received " + saved.getMarksObtained() + " marks.", "GRADE");
        return ResponseEntity.ok(saved);
    }

    // ---- Quizzes & Questions ----
    @GetMapping("/quizzes")
    public ResponseEntity<List<Quiz>> listQuizzes(@RequestParam(required = false) Long courseId) {
        return ResponseEntity.ok(courseId != null ? quizRepo.findByCourseIdOrderByCreatedAtDesc(courseId) : quizRepo.findAll());
    }

    @PostMapping("/quizzes")
    public ResponseEntity<Quiz> createQuiz(@RequestBody Quiz quiz) {
        return ResponseEntity.status(HttpStatus.CREATED).body(quizRepo.save(quiz));
    }

    @DeleteMapping("/quizzes/{id}")
    public ResponseEntity<Map<String, String>> deleteQuiz(@PathVariable Long id) {
        quizRepo.deleteById(id);
        return ResponseEntity.ok(Map.of("message", "Quiz deleted"));
    }

    @GetMapping("/questions")
    public ResponseEntity<List<Question>> listQuestions(@RequestParam Long quizId) {
        return ResponseEntity.ok(questionRepo.findByQuizId(quizId));
    }

    @PostMapping("/questions")
    public ResponseEntity<Question> addQuestion(@RequestBody Question q) {
        Question saved = questionRepo.save(q);
        quizRepo.findById(q.getQuizId()).ifPresent(quiz -> {
            int total = questionRepo.findByQuizId(quiz.getId()).stream().mapToInt(Question::getMarks).sum();
            quiz.setTotalMarks(total);
            quizRepo.save(quiz);
        });
        return ResponseEntity.status(HttpStatus.CREATED).body(saved);
    }

    @DeleteMapping("/questions/{id}")
    public ResponseEntity<Map<String, String>> deleteQuestion(@PathVariable Long id) {
        questionRepo.deleteById(id);
        return ResponseEntity.ok(Map.of("message", "Question deleted"));
    }

    // ---- Quiz Attempts & Auto-Grading ----
    @PostMapping("/quizzes/{quizId}/attempt")
    @Transactional
    @SuppressWarnings("unchecked")
    public ResponseEntity<QuizAttempt> attemptQuiz(@PathVariable Long quizId, @RequestBody Map<String, Object> body) {
        Quiz quiz = quizRepo.findById(quizId).orElseThrow(() -> new IllegalArgumentException("Quiz not found"));
        List<Question> questions = questionRepo.findByQuizId(quizId);
        Long studentId = Long.valueOf(String.valueOf(body.get("studentId")));
        String studentName = String.valueOf(body.getOrDefault("studentName", "Student"));
        Map<String, String> answers = (Map<String, String>) body.getOrDefault("answers", Map.of());

        double score = 0;
        double total = 0;
        for (Question q : questions) {
            total += q.getMarks();
            String selected = answers.get(String.valueOf(q.getId()));
            if (selected != null && selected.equalsIgnoreCase(q.getCorrectOption())) {
                score += q.getMarks();
            }
        }
        if (total == 0) total = quiz.getTotalMarks() > 0 ? quiz.getTotalMarks() : 100;
        double percentage = Math.round((score * 100.0 / total) * 10.0) / 10.0;
        boolean passed = percentage >= quiz.getPassingMarks();

        QuizAttempt attempt = new QuizAttempt();
        attempt.setQuizId(quizId);
        attempt.setStudentId(studentId);
        attempt.setStudentName(studentName);
        attempt.setScore(score);
        attempt.setTotalMarks(total);
        attempt.setPercentage(percentage);
        attempt.setPassed(passed);
        try { attempt.setAnswersJson(objectMapper.writeValueAsString(answers)); } catch (Exception ignored) {}

        QuizAttempt saved = attemptRepo.save(attempt);
        notifyKafka(studentId, "Quiz Result: " + quiz.getTitle(),
                "You scored " + percentage + "% (" + (passed ? "PASSED" : "NEEDS RETRY") + ").", "QUIZ");
        return ResponseEntity.status(HttpStatus.CREATED).body(saved);
    }

    @GetMapping("/quiz-attempts")
    public ResponseEntity<List<QuizAttempt>> listAttempts(
            @RequestParam(required = false) Long studentId,
            @RequestParam(required = false) Long quizId) {
        if (studentId != null) return ResponseEntity.ok(attemptRepo.findByStudentIdOrderByAttemptedAtDesc(studentId));
        if (quizId != null) return ResponseEntity.ok(attemptRepo.findByQuizIdOrderByAttemptedAtDesc(quizId));
        return ResponseEntity.ok(attemptRepo.findAll());
    }

    private void notifyKafka(Long userId, String title, String msg, String type) {
        try {
            String json = String.format("{\"userId\":%d,\"title\":\"%s\",\"message\":\"%s\",\"type\":\"%s\"}",
                    userId, title.replace("\"", ""), msg.replace("\"", ""), type);
            kafkaTemplate.send("learnhub-notifications", json);
        } catch (Exception ignored) {}
    }
}
