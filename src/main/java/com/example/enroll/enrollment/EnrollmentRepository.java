package com.example.enroll.enrollment;

import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface EnrollmentRepository extends JpaRepository<Enrollment, Long> {

    List<Enrollment> findByCourseId(Long courseId);

    List<Enrollment> findByStudent(String student);

    Optional<Enrollment> findByCourseIdAndStudent(Long courseId, String student);

    void deleteByCourseId(Long courseId);
}
