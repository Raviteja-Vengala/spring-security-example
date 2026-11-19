package com.example.enroll.enrollment;

import com.example.enroll.course.CourseRepository;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

@RestController
public class EnrollmentController {

    private final EnrollmentRepository enrollments;
    private final CourseRepository courses;

    public EnrollmentController(EnrollmentRepository enrollments, CourseRepository courses) {
        this.enrollments = enrollments;
        this.courses = courses;
    }

    @PostMapping("/api/courses/{id}/enrollments")
    @PreAuthorize("hasRole('STUDENT')")
    @ResponseStatus(HttpStatus.CREATED)
    public Enrollment enroll(@PathVariable Long id, Authentication authentication) {
        requireCourse(id);
        if (enrollments.findByCourseIdAndStudent(id, authentication.getName()).isPresent()) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Already enrolled");
        }
        return enrollments.save(new Enrollment(id, authentication.getName()));
    }

    @DeleteMapping("/api/courses/{id}/enrollments/me")
    @PreAuthorize("hasRole('STUDENT')")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @Transactional
    public void drop(@PathVariable Long id, Authentication authentication) {
        Enrollment enrollment = enrollments.findByCourseIdAndStudent(id, authentication.getName())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Not enrolled"));
        enrollments.delete(enrollment);
    }

    @GetMapping("/api/me/enrollments")
    @PreAuthorize("hasRole('STUDENT')")
    public List<Enrollment> mine(Authentication authentication) {
        return enrollments.findByStudent(authentication.getName());
    }

    @GetMapping("/api/courses/{id}/enrollments")
    @PreAuthorize("hasRole('ADMIN') or (hasRole('INSTRUCTOR') and @courseSecurity.isOwner(#id, authentication))")
    public List<Enrollment> roster(@PathVariable Long id) {
        requireCourse(id);
        return enrollments.findByCourseId(id);
    }

    private void requireCourse(Long id) {
        if (!courses.existsById(id)) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Course not found");
        }
    }
}
