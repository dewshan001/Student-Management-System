# System Architecture & Database Design

This document outlines the Day 1 architecture, security flow, relational database schema, Role-Based Access Control (RBAC) model, and engineering design decisions for the **Student Management System (SMS)**.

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
        Services["Service Layer + Jakarta Validation"]
        Repositories["Spring Data JPA Repositories"]
        ExceptionHandler["GlobalExceptionHandler (Standard Error JSON)"]
        SecurityChain --> JwtFilter
        JwtFilter --> Controllers
        Controllers --> Services
        Services --> Repositories
        Controllers -. "4xx / 5xx" .-> ExceptionHandler
    end

    subgraph DataTier["Persistence Tier (Supabase)"]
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
1. **Presentation Tier (`frontend/`)**: Next.js App Router SPA/SSR application built with TypeScript, Tailwind CSS, Lucide icons, and Axios. Manages JWT persistence, dynamic role-based navigation/actions, form validation, loading skeletons, and user feedback toasts.
2. **Application Tier (`backend/`)**: Spring Boot 3.4.x REST API targeting Java 21. Enforces stateless JWT authentication, `@PreAuthorize` RBAC rules, Jakarta Bean Validation, business invariants (e.g., course seat capacity, duplicate enrollment checks), pagination/filtering, OpenAPI documentation, and global error formatting.
3. **Persistence Tier (`database/` on Supabase PostgreSQL)**: Managed PostgreSQL database storing normalized academic entities with foreign key cascades, composite unique constraints, indexes, and automatic `updated_at` triggers.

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
            FE-->>User: Redirect to /dashboard
        end
    end

    rect rgb(240, 253, 244)
        Note over User,DB: Phase 2 - Authenticated & RBAC-Protected Request
        User->>FE: Trigger action (e.g., POST /api/courses)
        FE->>Filter: Request + Authorization: Bearer <jwt>
        Filter->>Jwt: Extract & validate signature / expiration
        alt Missing, malformed, or expired JWT
            Filter-->>FE: 401 Unauthorized (AuthenticationEntryPoint JSON)
            FE->>FE: Clear auth state & redirect to /login
        else Valid JWT
            Filter->>DB: Load UserDetails & GrantedAuthority (ROLE_<ROLE>)
            Filter->>Ctrl: Populate SecurityContextHolder & forward
            Ctrl->>Ctrl: Evaluate @PreAuthorize (RBAC Policy)
            alt Insufficient role (e.g., STUDENT creating course)
                Ctrl-->>FE: 403 Forbidden (AccessDeniedHandler JSON)
                FE-->>User: Show Access Denied notice
            else Authorized
                Ctrl->>DB: Execute Service & JPA Repository operation
                DB-->>Ctrl: Persisted Entity / Projection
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

    students ||--o{ enrollments : "enrolls in (UNIQUE student_id, course_id)"
    courses ||--o{ enrollments : "tracks roster"
```

### Schema Design Highlights
- **Referential Integrity**: `enrollments.student_id` and `enrollments.course_id` enforce foreign key constraints with `ON DELETE CASCADE`, ensuring deleting a student or course automatically cleans up orphan enrollment records.
- **Duplicate Enrollment Prevention**: A composite unique constraint `UNIQUE (student_id, course_id)` prevents a student from enrolling in the same course twice at the database level, backed by a service-layer check that returns `409 Conflict`.
- **Domain Constraints & Enums**:
  - `users.role`: `ADMIN`, `INSTRUCTOR`, `STUDENT`
  - `students.status`: `ACTIVE`, `INACTIVE`, `GRADUATED`, `SUSPENDED`
  - `students.gpa`: `NUMERIC(3,2)` within `[0.00, 4.00]`
  - `courses.status`: `OPEN`, `CLOSED`, `ARCHIVED`
  - `courses.credits`: `1..12`, `courses.max_capacity`: `1..500`
  - `enrollments.status`: `ENROLLED`, `COMPLETED`, `DROPPED`
- **Audit Timestamps**: `created_at` and `updated_at` use `TIMESTAMPTZ` (UTC ISO-8601) managed via PostgreSQL triggers (`database/schema.sql`) and JPA lifecycle callbacks.

---

## 4. Role-Based Access Control (RBAC) Permission Matrix

Access is enforced on both the **Backend** (Spring Security `@PreAuthorize` / `SecurityFilterChain`, authoritative) and the **Frontend** (conditional navigation, button visibility, and route guards for clean UX).

| Endpoint Group | HTTP Methods | Public | `STUDENT` | `INSTRUCTOR` | `ADMIN` |
|---|---|---:|---:|---:|---:|
| **Health** (`/api/health`) | `GET` | Yes | Yes | Yes | Yes |
| **Auth** (`/api/auth/register`, `/api/auth/login`) | `POST` | Yes | Yes | Yes | Yes |
| **Current User** (`/api/auth/me`) | `GET` | No (`401`) | Yes | Yes | Yes |
| **Dashboard** (`/api/dashboard/stats`) | `GET` | No (`401`) | Yes | Yes | Yes |
| **Students Read** (`/api/students`, `/api/students/{id}`) | `GET` | No (`401`) | Yes | Yes | Yes |
| **Students Write** (`/api/students`, `/api/students/{id}`) | `POST`, `PUT` | No (`401`) | No (`403`) | Yes | Yes |
| **Students Delete** (`/api/students/{id}`) | `DELETE` | No (`401`) | No (`403`) | No (`403`) | Yes |
| **Courses Read** (`/api/courses`, `/api/courses/{id}`) | `GET` | No (`401`) | Yes | Yes | Yes |
| **Courses Write & Delete** (`/api/courses`, `/api/courses/{id}`) | `POST`, `PUT`, `DELETE` | No (`401`) | No (`403`) | No (`403`) | Yes |
| **Enrollments Read** (`/api/enrollments/**`) | `GET` | No (`401`) | Yes | Yes | Yes |
| **Enrollments Manage** (`/api/enrollments`, `/api/enrollments/{id}`) | `POST`, `PUT`, `DELETE` | No (`401`) | No (`403`) | Yes | Yes |
| **User & Role Admin** (`/api/users`, `/api/users/{id}/role`, `/api/users/{id}/status`) | `GET`, `PATCH` | No (`401`) | No (`403`) | No (`403`) | Yes |

### Role Summary
- **`ADMIN`**: Full platform administration — manage all students, courses, enrollments, and system users (role assignment and account activation/deactivation).
- **`INSTRUCTOR`**: Academic operations — view dashboard and catalogs, create and update student profiles, enroll/drop students in open courses, and record grades/enrollment statuses. Cannot delete students, manage courses, or administer users.
- **`STUDENT`**: Read-only academic portal — view dashboard metrics, student directory, course catalog, and enrollment records. All write/admin endpoints return `403 Forbidden`.

---

## 5. Monorepo Directory Structure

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
│       │   │   ├── repository/       # Spring Data JPA repositories & aggregations
│       │   │   ├── security/         # JwtService, JwtAuthenticationFilter, CustomUserDetailsService
│       │   │   └── service/          # Business logic, capacity checks, transactional workflows
│       │   └── resources/
│       │       └── application.yml   # Datasource, HikariCP, JWT, CORS, Swagger config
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
│       ├── app/                      # Routes: /, /login, /register, /dashboard, /students, /courses, /users
│       ├── components/               # AppShell, ProtectedRoute, modals, tables, badges, toasts
│       ├── context/                  # AuthContext (JWT hydration & /api/auth/me check)
│       ├── lib/                      # Axios client, interceptors, extractApiError helper
│       └── types/                    # TypeScript interfaces matching API_CONTRACT.md
├── database/                         # Raw PostgreSQL DDL & Seed Scripts for Supabase SQL Editor
│   ├── schema.sql                    # Idempotent tables, constraints, indexes, triggers
│   └── seed.sql                      # Realistic demo users, students, courses, enrollments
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

## 6. Key Architectural Decisions

| Area | Decision | Rationale |
|---|---|---|
| **Authentication** | Stateless JWT (`HS256` via JJWT `0.12.6`) + BCrypt password hashing | Eliminates server-side session storage, simplifies horizontal scaling on Render/Railway, and integrates cleanly with Next.js & Postman clients. |
| **API Contract & Error Shape** | Uniform `ErrorResponse` JSON (`timestamp`, `status`, `error`, `message`, `path`, `fieldErrors`) for all `4xx`/`5xx` errors, including Security `401`/`403` | Gives the Next.js frontend and Postman tests a single deterministic error contract for both field-level validation feedback and global alert banners. |
| **Layered Backend Pattern** | Strict `Controller -> Service -> Repository -> Entity` separation with dedicated DTOs | Prevents leaking internal JPA entities (such as `passwordHash`) over JSON, decouples API contracts from table schemas, and keeps business rules testable. |
| **Pagination & Filtering** | Standardized `PageResponse<T>` envelope (`content`, `page`, `size`, `totalElements`, `totalPages`, `first`, `last`) | Prevents unbounded list queries as student and course records grow, while supporting live search, status/department filters, and sorting. |
| **Supabase Pooler Compatibility** | HikariCP configured with `prepareThreshold=0` and conservative pool sizing | Ensures seamless JDBC operation behind Supabase's Supavisor connection pooler (Session/Transaction modes) and prevents prepared-statement collisions on free-tier PostgreSQL plans. |
| **Idempotent Seeding** | `DataSeeder` (`CommandLineRunner`) gated by `app.seed.enabled` + SQL scripts in `database/` | Allows instant local and cloud onboarding with pre-populated demo accounts and realistic academic data without overwriting existing records on restarts. |
| **Isolated Automated Testing** | Spring Boot integration tests run against in-memory H2 in `MODE=PostgreSQL` (`application-test.yml`) | Guarantees fast, deterministic CI/local `mvn test` execution with zero dependency on live Supabase network connectivity or mutable production data. |
| **OpenAPI / Swagger** | `springdoc-openapi-starter-webmvc-ui` exposed at `/swagger-ui/index.html` | Provides interactive, always-up-to-date API documentation alongside the Postman collection. |
