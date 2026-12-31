# Student Management System (SMS)

![Next.js](https://img.shields.io/badge/Next.js-15%2B%20App%20Router-000000?logo=nextdotjs&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?logo=typescript&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind%20CSS-38B2AC?logo=tailwindcss&logoColor=white)
![Spring Boot](https://img.shields.io/badge/Spring%20Boot-3.4.x-6DB33F?logo=springboot&logoColor=white)
![Java](https://img.shields.io/badge/Java-21-ED8B00?logo=openjdk&logoColor=white)
![Supabase](https://img.shields.io/badge/Supabase-PostgreSQL-3ECF8E?logo=supabase&logoColor=white)
![JWT](https://img.shields.io/badge/Auth-JWT%20RBAC-4F46E5)
![Postman](https://img.shields.io/badge/QA-Postman%20v2.1-FF6C37?logo=postman&logoColor=white)

A full-stack **Student Management System** built for the **Gamage Recruiters (PVT) Ltd. 5-Day Full Stack Development Onboarding Task** using **Next.js (TypeScript + Tailwind CSS)**, **Spring Boot 3 (Java 21 + Spring Security + JWT)**, and **Supabase PostgreSQL** — complete with **role-scoped dashboards**, **instructor course scoping**, and **atomic paid course self-enrollment**.

---

## Mock Login Credentials (Demo Accounts)

Use any of the seeded mock accounts below to sign in at `/login` (or click the one-click **Demo Credentials** buttons on the Login page):

| Role | Name | Email | Password | Access Summary |
|---|---|---|---|---|
| **Admin** | System Administrator | `admin@sms.edu` | `Admin@123` | Full access to all students, courses, fees, payments, revenue, and user roles |
| **Instructor** | Dr. Nimal Fernando | `instructor@sms.edu` | `Instructor@123` | Sees only assigned courses (`CS101`, `SE301`), enrolled students, and grades |
| **Student** | Amal Silva (`STU-2026-001`) | `student@sms.edu` | `Student@123` | Personal Student Dashboard, enrolled courses, payment receipts, and **Pay & Enroll** |

**Mock Payment Card (for testing Student Pay & Enroll):**
- **Card Number:** `4242 4242 4242 4242` *(any 16-digit number works — only the last 4 digits are stored)*
- **Expiry:** Any future date (e.g., `12/28`) &nbsp;|&nbsp; **CVC:** Any 3 digits (e.g., `123`)
- **Other Supported Methods:** `ONLINE_WALLET` and `BANK_TRANSFER`

*(You can also register brand-new accounts at `/register`; new `STUDENT` accounts automatically receive a linked `Student` profile.)*

---

## Key Features (Mapped to 5-Day Onboarding Deliverables)

| Day | Milestone | Implemented Deliverables |
|---|---|---|
| **Day 1** | Planning & Environment Setup | 3-tier architecture design, 5-table ER diagram, monorepo layout (`backend/`, `frontend/`, `database/`, `docs/`, `postman/`), Supabase PostgreSQL connection + optional zero-config `dev` H2 profile |
| **Day 2** | Database Design & Backend Core | Idempotent PostgreSQL schema & seed scripts (`users`, `students`, `courses`, `payments`, `enrollments`), course fees & instructor/student user links, Spring Data JPA repositories, paginated search/filter CRUD APIs, atomic Pay & Self-Enroll workflow, capacity & duplicate checks, OpenAPI/Swagger UI |
| **Day 3** | Frontend UI & API Integration | Responsive Next.js App Router with role-tailored views: Student Dashboard & Paid Self-Enrollment checkout, Instructor-scoped Dashboard/Students/Courses/Enrollments/Payments, Admin Control Plane & Instructor assignment; Axios interceptors, loading skeletons, retryable error banners, and toasts |
| **Day 4** | Authentication, Validation & Security | Stateless HS256 JWT authentication, BCrypt password hashing, auto-linking Student registration (`user_id`), strict 3-role RBAC & row-level data scoping (`ADMIN`, `INSTRUCTOR`, `STUDENT`), PCI-safe card last-4 storage, Jakarta Bean Validation with `fieldErrors`, uniform JSON error handling (`400`/`401`/`403`/`404`/`409`) |
| **Day 5** | Testing, QA & Cloud Deployment | Spring Boot MockMvc integration test suite (H2 PostgreSQL mode), Postman v2.1 collection covering Payments, Paid Self-Enrollment, role-scoping & `403` security assertions, Docker & `render.yaml` backend config, Vercel frontend config, complete documentation |

---

## System Architecture

```mermaid
flowchart LR
    User["Browser / Postman"] -->|"HTTPS"| Frontend["Next.js 15+ Frontend (Vercel)"]
    Frontend -->|"REST JSON + Bearer JWT"| Security["Spring Security + JwtAuthenticationFilter"]
    Security -->|"RBAC @PreAuthorize + Data Scoping"| Backend["Spring Boot 3.4 REST API (Render / Railway)"]
    Backend -->|"JDBC + HikariCP (SSL)"| Database[("Supabase PostgreSQL")]
```

For detailed sequence diagrams, the 5-table database ER diagram, the Paid Self-Enrollment & Instructor Scoping workflows, and architectural decision records, see [docs/ARCHITECTURE.md](./docs/ARCHITECTURE.md).

---

## Repository Structure

```text
Student_Enroll_System/
├── backend/              # Spring Boot 3.4.x REST API (Java 21, Maven, Dockerfile, JUnit tests)
├── frontend/             # Next.js 15+ App Router UI (TypeScript, Tailwind CSS, Axios, Lucide)
├── database/             # Supabase PostgreSQL schema.sql & seed.sql
├── docs/
│   ├── API_CONTRACT.md   # Shared DTOs, endpoints, status codes, and RBAC/scoping contract
│   ├── ARCHITECTURE.md   # System architecture, JWT & payment sequences, ER diagram & design decisions
│   ├── DEPLOYMENT.md     # Production deployment guide (Supabase + Render/Railway + Vercel)
│   └── project-file-guide.html # Beginner-friendly interactive HTML guide explaining every file in the repo
├── postman/              # Postman v2.1.0 collection & environment with automated assertions
├── render.yaml           # Render Infrastructure-as-Code Blueprint for Docker deployment
└── README.md             # Project overview & quick start
```

---

## Prerequisites & Quick Start

### Prerequisites
- **Java JDK 21+** (works on JDK 21 / 22)
- **Apache Maven 3.9+**
- **Node.js 20+** and **npm**
- **Supabase** PostgreSQL project (or local PostgreSQL 15+), **or** use the built-in zero-config `dev` H2 profile below

### 1. Database Setup (Supabase PostgreSQL)
1. Create a project on [Supabase](https://supabase.com/).
2. Open the **Supabase SQL Editor** and execute:
   - [`database/schema.sql`](./database/schema.sql) — creates `users`, `students`, `courses`, `payments`, `enrollments`, indexes, constraints, and `updated_at` triggers.
   - [`database/seed.sql`](./database/seed.sql) *(optional — the backend `DataSeeder` also seeds demo data automatically when `APP_SEED_ENABLED=true` and tables are empty)*.

### 2. Backend Setup (Spring Boot — Port `8080`)

#### Option A: Connect to Supabase PostgreSQL (Default Profile)
1. Copy `backend/.env.example` to `backend/.env` and fill in your Supabase database credentials and JWT secret:
   ```bash
   cp backend/.env.example backend/.env
   ```
2. Start the Spring Boot server:
   ```bash
   cd backend
   mvn spring-boot:run
   ```

#### Option B: Zero-Config Local Development (`dev` Profile — In-Memory H2)
Want to run and test locally without configuring Supabase or PostgreSQL? Activate the built-in `dev` profile (in-memory H2 in PostgreSQL compatibility mode with auto-seeded demo data):
```bash
cd backend
mvn spring-boot:run "-Dspring-boot.run.profiles=dev"
```
*(Windows PowerShell: ensure `$env:JAVA_HOME` points to JDK 21+, e.g. `$env:JAVA_HOME="C:\Program Files\Java\jdk-22"`.)*

3. Verify the API is running:
   - Health Check: `http://localhost:8080/api/health`
   - Swagger UI: `http://localhost:8080/swagger-ui/index.html`

### 3. Frontend Setup (Next.js — Port `3000`)
1. Copy `frontend/.env.example` to `frontend/.env.local` (defaults to `http://localhost:8080/api`):
   ```bash
   cp frontend/.env.example frontend/.env.local
   ```
2. Install dependencies and start the development server:
   ```bash
   cd frontend
   npm install
   npm run dev
   ```
3. Open `http://localhost:3000` in your browser.

---

## Environment Variables

> [!WARNING]
> Never commit real credentials or `.env` / `.env.local` files to version control.

### Backend (`backend/.env`)

| Variable | Required | Default | Description |
|---|---|---|---|
| `SPRING_PROFILES_ACTIVE` | Optional | `default` | Active Spring profile (`dev` for zero-config in-memory H2, `prod` for cloud, `test` for JUnit tests) |
| `SERVER_PORT` | Optional | `8080` | Server HTTP port (`PORT` is automatically honored in Docker/Render) |
| `SMS_DB_URL` (or `DB_URL`) | **Yes** *(unless `dev`)* | — | JDBC PostgreSQL URL (`SMS_DB_*` takes precedence over global OS `DB_*` env vars; use Session Pooler `?sslmode=require&prepareThreshold=0` on IPv4 hosts) |
| `SMS_DB_USERNAME` (or `DB_USERNAME`) | **Yes** *(unless `dev`)* | — | Database user (`postgres.<project-ref>` for Supabase Session Pooler, or `postgres` for Direct) |
| `SMS_DB_PASSWORD` (or `DB_PASSWORD`) | **Yes** *(unless `dev`)* | — | Database password (`<your-supabase-password>`) |
| `JWT_SECRET` | **Yes** | Dev fallback | Secret signing key (>= 32 characters for HS256) |
| `JWT_EXPIRATION_MS` | Optional | `86400000` | JWT token lifetime in milliseconds (24 hours) |
| `CORS_ALLOWED_ORIGINS` | **Yes** | `http://localhost:3000` | Comma-separated allowed frontend origins |
| `APP_SEED_ENABLED` | Optional | `true` | Enables idempotent seeding of demo accounts & sample data on startup |

### Frontend (`frontend/.env.local`)

| Variable | Required | Default | Description |
|---|---|---|---|
| `NEXT_PUBLIC_API_URL` | **Yes** | `http://localhost:8080/api` | Spring Boot REST API base URL (without trailing slash) |

---

## Seeded Sample Dataset

When `APP_SEED_ENABLED=true` and the database is empty, the backend automatically seeds the **3 mock login accounts** listed in [Mock Login Credentials (Demo Accounts)](#mock-login-credentials-demo-accounts) alongside **8 realistic students**, **6 courses with fees (`$200–$400`)**, **12 paid payments**, and **12 paid enrollments** (with `CS204`, `DS210`, and `AI405` open for `student@sms.edu` to test **Pay & Self-Enroll**).

---

## Role-Based Access Control (RBAC) & Data Scoping Overview

| Endpoint Group | Public | `STUDENT` | `INSTRUCTOR` | `ADMIN` |
|---|---|---|---|---|
| `GET /api/health`, `POST /api/auth/register`, `POST /api/auth/login` | Allow | Allow | Allow | Allow |
| `GET /api/auth/me` | `401` | Allow | Allow | Allow |
| `GET /api/dashboard/student` | `401` | **Own dashboard only** | `403` | `403` |
| `GET /api/dashboard/stats` | `401` | `403` | **Own courses & students only** | **All system details** |
| `GET /api/students`, `GET /api/students/{id}` | `401` | **`403`** | **Own enrolled students only** | **All students** |
| `POST /api/students`, `PUT /api/students/{id}` | `401` | `403` | Create / edit own enrolled students | Full CRUD |
| `DELETE /api/students/{id}` | `401` | `403` | `403` | Allow |
| `GET /api/courses` | `401` | Catalog + own enrollment status (`?mineOnly=true`) | Catalog + `taughtByCurrentUser` (`?mineOnly=true`) | All courses |
| `GET /api/courses/{id}` | `401` | Course info + **own enrollment only** | Full roster **only for own courses** (`enrollments: []` otherwise) | Full roster |
| `POST / PUT / DELETE /api/courses` | `401` | `403` | `403` | Full CRUD |
| `POST /api/payments/pay-and-enroll` | `401` | **Pay course fee & enroll self** | `403` | Pay & enroll for specified `studentId` |
| `GET /api/payments` | `401` | **Own payments only** | **Own courses' payments only** | **All payments** |
| `GET /api/enrollments` | `401` | **Own enrollments only** | **Own courses' enrollments only** | **All enrollments** |
| `POST /api/enrollments` | `401` | **`403` (must pay via `/api/payments/pay-and-enroll`)** | Own courses only | All courses |
| `PUT / DELETE /api/enrollments/{id}` | `401` | `403` | **Own courses only (`403` for others)** | All |
| `GET /api/users`, `GET /api/users/instructors`, `PATCH /api/users/{id}/role`, `PATCH /api/users/{id}/status` | `401` | `403` | `403` | Full Manage |

---

## API Endpoints Summary

Base URL: `http://localhost:8080/api` | Interactive OpenAPI Docs: **[http://localhost:8080/swagger-ui/index.html](http://localhost:8080/swagger-ui/index.html)** | Full Contract: [docs/API_CONTRACT.md](./docs/API_CONTRACT.md)

| Module | Method & Path | Description |
|---|---|---|
| **Health** | `GET /api/health` | Service health & timestamp |
| **Auth** | `POST /api/auth/register` | Register new user (`201 Created`; auto-links/creates `Student` record when `role=STUDENT`) |
| **Auth** | `POST /api/auth/login` | Authenticate & receive JWT (`200 OK`) |
| **Auth** | `GET /api/auth/me` | Get authenticated user profile |
| **Dashboard** | `GET /api/dashboard/student` | Personal student portal KPIs, own enrollments, available `OPEN` courses, and recent payments (`STUDENT` only) |
| **Dashboard** | `GET /api/dashboard/stats` | KPI totals, average GPA, revenue/payments, status breakdown, top courses, recent students (`ADMIN` global / `INSTRUCTOR` own courses; `403` for `STUDENT`) |
| **Students** | `GET /api/students` | Paginated search & filter (`ADMIN` all / `INSTRUCTOR` own enrolled students; `403` for `STUDENT`) |
| **Students** | `GET /api/students/{id}` | Student details with role-scoped `enrollments` and `payments` (`ADMIN`, `INSTRUCTOR`) |
| **Students** | `POST /api/students` | Create student (`ADMIN`, `INSTRUCTOR`) |
| **Students** | `PUT /api/students/{id}` | Update student (`ADMIN`, `INSTRUCTOR` for own enrolled students) |
| **Students** | `DELETE /api/students/{id}` | Delete student (`ADMIN`) |
| **Courses** | `GET /api/courses` | Paginated search & filter (`search`, `status`, `department`, `mineOnly`, `page`, `size`) with course fees & current-user flags |
| **Courses** | `GET /api/courses/{id}` | Course details with role-scoped roster (`ADMIN` full, `INSTRUCTOR` own courses only, `STUDENT` own enrollment only) |
| **Courses** | `POST /api/courses` | Create course with `fee` & optional `instructorUserId` (`ADMIN`) |
| **Courses** | `PUT /api/courses/{id}` | Update course (`ADMIN`) |
| **Courses** | `DELETE /api/courses/{id}` | Delete course (`ADMIN`) |
| **Payments** | `POST /api/payments/pay-and-enroll` | Atomically pay course fee (`CARD`, `BANK_TRANSFER`, `ONLINE_WALLET`) and enroll (`STUDENT` self / `ADMIN` for `studentId`) -> `201 Created` |
| **Payments** | `GET /api/payments` | List payment receipts with optional `studentId` & `courseId` filters (strictly role-scoped) |
| **Enrollments** | `GET /api/enrollments` | List enrollments with optional `studentId` & `courseId` filters (strictly role-scoped) |
| **Enrollments** | `POST /api/enrollments` | Direct enrollment into `OPEN` course (`ADMIN` all / `INSTRUCTOR` own courses; `403` for `STUDENT`, `409` duplicate, `400` full/closed) |
| **Enrollments** | `PUT /api/enrollments/{id}` | Update grade / status (`ADMIN` all / `INSTRUCTOR` own courses only) |
| **Enrollments** | `DELETE /api/enrollments/{id}` | Drop enrollment (`ADMIN` all / `INSTRUCTOR` own courses only) |
| **Users** | `GET /api/users` | List all system users (`ADMIN`) |
| **Users** | `GET /api/users/instructors` | List `INSTRUCTOR` user accounts for course assignment (`ADMIN`) |
| **Users** | `PATCH /api/users/{id}/role` | Update user role (`ADMIN`) |
| **Users** | `PATCH /api/users/{id}/status` | Enable/disable user account (`ADMIN`) |

---

## Testing

### Backend Automated Tests (JUnit 5 + Spring MockMvc)
The backend integration test suite runs against an isolated in-memory H2 database configured in PostgreSQL compatibility mode (`application-test.yml`):

```bash
cd backend
mvn test
```

Tests verify health check, authentication flows, JWT `401` rejections, strict RBAC & data-scoping `403` enforcement across all three roles, Student Paid Self-Enrollment (`POST /api/payments/pay-and-enroll` & `GET /api/payments`), Instructor scoping, Student/Course/Enrollment CRUD, course capacity limits, duplicate enrollment `409` conflicts, Jakarta validation `400` `fieldErrors`, role-specific dashboards, and Admin user/instructor management.

### API Verification with Postman
1. Open **Postman** and click **Import**.
2. Import both files from the [`postman/`](./postman/) directory:
   - [`postman/Student_Management_System.postman_collection.json`](./postman/Student_Management_System.postman_collection.json)
   - [`postman/Student_Management_System.postman_environment.json`](./postman/Student_Management_System.postman_environment.json)
3. Select the **`Student Management System - Local`** environment in the top-right environment selector.
4. Click **Run** on the **`Student Management System API`** collection (or run folder by folder starting with **`02 - Authentication`**).
   - Login requests automatically save `jwt_token`, `instructor_token`, `student_token`, and `instructor_user_id`.
   - Dashboard & CRUD requests automatically save `pay_course_id`, `payment_id`, `student_id`, `course_id`, `enrollment_id`, and `user_id`.
   - Includes folder **`06 - Payments & Paid Self-Enrollment`** (Student card checkout + Student/Instructor/Admin scoped payment listings), Instructor-scoped `GET /api/students` & `GET /api/dashboard/stats`, Student `GET /api/dashboard/student`, Admin `GET /api/users/instructors`, and folder **`09 - Security & Validation Tests`** (`401`, `400` `fieldErrors`, `403` for `STUDENT` on `GET /api/students`, `GET /api/dashboard/stats`, `POST /api/enrollments`, and `409` duplicate enrollment).

---

## Deployment

This project is ready for cloud deployment using **Supabase** (PostgreSQL), **Render** (`render.yaml` + `backend/Dockerfile`) or **Railway** (Backend), and **Vercel** (`frontend/` root directory).

- Full step-by-step cloud setup, IPv4 Session Pooler instructions, environment variable tables, verification checklist, and deployed links template: **[docs/DEPLOYMENT.md](./docs/DEPLOYMENT.md)**
- Complete architecture diagrams, 5-table ER diagram, paid self-enrollment & instructor scoping workflows: **[docs/ARCHITECTURE.md](./docs/ARCHITECTURE.md)**
