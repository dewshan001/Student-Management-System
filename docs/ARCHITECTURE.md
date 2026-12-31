# System Architecture & Database Design

This document outlines the architecture, security flow, relational database schema, Role-Based Access Control (RBAC) & data scoping model, Direct Student Self-Enrollment & Instructor Scoping workflows, and engineering design decisions for the **Student Management System (SMS)**.

All endpoints, DTO schemas, validation constraints, and role rules adhere strictly to [API_CONTRACT.md](./API_CONTRACT.md).

---

## 1. High-Level 3-Tier Architecture

The system follows a decoupled 3-tier full-stack architecture separating presentation, business logic/security, and relational persistence.

```mermaid
flowchart LR
    subgraph ClientTier["Client & QA Layer"]
        Browser["Web Browser (Desktop & Mobile)"]
        Postman["Postman / Swagger UI"]
    end

    subgraph FrontendTier["Presentation Tier (Vercel)"]
        NextApp["Next.js 15+ App Router (TypeScript + Tailwind CSS)"]
        AuthCtx["AuthContext & ProtectedRoute"]
        AxiosClient["Axios HTTP Client + JWT Interceptors"]
        NextApp --> AuthCtx
        AuthCtx --> AxiosClient
    end

    subgraph BackendTier["Application Tier (Render / Railway - Docker)"]
        SecurityChain["Spring Security Filter Chain + CORS"]
        JwtFilter["JwtAuthenticationFilter (Stateless HS256)"]
        Controllers["REST Controllers (/api/*) + OpenAPI"]
        Services["Service Layer (RBAC Scoping, Enrollment & Validation)"]
        Repositories["Spring Data JPA Repositories"]
        ExceptionHandler["GlobalExceptionHandler (Standard Error JSON)"]
        SecurityChain --> JwtFilter
        JwtFilter --> Controllers
        Controllers --> Services
        Services --> Repositories
        Controllers -. "4xx / 5xx" .-> ExceptionHandler
    end

    subgraph DataTier["Persistence Tier (Supabase / Dev H2)"]
        Pooler["Supabase Session Pooler (IPv4 / SSL)"]
        Postgres[("PostgreSQL Database (users, students, courses, enrollments)")]
        Pooler --> Postgres
    end

    Browser -->|"HTTPS"| NextApp
    AxiosClient -->|"REST JSON + Bearer JWT"| SecurityChain
    Postman -->|"REST JSON + Bearer JWT"| SecurityChain
    Repositories -->|"JDBC + HikariCP (prepareThreshold=0)"| Pooler
```

### Tier Responsibilities
1. **Presentation Tier (`frontend/`)**: Next.js App Router application built with TypeScript, Tailwind CSS, Lucide icons, and Axios. Manages JWT persistence, role-specific dashboards and navigation (Student self-service portal, Instructor scoped workspace, Admin control plane), 1-click self-enrollment, form validation, loading skeletons, and user feedback toasts.
2. **Application Tier (`backend/`)**: Spring Boot 3.4.x REST API targeting Java 21. Enforces stateless JWT authentication, `@PreAuthorize` RBAC rules, service-layer row-level data scoping, Jakarta Bean Validation, transactional enrollment & seat-capacity checks, duplicate conflict prevention, pagination/filtering, OpenAPI documentation, and global error formatting.
3. **Persistence Tier (`database/` on Supabase PostgreSQL)**: Managed PostgreSQL database storing four normalized tables (`users`, `students`, `courses`, `enrollments`) with foreign key constraints (`CASCADE` / `SET NULL`), composite unique constraints, indexes, and automatic `updated_at` triggers. An optional Spring `dev` profile runs against an in-memory H2 database in PostgreSQL compatibility mode for zero-config local execution.

---

## 2. JWT Authentication & RBAC Request Lifecycle

The backend is completely stateless (`SessionCreationPolicy.STATELESS`). Every protected request must include a valid signed JWT in the `Authorization: Bearer <token>` header.

```mermaid
sequenceDiagram
    autonumber
    actor User as Browser / Postman
    participant FE as Next.js Frontend (Axios)
    participant Filter as JwtAuthenticationFilter
    participant Auth as AuthController & AuthenticationManager
    participant Jwt as JwtService (JJWT HS256)
    participant Ctrl as Protected Controller (@PreAuthorize)
    participant DB as Supabase PostgreSQL

    rect rgb(240, 244, 255)
        Note over User,DB: Phase 1 - Authentication (Login / Register)
        User->>FE: Submit email & password
        FE->>Auth: POST /api/auth/login
        Auth->>DB: Load User by email
        DB-->>Auth: User record (BCrypt password_hash, role, active)
        Auth->>Auth: Verify BCrypt hash & active=true
        alt Invalid credentials or inactive account
            Auth-->>FE: 401 Unauthorized (Standard Error JSON)
            FE-->>User: Display error banner
        else Valid credentials
            Auth->>Jwt: generateToken(userDetails)
            Jwt-->>Auth: Signed JWT (sub=email, role, exp=24h)
            Auth-->>FE: 200 OK { token, tokenType, expiresInMs, user }
            FE->>FE: Persist JWT & update AuthContext
            FE-->>User: Redirect to role-appropriate dashboard
        end
    end

    rect rgb(240, 253, 244)
        Note over User,DB: Phase 2 - Authenticated, RBAC & Scoped Request
        User->>FE: Trigger action (e.g., GET /api/students or POST /api/enrollments/self-enroll)
        FE->>Filter: Request + Authorization: Bearer <jwt>
        Filter->>Jwt: Extract & validate signature / expiration
        alt Missing, malformed, or expired JWT
            Filter-->>FE: 401 Unauthorized (AuthenticationEntryPoint JSON)
            FE->>FE: Clear auth state & redirect to /login
        else Valid JWT
            Filter->>DB: Load UserDetails & GrantedAuthority (ROLE_<ROLE>)
            Filter->>Ctrl: Populate SecurityContextHolder & forward
            Ctrl->>Ctrl: Evaluate @PreAuthorize + Service Data Scope
            alt Insufficient role or out-of-scope resource
                Ctrl-->>FE: 403 Forbidden (AccessDeniedHandler JSON)
                FE-->>User: Show Access Denied notice
            else Authorized
                Ctrl->>DB: Execute Scoped Service & JPA Repository operation
                DB-->>Ctrl: Persisted Entity / Scoped Projection
                Ctrl-->>FE: 200 OK / 201 Created / 204 No Content
                FE-->>User: Update UI & show toast
            end
        end
    end
```

---

## 3. Database Entity-Relationship (ER) Diagram

The relational schema consists of four core tables in PostgreSQL: `users`, `students`, `courses`, and `enrollments`.

```mermaid
erDiagram
    users {
        BIGSERIAL id PK
        VARCHAR_120 full_name "NOT NULL"
        VARCHAR_160 email UK "NOT NULL, UNIQUE"
        VARCHAR_255 password_hash "NOT NULL (BCrypt)"
        VARCHAR_20 role "NOT NULL (ADMIN, INSTRUCTOR, STUDENT)"
        BOOLEAN active "NOT NULL DEFAULT TRUE"
        TIMESTAMPTZ created_at "NOT NULL DEFAULT NOW()"
        TIMESTAMPTZ updated_at "NOT NULL DEFAULT NOW()"
    }

    students {
        BIGSERIAL id PK
        VARCHAR_30 student_code UK "NOT NULL, UNIQUE (e.g. STU-2026-001)"
        VARCHAR_80 first_name "NOT NULL"
        VARCHAR_80 last_name "NOT NULL"
        VARCHAR_160 email UK "NOT NULL, UNIQUE"
        VARCHAR_30 phone "NULL"
        DATE date_of_birth "NULL"
        VARCHAR_255 address "NULL"
        DATE enrollment_date "NOT NULL DEFAULT CURRENT_DATE"
        VARCHAR_20 status "NOT NULL DEFAULT ACTIVE"
        NUMERIC_3_2 gpa "NULL (0.00 - 4.00)"
        BIGINT user_id FK "NULL, UNIQUE -> users.id ON DELETE SET NULL"
        TIMESTAMPTZ created_at "NOT NULL DEFAULT NOW()"
        TIMESTAMPTZ updated_at "NOT NULL DEFAULT NOW()"
    }

    courses {
        BIGSERIAL id PK
        VARCHAR_30 course_code UK "NOT NULL, UNIQUE (e.g. CS101)"
        VARCHAR_150 title "NOT NULL"
        TEXT description "NULL"
        INTEGER credits "NOT NULL (1..12)"
        VARCHAR_100 department "NOT NULL"
        VARCHAR_120 instructor_name "NOT NULL"
        BIGINT instructor_user_id FK "NULL -> users.id ON DELETE SET NULL"
        VARCHAR_40 semester "NOT NULL (e.g. Fall 2026)"
        INTEGER max_capacity "NOT NULL (1..500)"
        VARCHAR_20 status "NOT NULL DEFAULT OPEN"
        TIMESTAMPTZ created_at "NOT NULL DEFAULT NOW()"
        TIMESTAMPTZ updated_at "NOT NULL DEFAULT NOW()"
    }

    enrollments {
        BIGSERIAL id PK
        BIGINT student_id FK "NOT NULL -> students.id ON DELETE CASCADE"
        BIGINT course_id FK "NOT NULL -> courses.id ON DELETE CASCADE"
        TIMESTAMPTZ enrolled_at "NOT NULL DEFAULT NOW()"
        VARCHAR_5 grade "NULL (A, A-, B+, B, C, D, F, IP)"
        VARCHAR_20 status "NOT NULL DEFAULT ENROLLED"
    }

    users |o--o| students : "links account (user_id)"
    users |o--o{ courses : "teaches (instructor_user_id)"
    students ||--o{ enrollments : "enrolls in (UNIQUE student_id, course_id)"
    courses ||--o{ enrollments : "tracks roster"
```

### Schema Design Highlights
- **Identity & Ownership Links**:
  - `students.user_id` (`UNIQUE FK -> users(id) ON DELETE SET NULL`) maps each `STUDENT` login to their personal academic profile, enabling strict self-only data isolation.
  - `courses.instructor_user_id` (`FK -> users(id) ON DELETE SET NULL`) assigns a course to an `INSTRUCTOR` user account, driving instructor-scoped dashboards, student rosters, and enrollment visibility.
- **Referential Integrity & Duplicate Prevention**:
  - `enrollments.student_id` and `enrollments.course_id` enforce foreign keys with `ON DELETE CASCADE` plus a composite unique constraint `UNIQUE (student_id, course_id)` backed by a service-layer check returning `409 Conflict`.
- **Domain Constraints & Enums**:
  - `users.role`: `ADMIN`, `INSTRUCTOR`, `STUDENT`
  - `students.status`: `ACTIVE`, `INACTIVE`, `GRADUATED`, `SUSPENDED`
  - `students.gpa`: `NUMERIC(3,2)` within `[0.00, 4.00]`
  - `courses.status`: `OPEN`, `CLOSED`, `ARCHIVED`
  - `courses.credits`: `1..12`, `courses.max_capacity`: `1..500`
  - `enrollments.status`: `ENROLLED`, `COMPLETED`, `DROPPED`
- **Audit Timestamps**: `created_at`, `updated_at`, and `enrolled_at` use `TIMESTAMPTZ` (UTC ISO-8601) managed via PostgreSQL triggers (`database/schema.sql`) and JPA lifecycle callbacks.

---

## 4. Role-Based Access Control (RBAC) & Data Scoping Matrix

Access control combines **endpoint-level RBAC** (`@PreAuthorize` / `SecurityFilterChain`) with **service-layer row-level data scoping**, ensuring users never read or mutate records outside their authority.

| Endpoint Group | Public | `STUDENT` | `INSTRUCTOR` | `ADMIN` |
|---|---|---|---|---|
| `GET /api/health` | Yes | Yes | Yes | Yes |
| `POST /api/auth/register`, `POST /api/auth/login` | Yes | Yes | Yes | Yes |
| `GET /api/auth/me` | No (`401`) | Yes | Yes | Yes |
| `GET /api/dashboard/student` | No (`401`) | **Own student dashboard only** | No (`403`) | No (`403`) |
| `GET /api/dashboard/stats` | No (`401`) | No (`403`) | **Own courses & enrolled students only** (`scope: INSTRUCTOR`) | **All system details** (`scope: ADMIN`) |
| `GET /api/students`, `GET /api/students/{id}` | No (`401`) | **No (`403`)** | **Only students enrolled in their courses** | **All students** |
| `POST /api/students`, `PUT /api/students/{id}` | No (`401`) | No (`403`) | Create / edit own enrolled students | Full CRUD |
| `DELETE /api/students/{id}` | No (`401`) | No (`403`) | No (`403`) | Yes |
| `GET /api/courses` | No (`401`) | Catalog + own enrollment status (`?mineOnly=true` optional) | Catalog + `taughtByCurrentUser` (`?mineOnly=true` optional) | All courses |
| `GET /api/courses/{id}` | No (`401`) | Course info + **own enrollment only** (no other students' roster) | Full roster **only for own courses** (`enrollments: []` & `taughtByCurrentUser: false` if not teaching it) | Full roster |
| `POST / PUT / DELETE /api/courses` | No (`401`) | No (`403`) | No (`403`) | Yes |
| `POST /api/enrollments/self-enroll` | No (`401`) | **Direct self-enrollment into open course** | No (`403`) | No (`403`) |
| `GET /api/enrollments` | No (`401`) | **Own enrollments only** | **Enrollments in own courses only** | **All enrollments** |
| `POST /api/enrollments` | No (`401`) | **No (`403` — must use `/api/enrollments/self-enroll`)** | Enroll into own courses | All courses |
| `PUT / DELETE /api/enrollments/{id}` | No (`401`) | No (`403`) | **Own courses only (`403` for others)** | All |
| `GET /api/users`, `GET /api/users/instructors`, `PATCH /api/users/{id}/role`, `PATCH /api/users/{id}/status` | No (`401`) | No (`403`) | No (`403`) | Yes |

### Role Summary
- **`ADMIN`**: Full platform administration — global dashboard metrics (`scope: "ADMIN"`, all students/courses/enrollments), full CRUD on students and courses (including assigning `instructorUserId` via `GET /api/users/instructors`), managing all enrollments and grades, and administering system users.
- **`INSTRUCTOR`**: Course-scoped academic operations — dashboard metrics (`scope: "INSTRUCTOR"`), student directory, and enrollments are strictly scoped to courses where `courses.instructor_user_id == currentUser.id`. Viewing another instructor's course via `GET /api/courses/{id}` returns course metadata with `enrollments: []` and `taughtByCurrentUser: false` so peer rosters are never leaked. Mutating enrollments for non-owned courses returns `403 Forbidden`.
- **`STUDENT`**: Private self-service academic portal — accesses personal KPIs (`enrolledCoursesCount`, `completedCoursesCount`, `totalCredits`, `gpa`), enrolled courses, and open catalog via `GET /api/dashboard/student`, `GET /api/courses`, and `GET /api/enrollments`. Cannot view other students (`GET /api/students` -> `403`), cannot view staff stats (`GET /api/dashboard/stats` -> `403`), and enrolls directly via `POST /api/enrollments/self-enroll` (`POST /api/enrollments` -> `403`).

---

## 5. Student Self-Enrollment & Instructor Scoping Workflow

### 5.1 Student Registration Auto-Linking & Direct Self-Enrollment Flow
1. **Account-to-Student Linking**: When a user registers via `POST /api/auth/register` with `role: "STUDENT"`, the backend automatically links an existing unlinked `students` record matching the email, or creates a new `students` profile linked via `students.user_id`.
2. **Personalized Discovery**: The student fetches `GET /api/dashboard/student`, receiving their `StudentDto`, credit/enrollment counts, active `enrollments`, and `availableCourses` (`OPEN` courses the student has not enrolled in yet).
3. **Direct Self-Enrollment (`POST /api/enrollments/self-enroll`)**:
   - Validates `courseId` (`@NotNull`) and resolves the authenticated student via `students.user_id`.
   - Verifies the course exists (`404 Not Found` otherwise), the student is not already enrolled (`409 Conflict`), the course status is `OPEN` (`400 Bad Request` otherwise), and seats remain (`enrolledCount < maxCapacity`, `400 Bad Request` if full).
   - Persists the `enrollments` row (`status = ENROLLED`, `grade = null`) within a transaction and returns `201 Created` with `EnrollmentDto`.

```mermaid
sequenceDiagram
    autonumber
    actor Student
    participant FE as Next.js Student Portal
    participant EnrCtrl as EnrollmentController
    participant EnrSvc as EnrollmentService (@Transactional)
    participant DB as PostgreSQL (students, courses, enrollments)

    Student->>FE: Open /dashboard (GET /api/dashboard/student)
    FE-->>Student: Show enrolled courses & OPEN availableCourses
    Student->>FE: Click "Enroll" on an open course
    FE->>EnrCtrl: POST /api/enrollments/self-enroll { courseId } + Bearer student_token
    EnrCtrl->>EnrSvc: selfEnroll(courseId)
    EnrSvc->>DB: Resolve Student by user_id & load Course by courseId
    EnrSvc->>EnrSvc: Validate course exists, not already enrolled, course=OPEN, seats>0
    alt Course not found
        EnrSvc-->>FE: 404 Not Found (ErrorResponse)
    else Already enrolled
        EnrSvc-->>FE: 409 Conflict (ErrorResponse)
    else Course closed or full
        EnrSvc-->>FE: 400 Bad Request (ErrorResponse)
    else Valid & eligible
        EnrSvc->>DB: INSERT enrollments (student_id, course_id, status=ENROLLED)
        DB-->>EnrSvc: Persisted Enrollment
        EnrSvc-->>FE: 201 Created (EnrollmentDto)
        FE-->>Student: Show success toast & update Enrolled badge / seat count
    end
```

### 5.2 Instructor Scoping Workflow
1. **Instructor Assignment (Admin)**: An `ADMIN` queries `GET /api/users/instructors` to retrieve active `INSTRUCTOR` accounts and sets `instructorUserId` when creating or updating courses (`POST / PUT /api/courses`).
2. **Scoped Queries**: Whenever an `INSTRUCTOR` calls:
   - `GET /api/dashboard/stats` -> computes counts, GPA, `studentsByStatus`, `topCourses`, and `recentStudents` exclusively across courses where `instructor_user_id == currentUser.id` (returns `scope: "INSTRUCTOR"`).
   - `GET /api/courses?mineOnly=true` -> filters the catalog to taught courses and sets `taughtByCurrentUser: true`.
   - `GET /api/courses/{id}` -> returns the full roster if `taughtByCurrentUser == true`, or `enrollments: []` if taught by another instructor.
   - `GET /api/students` & `GET /api/students/{id}` -> returns only students enrolled in at least one of the instructor's courses (with `enrollments` filtered to the instructor's courses).
   - `GET /api/enrollments` -> returns only records belonging to the instructor's courses.
   - `POST / PUT / DELETE /api/enrollments` -> verifies ownership of the target course and returns `403 Forbidden` if the instructor does not teach that course.

---

## 6. Monorepo Directory Structure

```text
Student_Enroll_System/
├── backend/                          # Spring Boot 3.4.x REST API (Java 21 / Maven)
│   ├── Dockerfile                    # Multi-stage Maven build -> Temurin 21 JRE Alpine
│   ├── pom.xml                       # Dependencies (Web, JPA, Security, Validation, JJWT, OpenAPI)
│   ├── .env.example                  # Backend environment variable template
│   └── src/
│       ├── main/
│       │   ├── java/com/gamage/sms/
│       │   │   ├── config/           # SecurityConfig, CORS, OpenAPI, DataSeeder
│       │   │   ├── controller/       # Health, Auth, Dashboard, Student, Course, Enrollment, User
│       │   │   ├── dto/              # Request & Response DTOs + PageResponse + ErrorResponse
│       │   │   ├── entity/           # User, Student, Course, Enrollment + Enums
│       │   │   ├── exception/        # GlobalExceptionHandler & domain exceptions
│       │   │   ├── repository/       # Spring Data JPA repositories & scoped aggregations
│       │   │   ├── security/         # JwtService, JwtAuthenticationFilter, CustomUserDetailsService
│       │   │   └── service/          # Business logic, scoping, direct self-enrollment workflows
│       │   └── resources/
│       │       └── application.yml   # Datasource, HikariCP, dev H2 profile, JWT, CORS, Swagger config
│       └── test/
│           ├── java/com/gamage/sms/  # MockMvc & SpringBootTest integration test suite
│           └── resources/
│               └── application-test.yml # H2 PostgreSQL-mode isolated test profile
├── frontend/                         # Next.js 15+ App Router (TypeScript + Tailwind CSS)
│   ├── package.json
│   ├── next.config.ts
│   ├── vercel.json                   # Vercel deployment configuration
│   ├── .env.example                  # Frontend environment variable template
│   └── src/
│       ├── app/                      # Routes: /, /login, /register, /dashboard, /students, /courses, /enrollments, /users
│       ├── components/               # AppShell, ProtectedRoute, modals, tables, badges, toasts
│       ├── context/                  # AuthContext (JWT hydration & /api/auth/me check)
│       ├── lib/                      # Axios client, interceptors, extractApiError helper
│       └── types/                    # TypeScript interfaces matching API_CONTRACT.md
├── database/                         # Raw PostgreSQL DDL & Seed Scripts for Supabase SQL Editor
│   ├── schema.sql                    # Idempotent 4-table DDL (users, students, courses, enrollments), indexes, triggers
│   └── seed.sql                      # Realistic demo users, students, courses, and enrollments
├── docs/                             # Engineering & Operational Documentation
│   ├── API_CONTRACT.md               # Single source of truth for DTOs, endpoints, RBAC, errors
│   ├── ARCHITECTURE.md               # This document
│   └── DEPLOYMENT.md                 # Production deployment guide (Supabase + Render/Railway + Vercel)
├── postman/                          # Automated API Verification Suite
│   ├── Student_Management_System.postman_collection.json
│   └── Student_Management_System.postman_environment.json
├── render.yaml                       # Render Infrastructure-as-Code Blueprint for backend
└── README.md                         # Project overview, quick start, testing, and links
```

---

## 7. Key Architectural Decisions

| Area | Decision | Rationale |
|---|---|---|
| **Authentication** | Stateless JWT (`HS256` via JJWT `0.12.6`) + BCrypt password hashing | Eliminates server-side session storage, simplifies horizontal scaling on Render/Railway, and integrates cleanly with Next.js & Postman clients. |
| **Role-Based Data Scoping** | Combine `@PreAuthorize` endpoint checks with service-layer scoping via `students.user_id` and `courses.instructor_user_id` | Prevents horizontal privilege escalation (students cannot see peers; instructors cannot see or mutate other instructors' rosters or enrollments). |
| **Direct Student Self-Enrollment** | Dedicated `@Transactional` `POST /api/enrollments/self-enroll` endpoint accepting `{ "courseId": number }` | Derives the target student strictly from the authenticated JWT (`students.user_id`), enforces `OPEN` status, seat capacity (`400`), and uniqueness (`409`), and prevents students from calling staff `POST /api/enrollments` (`403`). |
| **API Contract & Error Shape** | Uniform `ErrorResponse` JSON (`timestamp`, `status`, `error`, `message`, `path`, `fieldErrors`) for all `4xx`/`5xx` errors, including Security `401`/`403` | Gives the Next.js frontend and Postman tests a single deterministic error contract for both field-level validation feedback and global alert banners. |
| **Layered Backend Pattern** | Strict `Controller -> Service -> Repository -> Entity` separation with dedicated DTOs | Prevents leaking internal JPA entities (such as `passwordHash`) over JSON, decouples API contracts from table schemas, and keeps business rules testable. |
| **Pagination & Filtering** | Standardized `PageResponse<T>` envelope (`content`, `page`, `size`, `totalElements`, `totalPages`, `first`, `last`) | Prevents unbounded list queries as student and course records grow, while supporting live search, status/department/`mineOnly` filters, and sorting. |
| **Supabase Pooler & Dev Profile** | HikariCP with `prepareThreshold=0` for Supabase PostgreSQL plus an optional `dev` H2 PostgreSQL-mode profile | Ensures seamless JDBC operation behind Supabase Supavisor in production while enabling instant zero-config local demos via `-Dspring-boot.run.profiles=dev`. |
| **Idempotent Seeding** | `DataSeeder` (`CommandLineRunner`) gated by `app.seed.enabled` + SQL scripts in `database/` | Populates linked demo accounts, 8 students, 6 courses, and 12 enrollments automatically when empty without overwriting live data. |
| **Isolated Automated Testing** | Spring Boot integration tests run against in-memory H2 in `MODE=PostgreSQL` (`application-test.yml`) | Guarantees fast, deterministic CI/local `mvn test` execution with zero dependency on live Supabase network connectivity or mutable production data. |
| **OpenAPI / Swagger** | `springdoc-openapi-starter-webmvc-ui` exposed at `/swagger-ui/index.html` | Provides interactive, always-up-to-date API documentation alongside the Postman collection. |
