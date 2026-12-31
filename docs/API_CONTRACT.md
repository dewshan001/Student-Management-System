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
| `semester` | `VARCHAR(40)` | NOT NULL (e.g. `Fall 2026`) |
| `max_capacity` | `INTEGER` | NOT NULL (1..500) |
| `status` | `VARCHAR(20)` | NOT NULL DEFAULT `'OPEN'` (`OPEN`, `CLOSED`, `ARCHIVED`) |
| `created_at` | `TIMESTAMPTZ` | NOT NULL DEFAULT `NOW()` |
| `updated_at` | `TIMESTAMPTZ` | NOT NULL DEFAULT `NOW()` |

### `enrollments`
| Column | Type | Constraints |
|---|---|---|
| `id` | `BIGSERIAL` | PK |
| `student_id` | `BIGINT` | NOT NULL FK -> `students(id)` ON DELETE CASCADE |
| `course_id` | `BIGINT` | NOT NULL FK -> `courses(id)` ON DELETE CASCADE |
| `enrolled_at` | `TIMESTAMPTZ` | NOT NULL DEFAULT `NOW()` |
| `grade` | `VARCHAR(5)` | NULL (e.g. `A`, `A-`, `B+`, `B`, `C`, `D`, `F`, `IP`) |
| `status` | `VARCHAR(20)` | NOT NULL DEFAULT `'ENROLLED'` (`ENROLLED`, `COMPLETED`, `DROPPED`) |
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
(`fieldErrors` is optional / omitted or `{}` when not a validation error.)

---

## 4. Role-Based Access Control (RBAC) Matrix
| Endpoint Group | Public | `STUDENT` | `INSTRUCTOR` | `ADMIN` |
|---|---|---|---|---|
| `GET /api/health` | Yes | Yes | Yes | Yes |
| `POST /api/auth/register`, `POST /api/auth/login` | Yes | Yes | Yes | Yes |
| `GET /api/auth/me` | No (401) | Yes | Yes | Yes |
| `GET /api/dashboard/stats` | No (401) | Yes | Yes | Yes |
| `GET /api/students`, `GET /api/students/{id}` | No (401) | Yes | Yes | Yes |
| `POST /api/students`, `PUT /api/students/{id}` | No (401) | No (403) | Yes | Yes |
| `DELETE /api/students/{id}` | No (401) | No (403) | No (403) | Yes |
| `GET /api/courses`, `GET /api/courses/{id}` | No (401) | Yes | Yes | Yes |
| `POST /api/courses`, `PUT /api/courses/{id}`, `DELETE /api/courses/{id}` | No (401) | No (403) | No (403) | Yes |
| `GET /api/enrollments/**` | No (401) | Yes | Yes | Yes |
| `POST /api/enrollments`, `PUT /api/enrollments/{id}`, `DELETE /api/enrollments/{id}` | No (401) | No (403) | Yes | Yes |
| `GET /api/users`, `PATCH /api/users/{id}/role`, `PATCH /api/users/{id}/status` | No (401) | No (403) | No (403) | Yes |

---

## 5. Endpoints & DTOs

### 5.1 Health
- `GET /api/health` -> `200 OK`
```json
{
  "status": "UP",
  "service": "student-management-backend",
  "timestamp": "2026-12-31T05:00:00Z"
}
```

### 5.2 Authentication
- `POST /api/auth/register` -> `201 Created`
  Request:
  ```json
  {
    "fullName": "Jane Doe",
    "email": "jane@university.edu",
    "password": "Password123!",
    "role": "STUDENT"
  }
  ```
  *(Note: `role` defaults to `STUDENT` if omitted; allowed values `STUDENT`, `INSTRUCTOR`, `ADMIN` for demo flexibility or validated against enum.)*
  Response:
  ```json
  {
    "token": "<jwt>",
    "tokenType": "Bearer",
    "expiresInMs": 86400000,
    "user": {
      "id": 1,
      "fullName": "Jane Doe",
      "email": "jane@university.edu",
      "role": "STUDENT",
      "active": true,
      "createdAt": "2026-12-31T05:00:00Z"
    }
  }
  ```
- `POST /api/auth/login` -> `200 OK`
  Request: `{ "email": "...", "password": "..." }`
  Response: same `AuthResponse` shape as register.
- `GET /api/auth/me` -> `200 OK`
  Response: `UserDto` (`{ id, fullName, email, role, active, createdAt }`).

### 5.3 Dashboard
- `GET /api/dashboard/stats` -> `200 OK`
```json
{
  "totalStudents": 12,
  "activeStudents": 10,
  "totalCourses": 6,
  "openCourses": 5,
  "totalEnrollments": 18,
  "averageGpa": 3.54,
  "studentsByStatus": {
    "ACTIVE": 10,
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
      "enrolledCount": 8,
      "maxCapacity": 30
    }
  ],
  "recentStudents": [
    {
      "id": 12,
      "studentCode": "STU-2026-012",
      "firstName": "Aisha",
      "lastName": "Perera",
      "email": "aisha.perera@student.edu",
      "status": "ACTIVE",
      "gpa": 3.85,
      "enrollmentDate": "2026-09-01",
      "enrolledCoursesCount": 2
    }
  ]
}
```

### 5.4 Students
- `GET /api/students?search=&status=&page=0&size=10&sortBy=id&sortDir=desc` -> `200 OK`
  Returns standard paginated envelope:
  ```json
  {
    "content": [
      {
        "id": 1,
        "studentCode": "STU-2026-001",
        "firstName": "Amal",
        "lastName": "Silva",
        "email": "amal.silva@student.edu",
        "phone": "+94 77 123 4567",
        "dateOfBirth": "2003-05-14",
        "address": "42 Galle Road, Colombo",
        "enrollmentDate": "2026-01-15",
        "status": "ACTIVE",
        "gpa": 3.75,
        "enrolledCoursesCount": 2,
        "createdAt": "2026-12-31T05:00:00Z",
        "updatedAt": "2026-12-31T05:00:00Z"
      }
    ],
    "page": 0,
    "size": 10,
    "totalElements": 12,
    "totalPages": 2,
    "first": true,
    "last": false
  }
  ```
- `GET /api/students/{id}` -> `200 OK` (returns `StudentDto` plus `enrollments` list!)
  ```json
  {
    "id": 1,
    "studentCode": "STU-2026-001",
    "firstName": "Amal",
    "lastName": "Silva",
    "email": "amal.silva@student.edu",
    "phone": "+94 77 123 4567",
    "dateOfBirth": "2003-05-14",
    "address": "42 Galle Road, Colombo",
    "enrollmentDate": "2026-01-15",
    "status": "ACTIVE",
    "gpa": 3.75,
    "enrolledCoursesCount": 1,
    "enrollments": [
      {
        "id": 10,
        "studentId": 1,
        "studentCode": "STU-2026-001",
        "studentName": "Amal Silva",
        "courseId": 1,
        "courseCode": "CS101",
        "courseTitle": "Introduction to Computer Science",
        "grade": "A",
        "status": "ENROLLED",
        "enrolledAt": "2026-12-31T05:00:00Z"
      }
    ],
    "createdAt": "2026-12-31T05:00:00Z",
    "updatedAt": "2026-12-31T05:00:00Z"
  }
  ```
- `POST /api/students` -> `201 Created`
  Request: `{ studentCode, firstName, lastName, email, phone?, dateOfBirth?, address?, enrollmentDate?, status?, gpa? }`
- `PUT /api/students/{id}` -> `200 OK`
  Request: same shape as POST.
- `DELETE /api/students/{id}` -> `204 No Content`

### 5.5 Courses
- `GET /api/courses?search=&status=&department=&page=0&size=10&sortBy=id&sortDir=desc` -> `200 OK`
  Returns same `PageResponse<CourseDto>` envelope. Each `CourseDto`:
  ```json
  {
    "id": 1,
    "courseCode": "CS101",
    "title": "Introduction to Computer Science",
    "description": "Foundational programming and algorithmic thinking.",
    "credits": 3,
    "department": "Computer Science",
    "instructorName": "Dr. Nimal Fernando",
    "semester": "Fall 2026",
    "maxCapacity": 30,
    "enrolledCount": 8,
    "status": "OPEN",
    "createdAt": "2026-12-31T05:00:00Z",
    "updatedAt": "2026-12-31T05:00:00Z"
  }
  ```
- `GET /api/courses/{id}` -> `200 OK` (`CourseDetailDto` with `enrollments: EnrollmentDto[]`)
- `POST /api/courses` -> `201 Created`
  Request: `{ courseCode, title, description?, credits, department, instructorName, semester, maxCapacity, status? }`
- `PUT /api/courses/{id}` -> `200 OK`
- `DELETE /api/courses/{id}` -> `204 No Content`

### 5.6 Enrollments
- `GET /api/enrollments?studentId=&courseId=` -> `200 OK` (returns `EnrollmentDto[]`)
- `POST /api/enrollments` -> `201 Created`
  Request: `{ studentId, courseId, grade?, status? }`
  Validates: student exists, course exists, course status is `OPEN`, course has not reached `maxCapacity`, and student is not already enrolled in that course (returns `409 Conflict` on duplicate or `400 Bad Request` if course is full/closed).
- `PUT /api/enrollments/{id}` -> `200 OK`
  Request: `{ grade?, status? }`
- `DELETE /api/enrollments/{id}` -> `204 No Content`

### 5.7 Users (Admin RBAC Management)
- `GET /api/users` -> `200 OK` (`UserDto[]`)
- `PATCH /api/users/{id}/role` -> `200 OK`
  Request: `{ "role": "ADMIN" | "INSTRUCTOR" | "STUDENT" }`
- `PATCH /api/users/{id}/status` -> `200 OK`
  Request: `{ "active": true | false }`

---

## 6. Default Seeded Demo Accounts
When `app.seed.enabled=true` and `users` table is empty, the backend seeds:
- **Admin**: `admin@sms.edu` / `Admin@123` (`ADMIN`)
- **Instructor**: `instructor@sms.edu` / `Instructor@123` (`INSTRUCTOR`)
- **Student**: `student@sms.edu` / `Student@123` (`STUDENT`)
Plus 8 realistic sample students, 6 sample courses, and 12 enrollments.
