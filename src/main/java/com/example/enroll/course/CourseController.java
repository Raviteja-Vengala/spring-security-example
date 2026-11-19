package com.example.enroll.course;

import jakarta.validation.Valid;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/courses")
public class CourseController {

    private static final String ADMIN_OR_OWNER =
            "hasRole('ADMIN') or (hasRole('INSTRUCTOR') "
                    + "and @courseSecurity.isOwner(#id, authentication))";

    private final CourseService courses;

    public CourseController(CourseService courses) {
        this.courses = courses;
    }

    @GetMapping
    public List<Course> list() {
        return courses.findAll();
    }

    @GetMapping("/{id}")
    public Course get(@PathVariable Long id) {
        return courses.get(id);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public Course create(@Valid @RequestBody CourseRequest request, Authentication authentication) {
        return courses.create(request.title(), authentication.getName());
    }

    @PutMapping("/{id}")
    @PreAuthorize(ADMIN_OR_OWNER)
    public Course update(@PathVariable Long id,
            @Valid @RequestBody CourseRequest request) {
        return courses.rename(id, request.title());
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@PathVariable Long id) {
        courses.delete(id);
    }
}
