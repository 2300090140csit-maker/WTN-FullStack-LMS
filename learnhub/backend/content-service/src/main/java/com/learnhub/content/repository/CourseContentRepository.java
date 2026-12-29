package com.learnhub.content.repository;

import com.learnhub.content.entity.CourseContent;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface CourseContentRepository extends JpaRepository<CourseContent, Long> {
    List<CourseContent> findByCourseIdOrderBySequenceOrderAscCreatedAtAsc(Long courseId);
}
