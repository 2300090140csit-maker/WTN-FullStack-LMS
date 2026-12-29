package com.learnhub.assessment.repository;

import com.learnhub.assessment.entity.*;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;

public interface AssessmentRepositories {
    interface AssignmentRepository extends JpaRepository<Assignment, Long> {
        List<Assignment> findByCourseIdOrderByCreatedAtDesc(Long courseId);
    }
    interface SubmissionRepository extends JpaRepository<AssignmentSubmission, Long> {
        List<AssignmentSubmission> findByAssignmentId(Long assignmentId);
        List<AssignmentSubmission> findByStudentId(Long studentId);
        Optional<AssignmentSubmission> findByAssignmentIdAndStudentId(Long assignmentId, Long studentId);
    }
    interface QuizRepository extends JpaRepository<Quiz, Long> {
        List<Quiz> findByCourseIdOrderByCreatedAtDesc(Long courseId);
    }
    interface QuestionRepository extends JpaRepository<Question, Long> {
        List<Question> findByQuizId(Long quizId);
    }
    interface QuizAttemptRepository extends JpaRepository<QuizAttempt, Long> {
        List<QuizAttempt> findByStudentIdOrderByAttemptedAtDesc(Long studentId);
        List<QuizAttempt> findByQuizIdOrderByAttemptedAtDesc(Long quizId);
    }
}
