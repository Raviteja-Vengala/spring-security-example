package com.example.enroll.course;

import com.example.enroll.enrollment.EnrollmentRepository;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

@Service
public class CourseService {

    private final CourseRepository courses;
    private final EnrollmentRepository enrollments;

    public CourseService(CourseRepository courses, EnrollmentRepository enrollments) {
        this.courses = courses;
        this.enrollments = enrollments;
    }

    public List<Course> findAll() {
        return courses.findAll();
    }

    public Course get(Long id) {
        return courses.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Course not found"));
    }

    public Course create(String title, String instructor) {
        return courses.save(new Course(title, instructor));
    }

    @Transactional
    public Course rename(Long id, String title) {
        Course course = get(id);
        course.setTitle(title);
        return course;
    }

    @Transactional
    public void delete(Long id) {
        Course course = get(id);
        enrollments.deleteByCourseId(id);
        courses.delete(course);
    }
}
