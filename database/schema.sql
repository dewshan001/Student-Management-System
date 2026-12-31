-- ============================================================================
-- Student Management System - PostgreSQL / Supabase DDL Schema
-- Idempotent script safe to execute directly in Supabase SQL Editor
-- ============================================================================

-- Trigger function to automatically update updated_at timestamps
CREATE OR REPLACE FUNCTION set_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- ----------------------------------------------------------------------------
-- 1. users
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS users (
    id            BIGSERIAL    PRIMARY KEY,
    full_name     VARCHAR(120) NOT NULL,
    email         VARCHAR(160) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    role          VARCHAR(20)  NOT NULL CHECK (role IN ('ADMIN', 'INSTRUCTOR', 'STUDENT')),
    active        BOOLEAN      NOT NULL DEFAULT TRUE,
    created_at    TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    updated_at    TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_users_role ON users (role);
CREATE INDEX IF NOT EXISTS idx_users_active ON users (active);

DROP TRIGGER IF EXISTS trg_users_set_updated_at ON users;
CREATE TRIGGER trg_users_set_updated_at
    BEFORE UPDATE ON users
    FOR EACH ROW
    EXECUTE FUNCTION set_updated_at();

-- ----------------------------------------------------------------------------
-- 2. students
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS students (
    id              BIGSERIAL    PRIMARY KEY,
    student_code    VARCHAR(30)  NOT NULL UNIQUE,
    first_name      VARCHAR(80)  NOT NULL,
    last_name       VARCHAR(80)  NOT NULL,
    email           VARCHAR(160) NOT NULL UNIQUE,
    phone           VARCHAR(30)  NULL,
    date_of_birth   DATE         NULL,
    address         VARCHAR(255) NULL,
    enrollment_date DATE         NOT NULL DEFAULT CURRENT_DATE,
    status          VARCHAR(20)  NOT NULL DEFAULT 'ACTIVE'
                    CHECK (status IN ('ACTIVE', 'INACTIVE', 'GRADUATED', 'SUSPENDED')),
    gpa             NUMERIC(3,2) NULL CHECK (gpa >= 0.00 AND gpa <= 4.00),
    user_id         BIGINT       NULL UNIQUE REFERENCES users (id) ON DELETE SET NULL,
    created_at      TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

-- Idempotent migration for existing databases
ALTER TABLE students
    ADD COLUMN IF NOT EXISTS user_id BIGINT NULL REFERENCES users (id) ON DELETE SET NULL;

CREATE UNIQUE INDEX IF NOT EXISTS uk_students_user_id ON students (user_id) WHERE user_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_students_status ON students (status);
CREATE INDEX IF NOT EXISTS idx_students_last_name ON students (last_name);
CREATE INDEX IF NOT EXISTS idx_students_enrollment_date ON students (enrollment_date);

DROP TRIGGER IF EXISTS trg_students_set_updated_at ON students;
CREATE TRIGGER trg_students_set_updated_at
    BEFORE UPDATE ON students
    FOR EACH ROW
    EXECUTE FUNCTION set_updated_at();

-- ----------------------------------------------------------------------------
-- 3. courses
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS courses (
    id                 BIGSERIAL     PRIMARY KEY,
    course_code        VARCHAR(30)   NOT NULL UNIQUE,
    title              VARCHAR(150)  NOT NULL,
    description        TEXT          NULL,
    credits            INTEGER       NOT NULL CHECK (credits >= 1 AND credits <= 12),
    department         VARCHAR(100)  NOT NULL,
    instructor_name    VARCHAR(120)  NOT NULL,
    instructor_user_id BIGINT        NULL REFERENCES users (id) ON DELETE SET NULL,
    semester           VARCHAR(40)   NOT NULL,
    max_capacity       INTEGER       NOT NULL CHECK (max_capacity >= 1 AND max_capacity <= 500),
    fee                NUMERIC(10,2) NOT NULL DEFAULT 250.00 CHECK (fee >= 0),
    status             VARCHAR(20)   NOT NULL DEFAULT 'OPEN'
                       CHECK (status IN ('OPEN', 'CLOSED', 'ARCHIVED')),
    created_at         TIMESTAMPTZ   NOT NULL DEFAULT NOW(),
    updated_at         TIMESTAMPTZ   NOT NULL DEFAULT NOW()
);

-- Idempotent migration for existing databases
ALTER TABLE courses
    ADD COLUMN IF NOT EXISTS instructor_user_id BIGINT NULL REFERENCES users (id) ON DELETE SET NULL;
ALTER TABLE courses
    ADD COLUMN IF NOT EXISTS fee NUMERIC(10,2) NOT NULL DEFAULT 250.00;

CREATE INDEX IF NOT EXISTS idx_courses_department ON courses (department);
CREATE INDEX IF NOT EXISTS idx_courses_status ON courses (status);
CREATE INDEX IF NOT EXISTS idx_courses_semester ON courses (semester);
CREATE INDEX IF NOT EXISTS idx_courses_instructor_user_id ON courses (instructor_user_id);

DROP TRIGGER IF EXISTS trg_courses_set_updated_at ON courses;
CREATE TRIGGER trg_courses_set_updated_at
    BEFORE UPDATE ON courses
    FOR EACH ROW
    EXECUTE FUNCTION set_updated_at();

-- ----------------------------------------------------------------------------
-- 4. payments
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS payments (
    id                    BIGSERIAL     PRIMARY KEY,
    student_id            BIGINT        NOT NULL REFERENCES students (id) ON DELETE CASCADE,
    course_id             BIGINT        NOT NULL REFERENCES courses (id) ON DELETE CASCADE,
    amount                NUMERIC(10,2) NOT NULL CHECK (amount >= 0),
    currency              VARCHAR(10)   NOT NULL DEFAULT 'USD',
    payment_method        VARCHAR(30)   NOT NULL
                          CHECK (payment_method IN ('CARD', 'BANK_TRANSFER', 'ONLINE_WALLET')),
    card_last4            VARCHAR(4)    NULL,
    card_holder_name      VARCHAR(120)  NULL,
    transaction_reference VARCHAR(60)   NOT NULL UNIQUE,
    status                VARCHAR(20)   NOT NULL DEFAULT 'PAID'
                          CHECK (status IN ('PAID', 'FAILED', 'REFUNDED')),
    paid_at               TIMESTAMPTZ   NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_payments_student_id ON payments (student_id);
CREATE INDEX IF NOT EXISTS idx_payments_course_id ON payments (course_id);
CREATE INDEX IF NOT EXISTS idx_payments_status ON payments (status);
CREATE INDEX IF NOT EXISTS idx_payments_paid_at ON payments (paid_at);

-- ----------------------------------------------------------------------------
-- 5. enrollments
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS enrollments (
    id             BIGSERIAL   PRIMARY KEY,
    student_id     BIGINT      NOT NULL REFERENCES students (id) ON DELETE CASCADE,
    course_id      BIGINT      NOT NULL REFERENCES courses (id) ON DELETE CASCADE,
    enrolled_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    grade          VARCHAR(5)  NULL,
    status         VARCHAR(20) NOT NULL DEFAULT 'ENROLLED'
                   CHECK (status IN ('ENROLLED', 'COMPLETED', 'DROPPED')),
    payment_id     BIGINT      NULL REFERENCES payments (id) ON DELETE SET NULL,
    payment_status VARCHAR(20) NOT NULL DEFAULT 'PAID'
                   CHECK (payment_status IN ('PAID', 'WAIVED', 'PENDING')),
    CONSTRAINT uk_enrollments_student_course UNIQUE (student_id, course_id)
);

-- Idempotent migration for existing databases
ALTER TABLE enrollments
    ADD COLUMN IF NOT EXISTS payment_id BIGINT NULL REFERENCES payments (id) ON DELETE SET NULL;
ALTER TABLE enrollments
    ADD COLUMN IF NOT EXISTS payment_status VARCHAR(20) NOT NULL DEFAULT 'PAID';

CREATE INDEX IF NOT EXISTS idx_enrollments_student_id ON enrollments (student_id);
CREATE INDEX IF NOT EXISTS idx_enrollments_course_id ON enrollments (course_id);
CREATE INDEX IF NOT EXISTS idx_enrollments_status ON enrollments (status);
CREATE INDEX IF NOT EXISTS idx_enrollments_payment_id ON enrollments (payment_id);
CREATE INDEX IF NOT EXISTS idx_enrollments_payment_status ON enrollments (payment_status);
