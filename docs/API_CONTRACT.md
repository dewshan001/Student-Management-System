# Student Management System — Shared API & Database Contract

This document is the single source of truth shared across Backend (Spring Boot), Frontend (Next.js), and QA/Docs (Postman & README).

## 1. Base URLs & Conventions
- Backend API Base URL: `http://localhost:8080/api`
- Frontend URL: `http://localhost:3000`
- Content-Type: `application/json`
- Authentication Header: `Authorization: Bearer <jwt_token>`
- Timestamps: ISO-8601 UTC strings (`2026-12-31T05:00:00Z`)
- Dates: `YYYY-MM-DD`

---

## 2. Database Schema (Supabase PostgreSQL)

### `users`
| Column | Type | Constraints |
|---|---|---|
| `id` | `BIGSERIAL` | PK |
| `full_name` | `VARCHAR(120)` | NOT NULL |
| `email` | `VARCHAR(160)` | NOT NULL, UNIQUE |
| `password_hash` | `VARCHAR(255)` | NOT NULL (BCrypt) |
| `role` | `VARCHAR(20)` | NOT NULL (`ADMIN`, `INSTRUCTOR`, `STUDENT`) |
| `active` | `BOOLEAN` | NOT NULL DEFAULT `TRUE` |
| `created_at` | `TIMESTAMPTZ` | NOT NULL DEFAULT `NOW()` |
| `updated_at` | `TIMESTAMPTZ` | NOT NULL DEFAULT `NOW()` |

### `students`
| Column | Type | Constraints |
|---|---|---|
| `id` | `BIGSERIAL` | PK |
| `student_code` | `VARCHAR(30)` | NOT NULL, UNIQUE (e.g. `STU-2026-001`) |
| `first_name` | `VARCHAR(80)` | NOT NULL |
| `last_name` | `VARCHAR(80)` | NOT NULL |
| `email` | `VARCHAR(160)` | NOT NULL, UNIQUE |
| `phone` | `VARCHAR(30)` | NULL |
| `date_of_birth` | `DATE` | NULL |
| `address` | `VARCHAR(255)` | NULL |
| `enrollment_date` | `DATE` | NOT NULL DEFAULT `CURRENT_DATE` |
| `status` | `VARCHAR(20)` | NOT NULL DEFAULT `'ACTIVE'` (`ACTIVE`, `INACTIVE`, `GRADUATED`, `SUSPENDED`) |
| `gpa` | `NUMERIC(3,2)` | NULL (0.00 - 4.00) |
| `user_id` | `BIGINT` | NULL, UNIQUE FK -> `users(id)` ON DELETE SET NULL |
| `created_at` | `TIMESTAMPTZ` | NOT NULL DEFAULT `NOW()` |
| `updated_at` | `TIMESTAMPTZ` | NOT NULL DEFAULT `NOW()` |

### `courses`
| Column | Type | Constraints |
|---|---|---|
| `id` | `BIGSERIAL` | PK |
| `course_code` | `VARCHAR(30)` | NOT NULL, UNIQUE (e.g. `CS101`) |
| `title` | `VARCHAR(150)` | NOT NULL |
| `description` | `TEXT` | NULL |
| `credits` | `INTEGER` | NOT NULL (1..12) |
| `department` | `VARCHAR(100)` | NOT NULL |
| `instructor_name` | `VARCHAR(120)` | NOT NULL |
| `instructor_user_id` | `BIGINT` | NULL FK -> `users(id)` ON DELETE SET NULL |
| `semester` | `VARCHAR(40)` | NOT NULL (e.g. `Fall 2026`) |
| `max_capacity` | `INTEGER` | NOT NULL (1..500) |
| `fee` | `NUMERIC(10,2)` | NOT NULL DEFAULT `250.00` (>= 0.00) |
| `status` | `VARCHAR(20)` | NOT NULL DEFAULT `'OPEN'` (`OPEN`, `CLOSED`, `ARCHIVED`) |
| `created_at` | `TIMESTAMPTZ` | NOT NULL DEFAULT `NOW()` |
| `updated_at` | `TIMESTAMPTZ` | NOT NULL DEFAULT `NOW()` |

### `payments`
| Column | Type | Constraints |
|---|---|---|
| `id` | `BIGSERIAL` | PK |
| `student_id` | `BIGINT` | NOT NULL FK -> `students(id)` ON DELETE CASCADE |
| `course_id` | `BIGINT` | NOT NULL FK -> `courses(id)` ON DELETE CASCADE |
| `amount` | `NUMERIC(10,2)` | NOT NULL (>= 0.00) |
| `currency` | `VARCHAR(10)` | NOT NULL DEFAULT `'USD'` |
| `payment_method` | `VARCHAR(30)` | NOT NULL (`CARD`, `BANK_TRANSFER`, `ONLINE_WALLET`) |
| `card_last4` | `VARCHAR(4)` | NULL |
| `card_holder_name` | `VARCHAR(120)` | NULL |
| `transaction_reference` | `VARCHAR(60)` | NOT NULL, UNIQUE (e.g. `PAY-2026-A1B2C3D4`) |
| `status` | `VARCHAR(20)` | NOT NULL DEFAULT `'PAID'` (`PAID`, `FAILED`, `REFUNDED`) |
| `paid_at` | `TIMESTAMPTZ` | NOT NULL DEFAULT `NOW()` |

### `enrollments`
| Column | Type | Constraints |
|---|---|---|
| `id` | `BIGSERIAL` | PK |
| `student_id` | `BIGINT` | NOT NULL FK -> `students(id)` ON DELETE CASCADE |
| `course_id` | `BIGINT` | NOT NULL FK -> `courses(id)` ON DELETE CASCADE |
| `enrolled_at` | `TIMESTAMPTZ` | NOT NULL DEFAULT `NOW()` |
| `grade` | `VARCHAR(5)` | NULL (e.g. `A`, `A-`, `B+`, `B`, `C`, `D`, `F`, `IP`) |
| `status` | `VARCHAR(20)` | NOT NULL DEFAULT `'ENROLLED'` (`ENROLLED`, `COMPLETED`, `DROPPED`) |
| `payment_id` | `BIGINT` | NULL FK -> `payments(id)` ON DELETE SET NULL |
| `payment_status` | `VARCHAR(20)` | NOT NULL DEFAULT `'PAID'` (`PAID`, `WAIVED`, `PENDING`) |
| UNIQUE | `(student_id, course_id)` | |

---

## 3. Standard Error Response Shape
All 4xx/5xx responses return:
```json
{
  "timestamp": "2026-12-31T05:00:00Z",
  "status": 400,
  "error": "Bad Request",
  "message": "Validation failed",
  "path": "/api/students",
  "fieldErrors": {
    "email": "must be a well-formed email address"
  }
}
```

---

## 4. Role-Based Access Control (RBAC) & Data Scoping Matrix
| Endpoint Group | Public | `STUDENT` | `INSTRUCTOR` | `ADMIN` |
|---|---|---|---|---|
| `GET /api/health` | Yes | Yes | Yes | Yes |
| `POST /api/auth/register`, `POST /api/auth/login` | Yes | Yes | Yes | Yes |
| `GET /api/auth/me` | No (401) | Yes | Yes | Yes |
| `GET /api/dashboard/student` | No (401) | **Own student dashboard only** | No (403) | No (403) |
| `GET /api/dashboard/stats` | No (401) | No (403) | **Own courses & enrolled students only** | **All system details** |
| `GET /api/students`, `GET /api/students/{id}` | No (401) | **No (403)** | **Only students enrolled in their courses** | **All students** |
| `POST /api/students`, `PUT /api/students/{id}` | No (401) | No (403) | Edit own enrolled students / create | Full CRUD |
| `DELETE /api/students/{id}` | No (401) | No (403) | No (403) | Yes |
| `GET /api/courses` | No (401) | Catalog + own enrollment status (`?mineOnly=true` optional) | Catalog + `taughtByCurrentUser` (`?mineOnly=true` optional) | All courses |
| `GET /api/courses/{id}` | No (401) | Course info + **own enrollment only** (no other students' roster) | Full roster **only for own courses** (403 for others' rosters? Return course info without others' roster OR 403 -> **return `enrollments: []` if not teaching it, or full roster if teaching it!**) | Full roster |
| `POST/PUT/DELETE /api/courses` | No (401) | No (403) | No (403) | Yes |
| `POST /api/payments/pay-and-enroll` | No (401) | **Pay course fee & enroll self** | No (403) | Pay & enroll for specified `studentId` |
| `GET /api/payments` | No (401) | **Own payments only** | **Payments for own courses only** | **All payments** |
| `GET /api/enrollments` | No (401) | **Own enrollments only** | **Enrollments in own courses only** | **All enrollments** |
| `POST /api/enrollments` | No (401) | **No (403 — must pay via `/api/payments/pay-and-enroll`)** | Enroll into own courses | All courses |
| `PUT/DELETE /api/enrollments/{id}` | No (401) | No (403) | **Own courses only (403 for others)** | All |
| `GET /api/users`, `GET /api/users/instructors`, `PATCH /api/users/{id}/role`, `PATCH /api/users/{id}/status` | No (401) | No (403) | No (403) | Yes |

*Note on `GET /api/courses/{id}` for `INSTRUCTOR`*: If the instructor teaches the course, `enrollments` contains the full enrolled student roster; if the instructor does NOT teach that course, `enrollments` is returned as an empty list `[]` (no leak of other instructors' students) and `taughtByCurrentUser` is `false`. For `STUDENT`, `enrollments` contains ONLY their own enrollment if enrolled (never other students). For `ADMIN`, `enrollments` always contains the full roster.

---

## 5. Endpoints & DTOs

### 5.1 Health & Authentication
- `GET /api/health` -> `200 OK`
- `POST /api/auth/register` -> `201 Created` (When `role == STUDENT`, auto-links existing unlinked `Student` by email or auto-creates a new `Student` record linked via `user_id`!)
- `POST /api/auth/login` -> `200 OK`
- `GET /api/auth/me` -> `200 OK`

### 5.2 Dashboards
- **`GET /api/dashboard/student`** (`STUDENT` only) -> `200 OK`:
```json
{
  "student": {
    "id": 1,
    "studentCode": "STU-2026-001",
    "firstName": "Amal",
    "lastName": "Silva",
    "email": "amal.silva@student.edu",
    "phone": "+94 77 123 4567",
    "enrollmentDate": "2026-01-15",
    "status": "ACTIVE",
    "gpa": 3.78
  },
  "enrolledCoursesCount": 2,
  "completedCoursesCount": 0,
  "totalCredits": 7,
  "totalPaid": 600.00,
  "paymentsCount": 2,
  "enrollments": [ /* EnrollmentDto[] (only this student's) */ ],
  "availableCourses": [ /* CourseDto[] (OPEN courses not yet enrolled by this student) */ ],
  "recentPayments": [ /* PaymentDto[] (only this student's) */ ]
}
```
- **`GET /api/dashboard/stats`** (`ADMIN` & `INSTRUCTOR` only; `403` for `STUDENT`) -> `200 OK`:
```json
{
  "scope": "ADMIN",
  "totalStudents": 8,
  "activeStudents": 6,
  "totalCourses": 6,
  "openCourses": 5,
  "totalEnrollments": 12,
  "averageGpa": 3.60,
  "totalRevenue": 3670.00,
  "totalPayments": 12,
  "studentsByStatus": {
    "ACTIVE": 6,
    "INACTIVE": 1,
    "GRADUATED": 1,
    "SUSPENDED": 0
  },
  "topCourses": [
    {
      "id": 1,
      "courseCode": "CS101",
      "title": "Introduction to Computer Science",
      "department": "Computer Science",
      "enrolledCount": 3,
      "maxCapacity": 40
    }
  ],
  "recentStudents": [ /* StudentDto[] — ALL for ADMIN, ONLY instructor's enrolled students for INSTRUCTOR */ ]
}
```

### 5.3 Payments & Self-Enrollment
- **`POST /api/payments/pay-and-enroll`** (`STUDENT` or `ADMIN`) -> `201 Created`
  Request (`PayAndEnrollRequest`):
  ```json
  {
    "courseId": 2,
    "studentId": null,
    "paymentMethod": "CARD",
    "cardHolderName": "Amal Silva",
    "cardNumber": "4242424242424242"
  }
  ```
  - Validation: `courseId` required; `paymentMethod` required (`CARD`, `BANK_TRANSFER`, `ONLINE_WALLET`); if `CARD`, `cardHolderName` required and `cardNumber` must contain 12–19 digits (spaces/hyphens stripped; only last 4 digits stored).
  - Business rules: course must be `OPEN` (`400` otherwise), course must have capacity (`400` if full), student must not already be enrolled (`409 Conflict`).
  - Response (`PayAndEnrollResponse`):
  ```json
  {
    "payment": {
      "id": 13,
      "studentId": 1,
      "studentCode": "STU-2026-001",
      "studentName": "Amal Silva",
      "courseId": 2,
      "courseCode": "CS204",
      "courseTitle": "Data Structures and Algorithms",
      "amount": 320.00,
      "currency": "USD",
      "paymentMethod": "CARD",
      "cardLast4": "4242",
      "cardHolderName": "Amal Silva",
      "transactionReference": "PAY-2026-7F4A9C12",
      "status": "PAID",
      "paidAt": "2026-12-31T06:00:00Z"
    },
    "enrollment": {
      "id": 13,
      "studentId": 1,
      "studentCode": "STU-2026-001",
      "studentName": "Amal Silva",
      "courseId": 2,
      "courseCode": "CS204",
      "courseTitle": "Data Structures and Algorithms",
      "instructorName": "Prof. Sanduni Rajapaksha",
      "credits": 4,
      "semester": "Fall 2026",
      "courseFee": 320.00,
      "grade": null,
      "status": "ENROLLED",
      "paymentStatus": "PAID",
      "paymentId": 13,
      "transactionReference": "PAY-2026-7F4A9C12",
      "paidAmount": 320.00,
      "enrolledAt": "2026-12-31T06:00:00Z"
    }
  }
  ```
- **`GET /api/payments?studentId=&courseId=`** -> `200 OK` (`PaymentDto[]`, strictly role-scoped!)

### 5.4 Students, Courses, Enrollments, Users
- **`CourseDto`** fields: `id, courseCode, title, description, credits, department, instructorName, instructorUserId, semester, maxCapacity, fee, enrolledCount, status, enrolledByCurrentUser, currentUserEnrollmentStatus, currentUserPaymentStatus, taughtByCurrentUser, createdAt, updatedAt`.
- **`CourseRequest`** fields: `courseCode, title, description?, credits, department, instructorName, instructorUserId?, semester, maxCapacity, fee?, status?`.
- **`EnrollmentDto`** fields: `id, studentId, studentCode, studentName, courseId, courseCode, courseTitle, instructorName, credits, semester, courseFee, grade, status, paymentStatus, paymentId, transactionReference, paidAmount, enrolledAt`.
- **`StudentDetailDto`** fields: existing `StudentDto` fields + `enrollments: EnrollmentDto[]` + `payments: PaymentDto[]` (for `ADMIN`, all; for `INSTRUCTOR`, scoped to instructor's courses).
- **`GET /api/users/instructors`** (`ADMIN` only) -> `200 OK` (`UserDto[]` of `INSTRUCTOR` accounts for assigning courses).

---

## 6. Default Seeded Demo Accounts & Data
When `app.seed.enabled=true` and `users` table is empty, the backend seeds:
- **Admin**: `admin@sms.edu` / `Admin@123` (`ADMIN`)
- **Instructor**: `instructor@sms.edu` / `Instructor@123` (`INSTRUCTOR` — **Dr. Nimal Fernando**, linked to `CS101` and `SE301`)
- **Student**: `student@sms.edu` / `Student@123` (`STUDENT` — **Amal Silva**, linked to `STU-2026-001`, enrolled & paid in `CS101` and `SE301`, with `CS204`, `DS210`, `AI405` open to Pay & Enroll!)
Plus 8 realistic students, 6 courses with fees (`$200–$400`), 12 paid payments, and 12 paid enrollments.
