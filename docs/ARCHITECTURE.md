# System Architecture & Database Design

This document outlines the architecture, security flow, relational database schema, Role-Based Access Control (RBAC) & data scoping model, Student Paid Self-Enrollment & Instructor Scoping workflows, and engineering design decisions for the **Student Management System (SMS)**.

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
        Services["Service Layer (RBAC Scoping, Payments & Validation)"]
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
        Postgres[("PostgreSQL Database (users, students, courses, payments, enrollments)")]
        Pooler --> Postgres
    end

    Browser -->|"HTTPS"| NextApp
    AxiosClient -->|"REST JSON + Bearer JWT"| SecurityChain
    Postman -->|"REST JSON + Bearer JWT"| SecurityChain
    Repositories -->|"JDBC + HikariCP (prepareThreshold=0)"| Pooler
```

### Tier Responsibilities
1. **Presentation Tier (`frontend/`)**: Next.js App Router application built with TypeScript, Tailwind CSS, Lucide icons, and Axios. Manages JWT persistence, role-specific dashboards and navigation (Student self-service portal, Instructor scoped workspace, Admin control plane), paid self-enrollment checkout flows, form validation, loading skeletons, and user feedback toasts.
2. **Application Tier (`backend/`)**: Spring Boot 3.4.x REST API targeting Java 21. Enforces stateless JWT authentication, `@PreAuthorize` RBAC rules, service-layer row-level data scoping, Jakarta Bean Validation, atomic payment & enrollment transactions, course seat capacity and duplicate checks, pagination/filtering, OpenAPI documentation, and global error formatting.
3. **Persistence Tier (`database/` on Supabase PostgreSQL)**: Managed PostgreSQL database storing five normalized tables (`users`, `students`, `courses`, `payments`, `enrollments`) with foreign key constraints (`CASCADE` / `SET NULL`), composite unique constraints, indexes, and automatic `updated_at` triggers. An optional Spring `dev` profile runs against an in-memory H2 database in PostgreSQL compatibility mode for zero-config local execution.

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
        User->>FE: Trigger action (e.g., GET /api/students or POST /api/payments/pay-and-enroll)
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

The relational schema consists of five core tables in PostgreSQL: `users`, `students`, `courses`, `payments`, and `enrollments`.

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
        NUMERIC_10_2 fee "NOT NULL DEFAULT 250.00 (>= 0.00)"
        VARCHAR_20 status "NOT NULL DEFAULT OPEN"
        TIMESTAMPTZ created_at "NOT NULL DEFAULT NOW()"
        TIMESTAMPTZ updated_at "NOT NULL DEFAULT NOW()"
    }

    payments {
        BIGSERIAL id PK
        BIGINT student_id FK "NOT NULL -> students.id ON DELETE CASCADE"
        BIGINT course_id FK "NOT NULL -> courses.id ON DELETE CASCADE"
        NUMERIC_10_2 amount "NOT NULL (>= 0.00)"
        VARCHAR_10 currency "NOT NULL DEFAULT USD"
        VARCHAR_30 payment_method "NOT NULL (CARD, BANK_TRANSFER, ONLINE_WALLET)"
        VARCHAR_4 card_last4 "NULL"
        VARCHAR_120 card_holder_name "NULL"
        VARCHAR_60 transaction_reference UK "NOT NULL, UNIQUE (e.g. PAY-2026-A1B2C3D4)"
        VARCHAR_20 status "NOT NULL DEFAULT PAID (PAID, FAILED, REFUNDED)"
        TIMESTAMPTZ paid_at "NOT NULL DEFAULT NOW()"
    }

    enrollments {
        BIGSERIAL id PK
        BIGINT student_id FK "NOT NULL -> students.id ON DELETE CASCADE"
        BIGINT course_id FK "NOT NULL -> courses.id ON DELETE CASCADE"
        TIMESTAMPTZ enrolled_at "NOT NULL DEFAULT NOW()"
        VARCHAR_5 grade "NULL (A, A-, B+, B, C, D, F, IP)"
        VARCHAR_20 status "NOT NULL DEFAULT ENROLLED"
        BIGINT payment_id FK "NULL -> payments.id ON DELETE SET NULL"
        VARCHAR_20 payment_status "NOT NULL DEFAULT PAID (PAID, WAIVED, PENDING)"
    }

    users |o--o| students : "links account (user_id)"
    users |o--o{ courses : "teaches (instructor_user_id)"
    students ||--o{ payments : "pays tuition"
    courses ||--o{ payments : "receives fee"
    students ||--o{ enrollments : "enrolls in (UNIQUE student_id, course_id)"
    courses ||--o{ enrollments : "tracks roster"
    payments |o--o| enrollments : "settles enrollment (payment_id)"
```

### Schema Design Highlights
- **Identity & Ownership Links**:
  - `students.user_id` (`UNIQUE FK -> users(id) ON DELETE SET NULL`) maps each `STUDENT` login to their personal academic profile, enabling strict self-only data isolation.
  - `courses.instructor_user_id` (`FK -> users(id) ON DELETE SET NULL`) assigns a course to an `INSTRUCTOR` user account, driving instructor-scoped dashboards, student rosters, enrollments, and payment visibility.
- **Tuition Fees & Payment Traceability**:
  - `courses.fee` (`NUMERIC(10,2) NOT NULL DEFAULT 250.00`, `>= 0.00`) stores the course tuition fee charged during self-enrollment.
  - `payments` records immutable transaction metadata (`amount`, `currency`, `payment_method`, PCI-safe `card_last4`, `card_holder_name`, unique `transaction_reference`, `status`, `paid_at`) linked to `students(id)` and `courses(id)` with `ON DELETE CASCADE`.
  - `enrollments.payment_id` (`FK -> payments(id) ON DELETE SET NULL`) and `enrollments.payment_status` (`PAID`, `WAIVED`, `PENDING`) link every enrollment directly to its payment settlement status.
- **Referential Integrity & Duplicate Prevention**:
  - `enrollments.student_id` and `enrollments.course_id` enforce foreign keys with `ON DELETE CASCADE` plus a composite unique constraint `UNIQUE (student_id, course_id)` backed by a service-layer check returning `409 Conflict`.
- **Domain Constraints & Enums**:
  - `users.role`: `ADMIN`, `INSTRUCTOR`, `STUDENT`
  - `students.status`: `ACTIVE`, `INACTIVE`, `GRADUATED`, `SUSPENDED`
  - `students.gpa`: `NUMERIC(3,2)` within `[0.00, 4.00]`
  - `courses.status`: `OPEN`, `CLOSED`, `ARCHIVED`
  - `courses.credits`: `1..12`, `courses.max_capacity`: `1..500`, `courses.fee`: `>= 0.00`
  - `payments.payment_method`: `CARD`, `BANK_TRANSFER`, `ONLINE_WALLET`
  - `payments.status`: `PAID`, `FAILED`, `REFUNDED`
  - `enrollments.status`: `ENROLLED`, `COMPLETED`, `DROPPED`
  - `enrollments.payment_status`: `PAID`, `WAIVED`, `PENDING`
- **Audit Timestamps**: `created_at`, `updated_at`, `enrolled_at`, and `paid_at` use `TIMESTAMPTZ` (UTC ISO-8601) managed via PostgreSQL triggers (`database/schema.sql`) and JPA lifecycle callbacks.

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
| `POST /api/payments/pay-and-enroll` | No (`401`) | **Pay course fee & enroll self** | No (`403`) | Pay & enroll for specified `studentId` |
| `GET /api/payments` | No (`401`) | **Own payments only** | **Payments for own courses only** | **All payments** |
| `GET /api/enrollments` | No (`401`) | **Own enrollments only** | **Enrollments in own courses only** | **All enrollments** |
| `POST /api/enrollments` | No (`401`) | **No (`403` — must pay via `/api/payments/pay-and-enroll`)** | Enroll into own courses | All courses |
| `PUT / DELETE /api/enrollments/{id}` | No (`401`) | No (`403`) | **Own courses only (`403` for others)** | All |
| `GET /api/users`, `GET /api/users/instructors`, `PATCH /api/users/{id}/role`, `PATCH /api/users/{id}/status` | No (`401`) | No (`403`) | No (`403`) | Yes |

### Role Summary
- **`ADMIN`**: Full platform administration — global dashboard metrics (`totalRevenue`, `totalPayments`, all students/courses), full CRUD on students and courses (including setting course `fee` and assigning `instructorUserId` via `GET /api/users/instructors`), managing all enrollments and payments (including paying & enrolling on behalf of a student), and administering system users.
- **`INSTRUCTOR`**: Course-scoped academic operations — dashboard metrics, student directory, enrollments, and payment records are strictly scoped to courses where `courses.instructor_user_id == currentUser.id`. Viewing another instructor's course via `GET /api/courses/{id}` returns course metadata with `enrollments: []` and `taughtByCurrentUser: false` so peer rosters are never leaked. Mutating enrollments for non-owned courses returns `403 Forbidden`.
- **`STUDENT`**: Private self-service academic portal — accesses personal KPIs, enrolled courses, open catalog, and receipts via `GET /api/dashboard/student`, `GET /api/courses`, `GET /api/enrollments`, and `GET /api/payments`. Cannot view other students (`GET /api/students` -> `403`), cannot view staff stats (`GET /api/dashboard/stats` -> `403`), and cannot bypass tuition payment (`POST /api/enrollments` -> `403`); must enroll via `POST /api/payments/pay-and-enroll`.

---

## 5. Student Paid Self-Enrollment & Instructor Scoping Workflow

### 5.1 Student Registration Auto-Linking & Paid Self-Enrollment Flow
1. **Account-to-Student Linking**: When a user registers via `POST /api/auth/register` with `role: "STUDENT"`, the backend automatically links an existing unlinked `students` record matching the email, or creates a new `students` profile linked via `students.user_id`.
2. **Personalized Discovery**: The student fetches `GET /api/dashboard/student`, receiving their `StudentDto`, credit/payment totals, active `enrollments`, `recentPayments`, and `availableCourses` (`OPEN` courses the student has not enrolled in yet).
3. **Atomic Pay & Enroll (`POST /api/payments/pay-and-enroll`)**:
   - Validates `courseId` and `paymentMethod` (`CARD`, `BANK_TRANSFER`, `ONLINE_WALLET`). For `CARD`, requires `cardHolderName` and a 12–19 digit `cardNumber` (spaces/hyphens stripped; only `cardLast4` is persisted — full card numbers are never stored).
   - Verifies the course is `OPEN` (`400 Bad Request` otherwise), has remaining seats (`enrolledCount < maxCapacity`, `400 Bad Request` if full), and the student is not already enrolled (`409 Conflict`).
   - Within a single database transaction, creates the `payments` row (`status = PAID`, unique `transactionReference` like `PAY-2026-A1B2C3D4`, `amount = course.fee`) and the linked `enrollments` row (`status = ENROLLED`, `paymentStatus = PAID`, `paymentId = payment.id`).
   - Returns `201 Created` with `PayAndEnrollResponse { payment, enrollment }`.

```mermaid
sequenceDiagram
    autonumber
    actor Student
    participant FE as Next.js Student Portal
    participant PayCtrl as PaymentController
    participant PaySvc as PaymentService (@Transactional)
    participant DB as PostgreSQL (courses, payments, enrollments)

    Student->>FE: Open /dashboard (GET /api/dashboard/student)
    FE-->>Student: Show enrolled courses, payments & OPEN availableCourses with fees
    Student->>FE: Select course & submit payment form (CARD / BANK_TRANSFER / ONLINE_WALLET)
    FE->>PayCtrl: POST /api/payments/pay-and-enroll + Bearer student_token
    PayCtrl->>PaySvc: payAndEnroll(currentUser, request)
    PaySvc->>DB: Resolve Student by user_id & load Course by courseId
    PaySvc->>PaySvc: Validate paymentMethod/card, course=OPEN, seats>0, not already enrolled
    alt Course closed/full or invalid card
        PaySvc-->>FE: 400 Bad Request (ErrorResponse)
    else Already enrolled
        PaySvc-->>FE: 409 Conflict (ErrorResponse)
    else Valid & eligible
        PaySvc->>DB: INSERT payments (amount=course.fee, card_last4, PAY-2026-XXXXXXXX, PAID)
        PaySvc->>DB: INSERT enrollments (status=ENROLLED, payment_status=PAID, payment_id)
        DB-->>PaySvc: Committed Payment & Enrollment
        PaySvc-->>FE: 201 Created { payment, enrollment }
        FE-->>Student: Display receipt & updated enrollment
    end
```

### 5.2 Instructor Scoping Workflow
1. **Instructor Assignment (Admin)**: An `ADMIN` queries `GET /api/users/instructors` to retrieve active `INSTRUCTOR` accounts and sets `instructorUserId` when creating or updating courses (`POST / PUT /api/courses`).
2. **Scoped Queries**: Whenever an `INSTRUCTOR` calls:
   - `GET /api/dashboard/stats` -> computes counts, GPA, `totalRevenue`, `totalPayments`, `topCourses`, and `recentStudents` exclusively across courses where `instructor_user_id == currentUser.id` (returns `scope: "INSTRUCTOR"`).
   - `GET /api/courses?mineOnly=true` -> filters the catalog to taught courses and sets `taughtByCurrentUser: true`.
   - `GET /api/courses/{id}` -> returns the full roster if `taughtByCurrentUser == true`, or `enrollments: []` if taught by another instructor.
   - `GET /api/students` & `GET /api/students/{id}` -> returns only students enrolled in at least one of the instructor's courses (with `enrollments` and `payments` filtered to the instructor's courses).
   - `GET /api/enrollments` & `GET /api/payments` -> returns only records belonging to the instructor's courses.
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
│       │   │   ├── controller/       # Health, Auth, Dashboard, Student, Course, Payment, Enrollment, User
│       │   │   ├── dto/              # Request & Response DTOs + PageResponse + ErrorResponse
│       │   │   ├── entity/           # User, Student, Course, Payment, Enrollment + Enums
│       │   │   ├── exception/        # GlobalExceptionHandler & domain exceptions
│       │   │   ├── repository/       # Spring Data JPA repositories & scoped aggregations
│       │   │   ├── security/         # JwtService, JwtAuthenticationFilter, CustomUserDetailsService
│       │   │   └── service/          # Business logic, scoping, atomic pay-and-enroll workflows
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
│       ├── app/                      # Routes: /, /login, /register, /dashboard, /students, /courses, /enrollments, /payments, /users
│       ├── components/               # AppShell, ProtectedRoute, payment modals, tables, badges, toasts
│       ├── context/                  # AuthContext (JWT hydration & /api/auth/me check)
│       ├── lib/                      # Axios client, interceptors, extractApiError helper
│       └── types/                    # TypeScript interfaces matching API_CONTRACT.md
├── database/                         # Raw PostgreSQL DDL & Seed Scripts for Supabase SQL Editor
│   ├── schema.sql                    # Idempotent tables (incl. payments), constraints, indexes, triggers
│   └── seed.sql                      # Realistic demo users, students, courses (w/ fees), payments, enrollments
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
| **Role-Based Data Scoping** | Combine `@PreAuthorize` endpoint checks with service-layer scoping via `students.user_id` and `courses.instructor_user_id` | Prevents horizontal privilege escalation (students cannot see peers; instructors cannot see or mutate other instructors' rosters or payments). |
| **Atomic Paid Self-Enrollment** | Single `@Transactional` `POST /api/payments/pay-and-enroll` operation storing only `cardLast4` | Guarantees no paid-without-enrolled or enrolled-without-paid drift, blocks direct `POST /api/enrollments` for `STUDENT`, and avoids persisting sensitive full PAN numbers. |
| **API Contract & Error Shape** | Uniform `ErrorResponse` JSON (`timestamp`, `status`, `error`, `message`, `path`, `fieldErrors`) for all `4xx`/`5xx` errors, including Security `401`/`403` | Gives the Next.js frontend and Postman tests a single deterministic error contract for both field-level validation feedback and global alert banners. |
| **Layered Backend Pattern** | Strict `Controller -> Service -> Repository -> Entity` separation with dedicated DTOs | Prevents leaking internal JPA entities (such as `passwordHash`) over JSON, decouples API contracts from table schemas, and keeps business rules testable. |
| **Pagination & Filtering** | Standardized `PageResponse<T>` envelope (`content`, `page`, `size`, `totalElements`, `totalPages`, `first`, `last`) | Prevents unbounded list queries as student and course records grow, while supporting live search, status/department/`mineOnly` filters, and sorting. |
| **Supabase Pooler & Dev Profile** | HikariCP with `prepareThreshold=0` for Supabase PostgreSQL plus an optional `dev` H2 PostgreSQL-mode profile | Ensures seamless JDBC operation behind Supabase Supavisor in production while enabling instant zero-config local demos via `-Dspring-boot.run.profiles=dev`. |
| **Idempotent Seeding** | `DataSeeder` (`CommandLineRunner`) gated by `app.seed.enabled` + SQL scripts in `database/` | Populates linked demo accounts, 8 students, 6 priced courses, 12 paid payments, and 12 paid enrollments automatically when empty without overwriting live data. |
| **Isolated Automated Testing** | Spring Boot integration tests run against in-memory H2 in `MODE=PostgreSQL` (`application-test.yml`) | Guarantees fast, deterministic CI/local `mvn test` execution with zero dependency on live Supabase network connectivity or mutable production data. |
| **OpenAPI / Swagger** | `springdoc-openapi-starter-webmvc-ui` exposed at `/swagger-ui/index.html` | Provides interactive, always-up-to-date API documentation alongside the Postman collection. |
