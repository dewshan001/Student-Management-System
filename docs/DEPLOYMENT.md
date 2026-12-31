# Production Deployment Guide

This guide provides step-by-step instructions to deploy the **Student Management System (SMS)** to production across three cloud platforms:

1. **Database**: [Supabase](https://supabase.com/) (Managed PostgreSQL)
2. **Backend API**: [Render](https://render.com/) (Recommended via `render.yaml` Blueprint) or [Railway](https://railway.app/)
3. **Frontend App**: [Vercel](https://vercel.com/) (Next.js App Router)

---

## 1. Supabase PostgreSQL Database Setup

### 1.1 Create the Supabase Project
1. Sign in to [Supabase Dashboard](https://supabase.com/dashboard) and click **New Project**.
2. Choose an organization, enter a project name (e.g., `student-management-system`), select a region close to your backend host, and generate a strong database password.
3. Wait for the database provisioning to complete.

### 1.2 Initialize Schema & Seed Data
1. In the Supabase Dashboard, open **SQL Editor** from the left sidebar.
2. Open [`database/schema.sql`](../database/schema.sql) from this repository, copy its contents into a new query tab, and click **Run**.
   - This idempotently creates the `users`, `students`, `courses`, `payments`, and `enrollments` tables, constraints, indexes, foreign keys, and `updated_at` triggers.
3. *(Optional)* To pre-populate sample data directly via SQL, copy [`database/seed.sql`](../database/seed.sql) into a new SQL Editor tab and click **Run**.
   - Alternatively, leave `APP_SEED_ENABLED=true` on the Spring Boot backend so the idempotent `DataSeeder` automatically seeds the 3 demo accounts, 8 students, 6 courses (with fees), 12 paid payments, and 12 enrollments on first startup if the tables are empty.

### 1.3 Connection String: Direct vs. Session Pooler (Important for Render / IPv4 Hosts)

> [!IMPORTANT]
> **IPv4 Compatibility Notice (Render / Railway / CI Runners):**
> Supabase **Direct Connections** (`db.<project-ref>.supabase.co:5432`) resolve to **IPv6 only** on newer Supabase projects. Many PaaS platforms — including **Render Free/Starter** and GitHub-hosted runners — connect over **IPv4**, which will cause `Network is unreachable` or `UnknownHostException` errors if you use the Direct host.
>
> **Solution:** Always use the **Supabase Session Pooler** connection string for IPv4 platforms.

1. In Supabase Dashboard, click **Connect** (top bar) -> select **Session Pooler** (Method: *Session pooler*, Port `5432`).
2. Construct your JDBC `DB_URL` using the Session Pooler host and include SSL and prepared-statement parameters:

```text
# Recommended for Render / IPv4 hosts (Session Pooler)
jdbc:postgresql://aws-0-<region>.pooler.supabase.com:5432/postgres?sslmode=require&prepareThreshold=0

# Username format for Session Pooler includes the project reference:
DB_USERNAME=postgres.<your-project-ref>
```

*Only use the Direct URI (`jdbc:postgresql://db.<your-project-ref>.supabase.co:5432/postgres?sslmode=require`) if your deployment host explicitly supports outbound IPv6.*

---

## 2. Backend Deployment (Spring Boot REST API)

The backend includes a production multi-stage [`backend/Dockerfile`](../backend/Dockerfile) (Maven build + Eclipse Temurin 21 JRE Alpine runtime) that automatically binds to the platform-injected `$PORT` environment variable (defaulting to `8080`).

### Option A: Deploy to Render (Recommended — Uses `render.yaml`)

This repository contains a ready-to-use [`render.yaml`](../render.yaml) Blueprint:
- **Runtime**: Docker (`rootDir: backend`, `dockerfilePath: ./Dockerfile`)
- **Health Check Path**: `/api/health`
- **Auto-generated secret**: `JWT_SECRET`

**Steps:**
1. Push this repository to GitHub.
2. Log in to [Render Dashboard](https://dashboard.render.com/) -> click **New +** -> **Blueprint**.
3. Connect your GitHub repository. Render automatically detects `render.yaml` and previews the `student-management-api` web service.
4. Enter values for the environment variables marked `sync: false`:
   - `DB_URL`: Your Supabase **Session Pooler** JDBC URL (`jdbc:postgresql://aws-0-<region>.pooler.supabase.com:5432/postgres?sslmode=require&prepareThreshold=0`)
   - `DB_USERNAME`: `postgres.<your-project-ref>`
   - `DB_PASSWORD`: Your Supabase database password
   - `CORS_ALLOWED_ORIGINS`: Temporarily set to `http://localhost:3000` (you will add your Vercel URL in Step 3.3)
5. Confirm `JWT_SECRET` is generated (must be at least 32 characters / 256 bits for HS256).
6. Click **Apply** to build the Docker image and start the service.
7. Once deployed, verify health at:
   `https://<your-render-service>.onrender.com/api/health`

### Option B: Deploy to Railway

1. Log in to [Railway](https://railway.app/) -> **New Project** -> **Deploy from GitHub repo**.
2. Select your repository, then open **Settings -> Source** and set **Root Directory** to `backend`. Railway automatically detects `backend/Dockerfile`.
3. Open the **Variables** tab and add all required backend environment variables from [Section 4](#4-environment-variable-reference).
4. Under **Settings -> Networking**, click **Generate Domain** to expose the service over HTTPS.
5. Verify `https://<your-railway-domain>.up.railway.app/api/health` returns `{"status":"UP", ...}`.

---

## 3. Frontend Deployment (Next.js on Vercel)

### 3.1 Import Repository in Vercel
1. Log in to [Vercel Dashboard](https://vercel.com/) -> click **Add New... -> Project**.
2. Import your GitHub repository.
3. Under **Configure Project**:
   - **Framework Preset**: `Next.js` (auto-detected)
   - **Root Directory**: Click **Edit** and select `frontend`
4. Expand **Environment Variables** and add:
   - **Name**: `NEXT_PUBLIC_API_URL`
   - **Value**: `https://<your-backend-domain>/api` *(do **not** add a trailing slash)*
5. Click **Deploy**.

### 3.2 Update Backend CORS Allowed Origins
After Vercel finishes deploying and assigns your production domain (e.g., `https://student-enroll-system.vercel.app`):
1. Return to your **Render** (or **Railway**) backend service -> **Environment**.
2. Update `CORS_ALLOWED_ORIGINS` to include your Vercel production URL (comma-separated if keeping localhost):
   ```text
   https://student-enroll-system.vercel.app,http://localhost:3000
   ```
3. Save changes so the backend restarts with the updated CORS policy.

---

## 4. Environment Variable Reference

> [!CAUTION]
> Never commit real database passwords, JWT secrets, or `.env` / `.env.local` files to Git. Use `.env.example` files as templates only.

### 4.1 Backend Environment Variables (`backend/`)

| Variable | Required | Default | Description & Example Placeholder |
|---|---|---|---|
| `SPRING_PROFILES_ACTIVE` | Recommended | `default` | Set to `prod` in cloud deployments (e.g., `prod`). |
| `SERVER_PORT` / `PORT` | Optional | `8080` | HTTP port bound by Spring Boot. Render & Railway inject `PORT` automatically. |
| `SMS_DB_URL` / `DB_URL` | **Yes** | — | Supabase JDBC URL (`SMS_DB_*` takes precedence over global OS `DB_*` env vars; use Session Pooler on IPv4 hosts): `jdbc:postgresql://aws-0-<region>.pooler.supabase.com:5432/postgres?sslmode=require&prepareThreshold=0` |
| `SMS_DB_USERNAME` / `DB_USERNAME` | **Yes** | — | PostgreSQL username (`postgres.<project-ref>` for Session Pooler, or `postgres` for Direct). |
| `SMS_DB_PASSWORD` / `DB_PASSWORD` | **Yes** | — | Supabase database password (`<your-supabase-db-password>`). |
| `JWT_SECRET` | **Yes** | — | Strong signing secret (>= 32 characters / 256-bit key for HS256). |
| `JWT_EXPIRATION_MS` | Optional | `86400000` | JWT validity duration in milliseconds (`86400000` = 24 hours). |
| `CORS_ALLOWED_ORIGINS` | **Yes** | `http://localhost:3000` | Comma-separated allowed frontend origins (e.g., `https://<your-app>.vercel.app,http://localhost:3000`). |
| `APP_SEED_ENABLED` | Optional | `true` | Seeds default Admin/Instructor/Student accounts & sample records when tables are empty (`true` or `false`). |

### 4.2 Frontend Environment Variables (`frontend/`)

| Variable | Required | Default | Description & Example Placeholder |
|---|---|---|---|
| `NEXT_PUBLIC_API_URL` | **Yes** | `http://localhost:8080/api` | Base URL of the Spring Boot REST API including `/api` (e.g., `https://student-management-api.onrender.com/api`). |

---

## 5. Post-Deployment Verification Checklist

Run through every check below after both frontend and backend deployments go live:

- [ ] **Health Check**: `GET https://<backend-domain>/api/health` returns `200 OK` with `"status": "UP"`.
- [ ] **Swagger / OpenAPI Docs**: `https://<backend-domain>/swagger-ui/index.html` loads cleanly and lists all API groups.
- [ ] **CORS Verification**: Open the Vercel frontend URL in a browser, inspect DevTools Network tab, and confirm no CORS preflight (`OPTIONS`) errors occur.
- [ ] **Authentication Flow**:
  - [ ] Log in as **Admin** (`admin@sms.edu` / `Admin@123`) -> lands on `/dashboard` with KPI cards and charts populated.
  - [ ] Register a new test account on `/register` -> confirms `201 Created` and automatic login.
  - [ ] Refresh the page -> confirms `/api/auth/me` rehydrates the session without redirecting to `/login`.
- [ ] **CRUD & Business Rules**:
  - [ ] Create, search, filter, edit, and delete a test student on `/students`.
  - [ ] Create, edit, and view roster on `/courses`.
  - [ ] Enroll a student in an `OPEN` course, update grade/status, and verify duplicate enrollment returns `409 Conflict`.
- [ ] **RBAC & Paid Enrollment Verification**:
  - [ ] Log in as **Student** (`student@sms.edu` / `Student@123`) -> verify `/dashboard` shows only personal courses, GPA, credits, available open courses, and receipts (no Students/Users nav links), pay & enroll in an open course via **Pay & Enroll**, and confirm `/students` and `/users` are restricted.
  - [ ] Log in as **Instructor** (`instructor@sms.edu` / `Instructor@123`) -> verify `/dashboard`, **My Students** (`/students`), and **My Courses** (`/courses`) show only courses taught by the instructor and students enrolled in those courses.
  - [ ] Log in as **Admin** (`admin@sms.edu` / `Admin@123`) -> verify full visibility across all students, courses (with fee & instructor assignment), payments/revenue (`/payments`), and user roles (`/users`).
- [ ] **Postman Smoke Test**: Duplicate the Postman environment, update `base_url` to `https://<backend-domain>/api`, and run the full collection (`postman/Student_Management_System.postman_collection.json`) via Collection Runner.

---

## 6. Deployed Application Links

Update the table below with your live production URLs once deployed:

| Resource | Environment | URL | Status |
|---|---|---|---|
| **Frontend Web App (Next.js / Vercel)** | Production | `https://<your-vercel-app>.vercel.app` | Pending Deployment |
| **Backend REST API (Spring Boot / Render)** | Production | `https://<your-render-service>.onrender.com/api` | Pending Deployment |
| **Health Check Endpoint** | Production | `https://<your-render-service>.onrender.com/api/health` | Pending Deployment |
| **Swagger / OpenAPI UI** | Production | `https://<your-render-service>.onrender.com/swagger-ui/index.html` | Pending Deployment |
| **Database (Supabase PostgreSQL)** | Production | `https://supabase.com/dashboard/project/<your-project-ref>` | Configured |
| **GitHub Repository** | Source | `https://github.com/dewshan001/Student-Management-System` | Active |
