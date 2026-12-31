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

    boolean existsByStudentIdAndCourseIdIn(Long studentId, Collection<Long> courseIds);

    long countByStudentIdAndStatusNot(Long studentId, EnrollmentStatus status);

    long countByStudentIdAndCourseIdInAndStatusNot(Long studentId, Collection<Long> courseIds, EnrollmentStatus status);

    long countByCourseIdAndStatusNot(Long courseId, EnrollmentStatus status);

    @Query("""
            SELECT COUNT(CASE WHEN e.student.id = :studentId THEN 1 ELSE NULL END),
                   COUNT(CASE WHEN e.status <> :droppedStatus THEN 1 ELSE NULL END)
            FROM Enrollment e
            WHERE e.course.id = :courseId
            """)
    List<Object[]> checkEnrollmentAndCourseOccupancy(
            @Param("studentId") Long studentId,
            @Param("courseId") Long courseId,
            @Param("droppedStatus") EnrollmentStatus droppedStatus
    );

    @Query("SELECT e.course.id, e.status, e.paymentStatus FROM Enrollment e WHERE e.student.id = :studentId")
    List<Object[]> findStudentCourseStatuses(@Param("studentId") Long studentId);

    @Query("SELECT e FROM Enrollment e JOIN FETCH e.student WHERE e.course.id IN :courseIds ORDER BY e.enrolledAt DESC, e.id DESC")
    List<Enrollment> findByCourseIdInWithStudent(@Param("courseIds") Collection<Long> courseIds);

    @Query("SELECT e FROM Enrollment e JOIN FETCH e.student JOIN FETCH e.course c LEFT JOIN FETCH c.instructorUser iu LEFT JOIN FETCH e.payment WHERE iu.id = :instructorId OR LOWER(c.instructorName) = LOWER(:instructorName) ORDER BY e.enrolledAt DESC, e.id DESC")
    List<Enrollment> findByInstructorWithDetails(@Param("instructorId") Long instructorId, @Param("instructorName") String instructorName);

    @Query("SELECT e FROM Enrollment e JOIN FETCH e.student JOIN FETCH e.course c LEFT JOIN FETCH c.instructorUser iu LEFT JOIN FETCH e.payment WHERE (iu.id = :instructorId OR LOWER(c.instructorName) = LOWER(:instructorName)) AND e.student.id = :studentId ORDER BY e.enrolledAt DESC, e.id DESC")
    List<Enrollment> findByInstructorAndStudentIdWithDetails(
            @Param("instructorId") Long instructorId,
            @Param("instructorName") String instructorName,
            @Param("studentId") Long studentId
    );

    @Query("SELECT e FROM Enrollment e JOIN FETCH e.student JOIN FETCH e.course c LEFT JOIN FETCH c.instructorUser iu LEFT JOIN FETCH e.payment WHERE (iu.id = :instructorId OR LOWER(c.instructorName) = LOWER(:instructorName)) AND c.id = :courseId ORDER BY e.enrolledAt DESC, e.id DESC")
    List<Enrollment> findByInstructorAndCourseIdWithDetails(
            @Param("instructorId") Long instructorId,
            @Param("instructorName") String instructorName,
            @Param("courseId") Long courseId
    );

    @Query("SELECT e FROM Enrollment e JOIN FETCH e.student JOIN FETCH e.course c LEFT JOIN FETCH c.instructorUser iu LEFT JOIN FETCH e.payment WHERE (iu.id = :instructorId OR LOWER(c.instructorName) = LOWER(:instructorName)) AND e.student.id = :studentId AND c.id = :courseId ORDER BY e.enrolledAt DESC, e.id DESC")
    List<Enrollment> findByInstructorAndStudentIdAndCourseIdWithDetails(
            @Param("instructorId") Long instructorId,
            @Param("instructorName") String instructorName,
            @Param("studentId") Long studentId,
            @Param("courseId") Long courseId
    );

    @Query("SELECT e FROM Enrollment e JOIN FETCH e.student JOIN FETCH e.course c LEFT JOIN FETCH c.instructorUser LEFT JOIN FETCH e.payment WHERE e.id = :id")
    Optional<Enrollment> findByIdWithDetails(@Param("id") Long id);

    @Query("SELECT e FROM Enrollment e JOIN FETCH e.student JOIN FETCH e.course c LEFT JOIN FETCH c.instructorUser LEFT JOIN FETCH e.payment ORDER BY e.enrolledAt DESC, e.id DESC")
    List<Enrollment> findAllWithDetails();

    @Query("SELECT e FROM Enrollment e JOIN FETCH e.student JOIN FETCH e.course c LEFT JOIN FETCH c.instructorUser LEFT JOIN FETCH e.payment WHERE e.student.id = :studentId ORDER BY e.enrolledAt DESC, e.id DESC")
    List<Enrollment> findByStudentIdWithDetails(@Param("studentId") Long studentId);

    @Query("SELECT e FROM Enrollment e JOIN FETCH e.student JOIN FETCH e.course c LEFT JOIN FETCH c.instructorUser LEFT JOIN FETCH e.payment WHERE e.course.id = :courseId ORDER BY e.enrolledAt DESC, e.id DESC")
    List<Enrollment> findByCourseIdWithDetails(@Param("courseId") Long courseId);

    @Query("SELECT e FROM Enrollment e JOIN FETCH e.student JOIN FETCH e.course c LEFT JOIN FETCH c.instructorUser LEFT JOIN FETCH e.payment WHERE e.student.id = :studentId AND e.course.id = :courseId ORDER BY e.enrolledAt DESC, e.id DESC")
    List<Enrollment> findByStudentIdAndCourseIdWithDetails(@Param("studentId") Long studentId, @Param("courseId") Long courseId);

    @Query("SELECT e FROM Enrollment e JOIN FETCH e.student JOIN FETCH e.course c LEFT JOIN FETCH c.instructorUser LEFT JOIN FETCH e.payment WHERE e.course.id IN :courseIds ORDER BY e.enrolledAt DESC, e.id DESC")
    List<Enrollment> findByCourseIdInWithDetails(@Param("courseIds") Collection<Long> courseIds);

    @Query("SELECT e FROM Enrollment e JOIN FETCH e.student JOIN FETCH e.course c LEFT JOIN FETCH c.instructorUser LEFT JOIN FETCH e.payment WHERE e.student.id = :studentId AND e.course.id IN :courseIds ORDER BY e.enrolledAt DESC, e.id DESC")
    List<Enrollment> findByStudentIdAndCourseIdInWithDetails(@Param("studentId") Long studentId, @Param("courseIds") Collection<Long> courseIds);

    @Query("SELECT DISTINCT e.student.id FROM Enrollment e WHERE e.course.id IN :courseIds")
    List<Long> findDistinctStudentIdsByCourseIdIn(@Param("courseIds") Collection<Long> courseIds);

    @Query("SELECT DISTINCT e.course.id FROM Enrollment e WHERE e.student.id = :studentId")
    List<Long> findDistinctCourseIdsByStudentId(@Param("studentId") Long studentId);

    @Query("SELECT e.student.id, COUNT(e) FROM Enrollment e WHERE e.student.id IN :studentIds AND e.status <> :excludedStatus GROUP BY e.student.id")
    List<Object[]> countActiveByStudentIds(@Param("studentIds") Collection<Long> studentIds, @Param("excludedStatus") EnrollmentStatus excludedStatus);

    @Query("SELECT e.student.id, COUNT(e) FROM Enrollment e WHERE e.student.id IN :studentIds AND e.course.id IN :courseIds AND e.status <> :excludedStatus GROUP BY e.student.id")
    List<Object[]> countActiveByStudentIdsAndCourseIds(
            @Param("studentIds") Collection<Long> studentIds,
            @Param("courseIds") Collection<Long> courseIds,
            @Param("excludedStatus") EnrollmentStatus excludedStatus
    );

    @Query("SELECT e.course.id, COUNT(e) FROM Enrollment e WHERE e.course.id IN :courseIds AND e.status <> :excludedStatus GROUP BY e.course.id")
    List<Object[]> countActiveByCourseIds(@Param("courseIds") Collection<Long> courseIds, @Param("excludedStatus") EnrollmentStatus excludedStatus);

    @Query("SELECT e.course.id, COUNT(e) FROM Enrollment e WHERE e.status <> :excludedStatus GROUP BY e.course.id")
    List<Object[]> countActiveGroupedByCourse(@Param("excludedStatus") EnrollmentStatus excludedStatus);

    void deleteByStudentId(Long studentId);

    void deleteByCourseId(Long courseId);
}
