# LearnHub — University Learning Management System (LMS)

A full-stack Java Spring Boot Microservices + React JS Learning Management System styled after the KL University Moodle-style LMS portal.

## Exact Theme Palette
| Element | Color |
|---|---|
| Background | `#FFFFFF` |
| Dark Navigation Bar | `#374348` |
| Active Menu Item | `#F0A500` |
| Brand Red / Search Button / Section Icons | `#A90000` |
| Sidebar & Section Headings | `#F1F1F1` |
| Action Buttons | `#8BC34A` |
| Course Icons | `#E75B9B` |
| Body Text | `#555555` |
| Font | `Arial, Helvetica, sans-serif` |

## Architecture & Ports

| Service | Port | Responsibility |
|---|---|---|
| `service-discovery` | `8761` | Eureka Server |
| `api-gateway` | `8080` | Spring Cloud Gateway + JWT Validation + CORS |
| `auth-service` | `8081` | Registration, Login, BCrypt, JWT, Role Seeding |
| `user-service` | `8082` | Student / Instructor / Admin CRUD & Stats |
| `course-service` | `8083` | Course CRUD, Search, Sort, Ratings & Feedback |
| `enrollment-service` | `8084` | Enrollments, Status & Lesson Progress Tracking |
| `content-service` | `8085` | Video / PDF Upload Validation & Streaming |
| `assessment-service` | `8086` | Assignments, Submissions, Grading, Quizzes & Auto-Scoring |
| `certificate-service` | `8087` | Completion Verification & OpenPDF Certificate Generation |
| `notification-service` | `8088` | Apache Kafka Consumer & REST Notification API |
| `frontend` (React/Vite) | `5173` | Complete KL University Moodle-style UI (23 pages) |

## Seeded Demo Accounts
On first startup of `auth-service`, `DataSeeder` automatically creates:
- **Admin:** `admin@learnhub.edu` / `admin123`
- **Instructor:** `instructor@learnhub.edu` / `instructor123`
- **Student:** `student@learnhub.edu` / `student123`

## Quick Start (Docker Compose)
```bash
cd learnhub
docker compose up --build
```
- Frontend: `http://localhost:5173`
- API Gateway: `http://localhost:8080`
- Eureka Dashboard: `http://localhost:8761`
- Swagger UI (per service): `http://localhost:8081/swagger-ui.html` (and 8082–8088)

## Local Development (Without Docker)
1. **MySQL:** Start MySQL 8 and run `mysql-init/init.sql` (creates `learnhub_db` and all 14 tables).
2. **Backend (requires Maven + Java 17):**
   ```bash
   cd backend
   mvn clean package -DskipTests
   # Start in order: service-discovery -> api-gateway -> all 8 microservices
   mvn -pl service-discovery spring-boot:run
   mvn -pl api-gateway spring-boot:run
   mvn -pl auth-service spring-boot:run
   ```
   Set `DB_PASS` if your MySQL root password is not `root`. Kafka notifications fail gracefully (non-blocking) if Kafka is not running locally.
3. **Frontend (Node 18+):**
   ```bash
   cd frontend
   npm install
   npm run dev
   ```
   Open `http://localhost:5173`. Vite proxies `/api` requests directly to `http://localhost:8080`.

## End-to-End Business Workflow
1. Instructor registers/logs in → creates a **Java Programming** course.
2. Instructor uploads video lectures and PDF materials, creates an assignment and an MCQ quiz.
3. Student registers/logs in → browses All Courses → enrolls.
4. Student opens Learning Materials / Video Learning → marks lessons complete (progress recalculates in MySQL).
5. Student submits assignment → Instructor evaluates and grades it.
6. Student attempts online quiz → system auto-grades and logs `QuizAttempt`.
7. Once all required materials are complete and quiz meets passing criteria, student generates and downloads a real **PDF Certificate** via `certificate-service` (OpenPDF).
8. Student submits star rating & feedback on the course.
