package com.learnhub.course;

import com.learnhub.course.controller.CourseController;
import com.learnhub.course.entity.Course;
import com.learnhub.course.repository.CourseRepository;
import com.learnhub.course.repository.FeedbackRepository;
import org.junit.jupiter.api.Test;
import org.mockito.Mockito;
import org.springframework.kafka.core.KafkaTemplate;

import java.util.List;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.when;

class CourseControllerTest {
    @Test
    void createCoursePersistsAndReturnsCourse() {
        CourseRepository courseRepo = Mockito.mock(CourseRepository.class);
        FeedbackRepository fbRepo = Mockito.mock(FeedbackRepository.class);
        KafkaTemplate<String, String> kafka = Mockito.mock(KafkaTemplate.class);
        CourseController controller = new CourseController(courseRepo, fbRepo, kafka);

        Course c = new Course();
        c.setCourseCode("CS301");
        c.setTitle("Java Programming");
        c.setInstructorId(2L);

        when(courseRepo.existsByCourseCode("CS301")).thenReturn(false);
        when(courseRepo.save(any(Course.class))).thenAnswer(inv -> {
            Course saved = inv.getArgument(0);
            saved.setId(1L);
            return saved;
        });

        var res = controller.createCourse(c);
        assertEquals(201, res.getStatusCode().value());
        assertEquals("Java Programming", res.getBody().getTitle());
        assertNotNull(res.getBody().getBannerColor());
    }

    @Test
    void getCoursesSortsByTitle() {
        CourseRepository courseRepo = Mockito.mock(CourseRepository.class);
        FeedbackRepository fbRepo = Mockito.mock(FeedbackRepository.class);
        KafkaTemplate<String, String> kafka = Mockito.mock(KafkaTemplate.class);
        CourseController controller = new CourseController(courseRepo, fbRepo, kafka);

        Course a = new Course(); a.setTitle("Zebra");
        Course b = new Course(); b.setTitle("Alpha");
        when(courseRepo.findAll()).thenReturn(List.of(a, b));

        var res = controller.getCourses(null, null, null, "title");
        assertEquals("Alpha", res.getBody().get(0).getTitle());
    }
}
