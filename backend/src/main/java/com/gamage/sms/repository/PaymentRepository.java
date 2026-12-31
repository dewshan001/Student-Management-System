package com.gamage.sms.repository;

import com.gamage.sms.entity.Payment;
import com.gamage.sms.entity.PaymentStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.math.BigDecimal;
import java.util.Collection;
import java.util.List;

public interface PaymentRepository extends JpaRepository<Payment, Long> {

    boolean existsByTransactionReference(String transactionReference);

    @Query("SELECT p FROM Payment p JOIN FETCH p.student JOIN FETCH p.course ORDER BY p.paidAt DESC, p.id DESC")
    List<Payment> findAllWithDetails();

    @Query("SELECT p FROM Payment p JOIN FETCH p.student JOIN FETCH p.course WHERE p.student.id = :studentId ORDER BY p.paidAt DESC, p.id DESC")
    List<Payment> findByStudentIdWithDetails(@Param("studentId") Long studentId);

    @Query("SELECT p FROM Payment p JOIN FETCH p.student JOIN FETCH p.course WHERE p.course.id = :courseId ORDER BY p.paidAt DESC, p.id DESC")
    List<Payment> findByCourseIdWithDetails(@Param("courseId") Long courseId);

    @Query("SELECT p FROM Payment p JOIN FETCH p.student JOIN FETCH p.course WHERE p.student.id = :studentId AND p.course.id = :courseId ORDER BY p.paidAt DESC, p.id DESC")
    List<Payment> findByStudentIdAndCourseIdWithDetails(@Param("studentId") Long studentId, @Param("courseId") Long courseId);

    @Query("SELECT p FROM Payment p JOIN FETCH p.student JOIN FETCH p.course WHERE p.course.id IN :courseIds ORDER BY p.paidAt DESC, p.id DESC")
    List<Payment> findByCourseIdInWithDetails(@Param("courseIds") Collection<Long> courseIds);

    @Query("SELECT p FROM Payment p JOIN FETCH p.student JOIN FETCH p.course WHERE p.student.id = :studentId AND p.course.id IN :courseIds ORDER BY p.paidAt DESC, p.id DESC")
    List<Payment> findByStudentIdAndCourseIdInWithDetails(@Param("studentId") Long studentId, @Param("courseIds") Collection<Long> courseIds);

    @Query("SELECT p FROM Payment p JOIN FETCH p.student JOIN FETCH p.course c LEFT JOIN c.instructorUser iu WHERE iu.id = :instructorId OR LOWER(c.instructorName) = LOWER(:instructorName) ORDER BY p.paidAt DESC, p.id DESC")
    List<Payment> findByInstructorWithDetails(@Param("instructorId") Long instructorId, @Param("instructorName") String instructorName);

    @Query("SELECT p FROM Payment p JOIN FETCH p.student JOIN FETCH p.course c LEFT JOIN c.instructorUser iu WHERE (iu.id = :instructorId OR LOWER(c.instructorName) = LOWER(:instructorName)) AND p.student.id = :studentId ORDER BY p.paidAt DESC, p.id DESC")
    List<Payment> findByInstructorAndStudentIdWithDetails(
            @Param("instructorId") Long instructorId,
            @Param("instructorName") String instructorName,
            @Param("studentId") Long studentId
    );

    @Query("SELECT p FROM Payment p JOIN FETCH p.student JOIN FETCH p.course c LEFT JOIN c.instructorUser iu WHERE (iu.id = :instructorId OR LOWER(c.instructorName) = LOWER(:instructorName)) AND c.id = :courseId ORDER BY p.paidAt DESC, p.id DESC")
    List<Payment> findByInstructorAndCourseIdWithDetails(
            @Param("instructorId") Long instructorId,
            @Param("instructorName") String instructorName,
            @Param("courseId") Long courseId
    );

    @Query("SELECT p FROM Payment p JOIN FETCH p.student JOIN FETCH p.course c LEFT JOIN c.instructorUser iu WHERE (iu.id = :instructorId OR LOWER(c.instructorName) = LOWER(:instructorName)) AND p.student.id = :studentId AND c.id = :courseId ORDER BY p.paidAt DESC, p.id DESC")
    List<Payment> findByInstructorAndStudentIdAndCourseIdWithDetails(
            @Param("instructorId") Long instructorId,
            @Param("instructorName") String instructorName,
            @Param("studentId") Long studentId,
            @Param("courseId") Long courseId
    );

    @Query("SELECT COALESCE(SUM(p.amount), 0) FROM Payment p WHERE p.status = :status")
    BigDecimal sumAmountByStatus(@Param("status") PaymentStatus status);

    long countByStatus(PaymentStatus status);

    @Query("SELECT COALESCE(SUM(p.amount), 0), COUNT(p) FROM Payment p WHERE p.status = :status")
    List<Object[]> summarizeByStatus(@Param("status") PaymentStatus status);

    @Query("SELECT COALESCE(SUM(p.amount), 0) FROM Payment p WHERE p.status = :status AND p.course.id IN :courseIds")
    BigDecimal sumAmountByStatusAndCourseIdIn(@Param("status") PaymentStatus status, @Param("courseIds") Collection<Long> courseIds);

    long countByStatusAndCourseIdIn(PaymentStatus status, Collection<Long> courseIds);

    @Query("SELECT COALESCE(SUM(p.amount), 0), COUNT(p) FROM Payment p WHERE p.status = :status AND p.course.id IN :courseIds")
    List<Object[]> summarizeByStatusAndCourseIdIn(@Param("status") PaymentStatus status, @Param("courseIds") Collection<Long> courseIds);

    void deleteByStudentId(Long studentId);

    void deleteByCourseId(Long courseId);
}
