package com.learnhub.enrollment.repository;

import com.learnhub.enrollment.entity.StudentProgress;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;

public interface StudentProgressRepository extends JpaRepository<StudentProgress, Long> {
    List<StudentProgress> findByStudentIdAndCourseId(Long studentId, Long courseId);
    List<StudentProgress> findByStudentId(Long studentId);
    Optional<StudentProgress> findByStudentIdAndContentId(Long studentId, Long contentId);
    long countByStudentIdAndCourseIdAndCompletedTrue(Long studentId, Long courseId);
}
