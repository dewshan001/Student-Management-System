-- ============================================================================
-- Student Management System - Idempotent Sample Seed Data (Supabase PostgreSQL)
-- Run after database/schema.sql. Safe to execute multiple times.
--
-- Demo Accounts:
--   Admin:      admin@sms.edu      / Admin@123      (ADMIN)
--   Instructor: instructor@sms.edu / Instructor@123 (INSTRUCTOR — Dr. Nimal Fernando)
--   Student:    student@sms.edu    / Student@123    (STUDENT    — Amal Silva / STU-2026-001)
-- ============================================================================

-- 1. Demo Users (BCrypt strength 10)
INSERT INTO users (full_name, email, password_hash, role, active)
VALUES
    ('System Administrator', 'admin@sms.edu', '$2a$10$pzSXL2kVBJq9u.JSCnzWN.vqoX2OiZEI8yAjG6e4XnHZLeUM8vAcq', 'ADMIN', TRUE),
    ('Dr. Nimal Fernando', 'instructor@sms.edu', '$2a$10$uRzlRTXlis.GtJP9WnvzVevbAesN1i04c7cR5ad8yUsvRU0Qe65mi', 'INSTRUCTOR', TRUE),
    ('Amal Silva', 'student@sms.edu', '$2a$10$IaT.IpO3XNO/EUBgtnZ5/.EQ73tP85pebjEnO1qML4.lyNYDTyATe', 'STUDENT', TRUE)
ON CONFLICT (email) DO NOTHING;

-- 2. Sample Students (8 realistic students; STU-2026-001 linked to student@sms.edu)
INSERT INTO students (student_code, first_name, last_name, email, phone, date_of_birth, address, enrollment_date, status, gpa, user_id)
VALUES
    ('STU-2026-001', 'Amal', 'Silva', 'amal.silva@student.edu', '+94 77 123 4567', '2003-05-14', '42 Galle Road, Colombo 03', '2026-01-15', 'ACTIVE', 3.78, (SELECT id FROM users WHERE email = 'student@sms.edu')),
    ('STU-2026-002', 'Nethmi', 'Perera', 'nethmi.perera@student.edu', '+94 71 234 5678', '2004-02-22', '18 Kandy Road, Peradeniya', '2026-01-16', 'ACTIVE', 3.92, NULL),
    ('STU-2026-003', 'Kavindu', 'Jayasinghe', 'kavindu.jayasinghe@student.edu', '+94 76 345 6789', '2002-11-09', '75 High Level Road, Nugegoda', '2026-01-18', 'ACTIVE', 3.45, NULL),
    ('STU-2026-004', 'Aisha', 'Rahman', 'aisha.rahman@student.edu', '+94 77 456 7890', '2003-08-03', '120 Duplication Road, Colombo 04', '2026-02-01', 'ACTIVE', 3.86, NULL),
    ('STU-2026-005', 'Tharindu', 'Bandara', 'tharindu.bandara@student.edu', '+94 70 567 8901', '2001-04-19', '9 Temple Street, Kandy', '2025-09-10', 'GRADUATED', 3.64, NULL),
    ('STU-2026-006', 'Dilini', 'Wickramasinghe', 'dilini.w@student.edu', '+94 77 678 9012', '2004-07-27', '54 Beach Road, Matara', '2026-02-10', 'ACTIVE', 3.51, NULL),
    ('STU-2026-007', 'Shehan', 'De Mel', 'shehan.demel@student.edu', '+94 75 789 0123', '2002-12-05', '31 Negombo Road, Wattala', '2026-02-14', 'INACTIVE', 2.95, NULL),
    ('STU-2026-008', 'Hasini', 'Gunawardena', 'hasini.g@student.edu', '+94 71 890 1234', '2003-03-30', '88 Main Street, Galle', '2026-03-01', 'ACTIVE', 3.71, NULL)
ON CONFLICT (student_code) DO NOTHING;

-- Ensure STU-2026-001 is linked to demo student@sms.edu on existing databases
UPDATE students
SET user_id = (SELECT id FROM users WHERE email = 'student@sms.edu')
WHERE student_code = 'STU-2026-001'
  AND user_id IS NULL
  AND NOT EXISTS (
      SELECT 1 FROM students s2
      WHERE s2.user_id = (SELECT id FROM users WHERE email = 'student@sms.edu')
  );

-- 3. Sample Courses (6 courses; CS101 & SE301 linked to instructor@sms.edu)
INSERT INTO courses (course_code, title, description, credits, department, instructor_name, instructor_user_id, semester, max_capacity, status)
VALUES
    ('CS101', 'Introduction to Computer Science', 'Foundational programming concepts, problem solving, and algorithmic thinking using modern languages.', 3, 'Computer Science', 'Dr. Nimal Fernando', (SELECT id FROM users WHERE email = 'instructor@sms.edu'), 'Fall 2026', 40, 'OPEN'),
    ('CS204', 'Data Structures and Algorithms', 'Trees, graphs, hash tables, dynamic programming, and asymptotic complexity analysis.', 4, 'Computer Science', 'Prof. Sanduni Rajapaksha', NULL, 'Fall 2026', 35, 'OPEN'),
    ('SE301', 'Enterprise Web Engineering', 'Full-stack engineering with Spring Boot, RESTful APIs, relational databases, and React/Next.js.', 4, 'Software Engineering', 'Dr. Nimal Fernando', (SELECT id FROM users WHERE email = 'instructor@sms.edu'), 'Fall 2026', 30, 'OPEN'),
    ('DS210', 'Database Systems and SQL', 'Relational modeling, normalization, transactions, indexing, and PostgreSQL performance tuning.', 3, 'Data Science', 'Dr. Ruwan Senanayake', NULL, 'Fall 2026', 35, 'OPEN'),
    ('AI405', 'Applied Machine Learning', 'Supervised and unsupervised learning, model evaluation, neural networks, and MLOps basics.', 4, 'Artificial Intelligence', 'Prof. Chamari Silva', NULL, 'Fall 2026', 25, 'OPEN'),
    ('BM102', 'Principles of Management', 'Organizational strategy, leadership principles, operations planning, and business ethics.', 3, 'Business Management', 'Dr. Ajith Kumara', NULL, 'Spring 2026', 50, 'CLOSED')
ON CONFLICT (course_code) DO NOTHING;

-- Ensure instructor linkage on existing databases
UPDATE courses SET instructor_user_id = COALESCE(instructor_user_id, (SELECT id FROM users WHERE email = 'instructor@sms.edu')) WHERE course_code IN ('CS101', 'SE301');

-- 4. Sample Enrollments (12 enrollments)
INSERT INTO enrollments (student_id, course_id, grade, status)
SELECT s.id, c.id, v.grade, v.status
FROM (
    VALUES
        ('STU-2026-001', 'CS101', 'A',  'ENROLLED'),
        ('STU-2026-001', 'SE301', 'A-', 'ENROLLED'),
        ('STU-2026-002', 'CS101', 'A',  'ENROLLED'),
        ('STU-2026-002', 'CS204', 'A',  'ENROLLED'),
        ('STU-2026-002', 'AI405', 'IP', 'ENROLLED'),
        ('STU-2026-003', 'CS204', 'B+', 'ENROLLED'),
        ('STU-2026-003', 'DS210', 'B',  'ENROLLED'),
        ('STU-2026-004', 'SE301', 'A',  'ENROLLED'),
        ('STU-2026-004', 'DS210', 'A-', 'ENROLLED'),
        ('STU-2026-005', 'BM102', 'A-', 'COMPLETED'),
        ('STU-2026-006', 'CS101', 'B+', 'ENROLLED'),
        ('STU-2026-008', 'AI405', 'IP', 'ENROLLED')
) AS v(student_code, course_code, grade, status)
JOIN students s ON s.student_code = v.student_code
JOIN courses  c ON c.course_code  = v.course_code
ON CONFLICT (student_id, course_id) DO NOTHING;
