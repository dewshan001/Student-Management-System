package com.gamage.sms.repository;

import com.gamage.sms.entity.Enrollment;
import com.gamage.sms.entity.EnrollmentStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Collection;
import java.util.List;
import java.util.Optional;

public interface EnrollmentRepository extends JpaRepository<Enrollment, Long> {

    boolean existsByStudentIdAndCourseId(Long studentId, Long courseId);

    long countByStudentIdAndStatusNot(Long studentId, EnrollmentStatus status);

    long countByCourseIdAndStatusNot(Long courseId, EnrollmentStatus status);

    @Query("SELECT e FROM Enrollment e JOIN FETCH e.student JOIN FETCH e.course WHERE e.id = :id")
    Optional<Enrollment> findByIdWithDetails(@Param("id") Long id);

    @Query("SELECT e FROM Enrollment e JOIN FETCH e.student JOIN FETCH e.course ORDER BY e.enrolledAt DESC, e.id DESC")
    List<Enrollment> findAllWithDetails();

    @Query("SELECT e FROM Enrollment e JOIN FETCH e.student JOIN FETCH e.course WHERE e.student.id = :studentId ORDER BY e.enrolledAt DESC, e.id DESC")
    List<Enrollment> findByStudentIdWithDetails(@Param("studentId") Long studentId);

    @Query("SELECT e FROM Enrollment e JOIN FETCH e.student JOIN FETCH e.course WHERE e.course.id = :courseId ORDER BY e.enrolledAt DESC, e.id DESC")
    List<Enrollment> findByCourseIdWithDetails(@Param("courseId") Long courseId);

    @Query("SELECT e FROM Enrollment e JOIN FETCH e.student JOIN FETCH e.course WHERE e.student.id = :studentId AND e.course.id = :courseId ORDER BY e.enrolledAt DESC, e.id DESC")
    List<Enrollment> findByStudentIdAndCourseIdWithDetails(@Param("studentId") Long studentId, @Param("courseId") Long courseId);

    @Query("SELECT e.student.id, COUNT(e) FROM Enrollment e WHERE e.student.id IN :studentIds AND e.status <> :excludedStatus GROUP BY e.student.id")
    List<Object[]> countActiveByStudentIds(@Param("studentIds") Collection<Long> studentIds, @Param("excludedStatus") EnrollmentStatus excludedStatus);

    @Query("SELECT e.course.id, COUNT(e) FROM Enrollment e WHERE e.course.id IN :courseIds AND e.status <> :excludedStatus GROUP BY e.course.id")
    List<Object[]> countActiveByCourseIds(@Param("courseIds") Collection<Long> courseIds, @Param("excludedStatus") EnrollmentStatus excludedStatus);

    @Query("SELECT e.course.id, COUNT(e) FROM Enrollment e WHERE e.status <> :excludedStatus GROUP BY e.course.id")
    List<Object[]> countActiveGroupedByCourse(@Param("excludedStatus") EnrollmentStatus excludedStatus);
}
