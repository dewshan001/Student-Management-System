# Student Management System (SMS)

![Next.js](https://img.shields.io/badge/Next.js-15%2B%20App%20Router-000000?logo=nextdotjs&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?logo=typescript&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind%20CSS-38B2AC?logo=tailwindcss&logoColor=white)
![Spring Boot](https://img.shields.io/badge/Spring%20Boot-3.4.x-6DB33F?logo=springboot&logoColor=white)
![Java](https://img.shields.io/badge/Java-21-ED8B00?logo=openjdk&logoColor=white)
![Supabase](https://img.shields.io/badge/Supabase-PostgreSQL-3ECF8E?logo=supabase&logoColor=white)
![JWT](https://img.shields.io/badge/Auth-JWT%20RBAC-4F46E5)
![Postman](https://img.shields.io/badge/QA-Postman%20v2.1-FF6C37?logo=postman&logoColor=white)

A full-stack **Student Management System** built for the **Gamage Recruiters (PVT) Ltd. 5-Day Full Stack Development Onboarding Task** using **Next.js (TypeScript + Tailwind CSS)**, **Spring Boot 3 (Java 21 + Spring Security + JWT)**, and **Supabase PostgreSQL**.

---

## Key Features (Mapped to 5-Day Onboarding Deliverables)

| Day | Milestone | Implemented Deliverables |
|---|---|---|
| **Day 1** | Planning & Environment Setup | 3-tier architecture design, ER diagram, monorepo layout (`backend/`, `frontend/`, `database/`, `docs/`, `postman/`), Supabase PostgreSQL connection, environment templates |
| **Day 2** | Database Design & Backend Core | Idempotent PostgreSQL schema & seed scripts (`users`, `students`, `courses`, `enrollments`), Spring Data JPA repositories, paginated search/filter CRUD APIs, capacity & duplicate checks, OpenAPI/Swagger UI |
| **Day 3** | Frontend UI & API Integration | Responsive Next.js App Router dashboard, Students, Courses, Enrollments, and Users pages; Axios client with interceptors; loading skeletons, retryable error banners, and toast notifications |
| **Day 4** | Authentication, Validation & Security | Stateless HS256 JWT authentication, BCrypt password hashing, 3-role RBAC (`ADMIN`, `INSTRUCTOR`, `STUDENT`), client + Jakarta Bean Validation with `fieldErrors`, uniform JSON error handling (`400`/`401`/`403`/`404`/`409`) |
| **Day 5** | Testing, QA & Cloud Deployment | Spring Boot MockMvc integration test suite (H2 PostgreSQL mode), Postman v2.1 collection with automated `pm.test(...)` scripts, Docker & `render.yaml` backend config, Vercel frontend config, complete documentation |

---

## System Architecture

```mermaid
flowchart LR
    User["Browser / Postman"] -->|"HTTPS"| Frontend["Next.js 15+ Frontend (Vercel)"]
    Frontend -->|"REST JSON + Bearer JWT"| Security["Spring Security + JwtAuthenticationFilter"]
    Security -->|"RBAC @PreAuthorize"| Backend["Spring Boot 3.4 REST API (Render / Railway)"]
    Backend -->|"JDBC + HikariCP (SSL)"| Database[("Supabase PostgreSQL")]
```

For detailed sequence diagrams, the full database ER diagram, and architectural decision records, see [docs/ARCHITECTURE.md](./docs/ARCHITECTURE.md).

---

## Repository Structure

```text
Student_Enroll_System/
├── backend/              # Spring Boot 3.4.x REST API (Java 21, Maven, Dockerfile, JUnit tests)
├── frontend/             # Next.js 15+ App Router UI (TypeScript, Tailwind CSS, Axios, Lucide)
├── database/             # Supabase PostgreSQL schema.sql & seed.sql
├── docs/
│   ├── API_CONTRACT.md   # Shared DTOs, endpoints, status codes, and RBAC contract
│   ├── ARCHITECTURE.md   # System architecture, JWT sequence, ER diagram & design decisions
│   └── DEPLOYMENT.md     # Production deployment guide (Supabase + Render/Railway + Vercel)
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
- **Supabase** PostgreSQL project (or local PostgreSQL 15+)

### 1. Database Setup (Supabase PostgreSQL)
1. Create a project on [Supabase](https://supabase.com/).
2. Open the **Supabase SQL Editor** and execute:
   - [`database/schema.sql`](./database/schema.sql) — creates `users`, `students`, `courses`, `enrollments`, indexes, constraints, and `updated_at` triggers.
   - [`database/seed.sql`](./database/seed.sql) *(optional — the backend `DataSeeder` also seeds demo data automatically when `APP_SEED_ENABLED=true` and tables are empty)*.

### 2. Backend Setup (Spring Boot — Port `8080`)
1. Copy `backend/.env.example` to `backend/.env` and fill in your Supabase database credentials and JWT secret:
   ```bash
   cp backend/.env.example backend/.env
   ```
2. Start the Spring Boot server:
   ```bash
   cd backend
   mvn spring-boot:run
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
| `SPRING_PROFILES_ACTIVE` | Optional | `default` | Active Spring profile (`prod` for cloud, `test` for H2 tests) |
| `SERVER_PORT` | Optional | `8080` | Server HTTP port (`PORT` is automatically honored in Docker/Render) |
| `SMS_DB_URL` (or `DB_URL`) | **Yes** | — | JDBC PostgreSQL URL (`SMS_DB_*` takes precedence over global OS `DB_*` env vars; use Session Pooler `?sslmode=require&prepareThreshold=0` on IPv4 hosts) |
| `SMS_DB_USERNAME` (or `DB_USERNAME`) | **Yes** | — | Database user (`postgres.<project-ref>` for Supabase Session Pooler, or `postgres` for Direct) |
| `SMS_DB_PASSWORD` (or `DB_PASSWORD`) | **Yes** | — | Database password (`<your-supabase-password>`) |
| `JWT_SECRET` | **Yes** | — | Secret signing key (>= 32 characters for HS256) |
| `JWT_EXPIRATION_MS` | Optional | `86400000` | JWT token lifetime in milliseconds (24 hours) |
| `CORS_ALLOWED_ORIGINS` | **Yes** | `http://localhost:3000` | Comma-separated allowed frontend origins |
| `APP_SEED_ENABLED` | Optional | `true` | Enables idempotent seeding of demo accounts & sample data on startup |

### Frontend (`frontend/.env.local`)

| Variable | Required | Default | Description |
|---|---|---|---|
| `NEXT_PUBLIC_API_URL` | **Yes** | `http://localhost:8080/api` | Spring Boot REST API base URL (without trailing slash) |

---

## Default Seeded Demo Accounts

When `APP_SEED_ENABLED=true` and the `users` table is empty, the backend automatically seeds three demo accounts alongside 8 students, 6 courses, and 12 enrollments:

| Role | Email | Password | Capabilities |
|---|---|---|---|
| **Admin** | `admin@sms.edu` | `Admin@123` | Full access to Students, Courses, Enrollments, and User/Role management |
| **Instructor** | `instructor@sms.edu` | `Instructor@123` | View Dashboard/Courses; create & edit Students; manage Enrollments & grades |
| **Student** | `student@sms.edu` | `Student@123` | Read-only access to Dashboard, Students, Courses, and Enrollments |

---

## Role-Based Access Control (RBAC) Overview

| Resource | Public | `STUDENT` | `INSTRUCTOR` | `ADMIN` |
|---|---|---|---|---|
| Health & Auth (`/api/health`, `/api/auth/login`, `/api/auth/register`) | Allow | Allow | Allow | Allow |
| Current User & Dashboard (`/api/auth/me`, `/api/dashboard/stats`) | `401` | Read | Read | Read |
| Students (`GET` / `POST`, `PUT` / `DELETE`) | `401` | Read only | Read + Create/Edit | Full CRUD |
| Courses (`GET` / `POST`, `PUT`, `DELETE`) | `401` | Read only | Read only | Full CRUD |
| Enrollments (`GET` / `POST`, `PUT`, `DELETE`) | `401` | Read only | Full Manage | Full Manage |
| Users Admin (`/api/users`, `PATCH .../role`, `PATCH .../status`) | `401` | `403` | `403` | Full Manage |

---

## API Endpoints Summary

Base URL: `http://localhost:8080/api` | Interactive OpenAPI Docs: **[http://localhost:8080/swagger-ui/index.html](http://localhost:8080/swagger-ui/index.html)** | Full Contract: [docs/API_CONTRACT.md](./docs/API_CONTRACT.md)

| Module | Method & Path | Description |
|---|---|---|
| **Health** | `GET /api/health` | Service health & timestamp |
| **Auth** | `POST /api/auth/register` | Register new user (`201 Created`) |
| **Auth** | `POST /api/auth/login` | Authenticate & receive JWT (`200 OK`) |
| **Auth** | `GET /api/auth/me` | Get authenticated user profile |
| **Dashboard** | `GET /api/dashboard/stats` | KPI totals, average GPA, status breakdown, top courses, recent students |
| **Students** | `GET /api/students` | Paginated search & filter (`search`, `status`, `page`, `size`, `sortBy`, `sortDir`) |
| **Students** | `GET /api/students/{id}` | Get student details with `enrollments` list |
| **Students** | `POST /api/students` | Create student (`ADMIN`, `INSTRUCTOR`) |
| **Students** | `PUT /api/students/{id}` | Update student (`ADMIN`, `INSTRUCTOR`) |
| **Students** | `DELETE /api/students/{id}` | Delete student (`ADMIN`) |
| **Courses** | `GET /api/courses` | Paginated search & filter (`search`, `status`, `department`, `page`, `size`) |
| **Courses** | `GET /api/courses/{id}` | Get course details with enrolled student roster |
| **Courses** | `POST /api/courses` | Create course (`ADMIN`) |
| **Courses** | `PUT /api/courses/{id}` | Update course (`ADMIN`) |
| **Courses** | `DELETE /api/courses/{id}` | Delete course (`ADMIN`) |
| **Enrollments** | `GET /api/enrollments` | List enrollments (optional `studentId`, `courseId` filters) |
| **Enrollments** | `POST /api/enrollments` | Enroll student in `OPEN` course (`409` duplicate, `400` full/closed) |
| **Enrollments** | `PUT /api/enrollments/{id}` | Update grade / status (`ADMIN`, `INSTRUCTOR`) |
| **Enrollments** | `DELETE /api/enrollments/{id}` | Drop enrollment (`ADMIN`, `INSTRUCTOR`) |
| **Users** | `GET /api/users` | List all system users (`ADMIN`) |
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

Tests verify health check, authentication flows, JWT `401` rejections, RBAC `403` enforcement across all three roles, Student/Course/Enrollment CRUD, course capacity limits, duplicate enrollment `409` conflicts, Jakarta validation `400` `fieldErrors`, dashboard aggregations, and Admin user management.

### API Verification with Postman
1. Open **Postman** and click **Import**.
2. Import both files from the [`postman/`](./postman/) directory:
   - [`postman/Student_Management_System.postman_collection.json`](./postman/Student_Management_System.postman_collection.json)
   - [`postman/Student_Management_System.postman_environment.json`](./postman/Student_Management_System.postman_environment.json)
3. Select the **`Student Management System - Local`** environment in the top-right environment selector.
4. Click **Run** on the **`Student Management System API`** collection (or run folder by folder starting with **`02 - Authentication -> Login as Admin`**).
   - Login requests automatically save `jwt_token`, `instructor_token`, and `student_token`.
   - Create requests automatically save `student_id`, `course_id`, `enrollment_id`, and `user_id`.
   - Every request runs `pm.test(...)` assertions, including folder **`08 - Security & Validation Tests`** (`401`, `400` `fieldErrors`, `403`, and `409`).

---

## Deployment

This project is ready for cloud deployment using **Supabase** (PostgreSQL), **Render** (`render.yaml` + `backend/Dockerfile`) or **Railway** (Backend), and **Vercel** (`frontend/` root directory).

- Full step-by-step cloud setup, IPv4 Session Pooler instructions, environment variable tables, verification checklist, and deployed links template: **[docs/DEPLOYMENT.md](./docs/DEPLOYMENT.md)**
- Complete architecture diagrams, ER diagram, and design notes: **[docs/ARCHITECTURE.md](./docs/ARCHITECTURE.md)**
