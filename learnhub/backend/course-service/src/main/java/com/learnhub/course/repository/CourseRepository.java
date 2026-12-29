package com.learnhub.course.repository;

import com.learnhub.course.entity.Course;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface CourseRepository extends JpaRepository<Course, Long> {
    List<Course> findByInstructorId(Long instructorId);
    List<Course> findByTitleContainingIgnoreCaseOrCourseCodeContainingIgnoreCase(String title, String code);
    List<Course> findByCategoryIgnoreCase(String category);
    boolean existsByCourseCode(String courseCode);
}
