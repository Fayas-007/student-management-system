<picture>
  <source media="(prefers-color-scheme: dark)" srcset="frontend/public/brand/nexora-dark.svg">
  <img src="frontend/public/brand/nexora-light.svg" alt="Nexora" width="280">
</picture>

# NEXORA – Student Management System

NEXORA is a full-stack Student Management System developed as part of an onboarding project. It provides one place for an institute to manage people, programs and subjects, and for teachers and students to work with assignments, exams and results.

The application follows a frontend-backend architecture, with a Next.js frontend communicating with a Spring Boot REST API and a PostgreSQL database hosted on Supabase.

## Features

- **Authentication & Authorization:** JWT-based authentication with Spring Security and role-based access control.
- **User Management:** Manage users and assign roles according to system permissions.
- **Student Management:** Manage student profiles and access student information.
- **Department Management:** Create, view, update, and manage academic departments.
- **Subject Management:** Manage subjects and their associated departments.
- **Programs and Curriculum:** Define programs with a title (from a certificate to a doctorate) and a duration, and the subjects of each semester.
- **Batches and Terms:** Group students into batches and organize teaching by term.
- **Studies of a Student:** Each student follows one program, or two at the same time, and can have past studies at other institutes.
- **Subject Offerings:** Offer a subject in a term, with an optional teacher, batch and capacity, one by one or for a whole semester from the curriculum.
- **Enrollment Management:** Enroll one student or a whole batch in a subject offering. A student can retake a subject in another term.
- **Assignments and Files:** Teachers write drafts, attach files and publish. Students hand in text and files, and can hand in late only if the teacher allows it.
- **Marking:** Teachers see who has handed in, download the files, and give marks and feedback.
- **Exams, Results and GPA:** Enter exam and quiz marks, publish weighted final results, and let students see their grades and GPA.
- **Announcements:** Admins post to everyone, teachers to the offerings and batches they teach.
- **Notifications:** A bell with an unread count, for new assignments, work that is due soon, marks, results and announcements.
- **Email Codes and Google Login:** Email verification, password reset codes, and optional Google login.
- **Accounts From the Office:** There is no public sign-up. An admin adds a user with an email address and a first password, and the user can change the password later. Google login works only for emails that were added.
- **Search and Dark Mode:** Press Ctrl+K to find a page or a record, and choose a light or dark theme.
- **Role-Based Dashboards:** Provide role-specific access for administrators, teachers, and students.
- **RESTful API:** Separate backend endpoints for authentication and core management operations.
- **Database Management:** Persistent relational data storage using PostgreSQL and Spring Data JPA.
- **Containerization:** Docker and Docker Compose support for running the frontend and backend services.

## Tech Stack

### Frontend
- Next.js
- React
- TypeScript
- Tailwind CSS
- HTML & CSS

### Backend
- Java
- Spring Boot
- Spring Security
- Spring Data JPA
- Hibernate
- JWT Authentication
- Maven

### Database & Tools
- PostgreSQL (Supabase)
- Docker
- Docker Compose
- Flyway (database migration management)
- Postman (API testing)
- Git & GitHub

## System Architecture

The application follows a three-layer architecture:

```text
Next.js Frontend
       |
       | HTTP / REST API
       v
Spring Boot Backend
       |
       | Spring Data JPA / Hibernate
       v
PostgreSQL Database
     (Supabase)
```

## User Roles

| Role | Access |
|---|---|
| ADMIN | Manage users, students, teachers, departments, subjects, programs, terms, batches, offerings and enrollments. Can also do everything a teacher can, for every offering. |
| TEACHER | For the offerings they teach: create and mark assignments, enter exam marks, publish results, post announcements and see enrollments. Can view students and subjects. |
| STUDENT | See their own subjects, assignments, marks, published results, GPA, announcements and notifications. Hand in work. View the subject catalog and their profile. |

## API Modules

The backend exposes REST API endpoints organized into the following modules:

| Module | Base Endpoint |
|---|---|
| Authentication | `/api/auth` |
| User Management | `/api/users` |
| Student Management | `/api/students` |
| Department Management | `/api/departments` |
| Subject Management (a subject is called `course` in the code) | `/api/courses` |
| Subject Offerings | `/api/offerings` |
| Programs and Curriculum | `/api/programs` |
| Assignments | `/api/assignments` |
| Submissions and Marking | `/api/submissions` |
| Uploaded Files | `/api/files` |
| Exams and Results | `/api/assessments`, `/api/results` |
| Terms | `/api/terms` |
| Batches | `/api/batches` |
| Teachers | `/api/teachers` |
| Announcements | `/api/announcements` |
| Notifications | `/api/notifications` |
| Enrollment Management | `/api/enrollments` |

### Long Lists: Pages, Search and Filters

`GET` on `/api/users`, `/api/students`, `/api/courses`, `/api/offerings`, `/api/enrollments` and `/api/batches` returns the whole list. Add `page` to get one page instead, for example `/api/students?page=0&size=20&search=nimal&batchId=3&sort=name&dir=desc`. Pages start at 0 and `size` is at most 100. The answer is `{items, page, size, totalItems, totalPages}`.

Announcements and notifications are always loaded in parts, newest first: `/api/notifications?limit=20&before=<id of the last item>`. The answer is `{items, hasMore}` and `limit` is at most 50.

## Project Structure

```text
student-management-system/
├── frontend/             # Next.js frontend
├── backend/              # Spring Boot REST API
├── docs/                 # Design brief and project notes
├── docker-compose.yml    # Multi-container configuration
└── README.md
```

## Getting Started

### Prerequisites

- Git
- Java JDK 21. Maven is not needed, because the Maven wrapper is included.
- Node.js 20.9 or newer, with npm (the Docker image uses Node.js 22)
- A PostgreSQL database, such as a Supabase project
- Docker Desktop, only if you want to run the app in containers

### 1. Clone the Repository

```bash
git clone <your-repository-url>
cd student-management-system
```

### 2. Configure the Backend

Create a file named `.env` inside the `backend` folder:

```env
# Required
DB_URL=jdbc:postgresql://<database-host>:5432/postgres
DB_USERNAME=<database-username>
DB_PASSWORD=<database-password>
JWT_SECRET=<random-text-of-32-characters-or-more>

# Optional: send real emails through Gmail
MAIL_USERNAME=
MAIL_PASSWORD=

# Optional: Google login
GOOGLE_CLIENT_ID=

# Optional: frontend addresses that may call the API
CORS_ALLOWED_ORIGINS=http://localhost:3000

# Optional: folder for uploaded files (use / and not \ in the path)
# STORAGE_PATH=D:/nexora-files
```

| Variable | Required | What it does | If you leave it out |
|---|---|---|---|
| `DB_URL` | Yes | JDBC address of the database. It must start with `jdbc:postgresql://`. | The backend does not start. |
| `DB_USERNAME` | Yes | Database user. | The backend does not start. |
| `DB_PASSWORD` | Yes | Database password. | The backend does not start. |
| `JWT_SECRET` | Yes | Signs the login tokens. Use at least 32 characters. | The backend does not start. If it is too short, the backend starts but every login fails with error 500. |
| `MAIL_USERNAME` | No | Gmail address that sends the codes. | Codes are written to the backend log (see [Email](#email-optional)). |
| `MAIL_PASSWORD` | No | Gmail app password for that address. | Needed when `MAIL_USERNAME` is set. Without it, sending fails. |
| `GOOGLE_CLIENT_ID` | No | Google OAuth client ID, used to check Google logins. | Google login returns error 503. Email login still works. |
| `CORS_ALLOWED_ORIGINS` | No | Frontend addresses that may call the API, separated by commas. | `http://localhost:3000` is used. |
| `STORAGE_PATH` | No | Folder for files that teachers and students upload. Keep it outside the project, and back it up: the database holds only the file names. | The folder `nexora-files` in your user folder is used. |

Write values without quotes or spaces around them. Save the file as UTF-8.

**Uploaded files.** A file can be up to 10 MB. Allowed types are pdf, Word, PowerPoint, Excel, csv, txt, png, jpg and zip.

**Fixed settings.** These are in `backend/src/main/resources/application.properties`, not in `.env`: the upload limits (`spring.servlet.multipart.*`), the time zone (`app.time-zone`, Asia/Colombo) and the times of the "due soon" reminders (`app.due-soon.*`).

**Database (Supabase).** Open your project in the Supabase dashboard and click **Connect**. Use the **Session pooler** values, which work on every network:

- `DB_URL`: `jdbc:postgresql://<pooler-host>:5432/postgres`
- `DB_USERNAME`: `postgres.<project-ref>`
- `DB_PASSWORD`: your database password

Do not use the transaction pooler (port 6543). It does not support prepared statements, which the JDBC driver uses by default.

**JWT secret.** Create a random value with this command, and use a different one for each environment:

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

#### Email (optional)

The app emails a 6-digit code when someone resets a password. The mail server is set to `smtp.gmail.com`, port 587, in `application.properties`.

To send real emails, turn on 2-Step Verification for the Gmail account, create an [app password](https://support.google.com/accounts/answer/185833), and put it in `MAIL_PASSWORD`. The normal Gmail password does not work.

> **Warning:** when `MAIL_USERNAME` is empty, verification and password reset codes are written to the backend log in plain text. Look for `MAIL NOT CONFIGURED`. This is useful on your own computer, but anyone who can read the log can take over an account. Always set the mail variables on a deployed server.

#### Google login (optional)

1. In the Google Cloud Console, create an OAuth client of type **Web application**.
2. Under **Authorized JavaScript origins**, add `http://localhost` and `http://localhost:3000`. Add your real site address when you deploy.
3. Put the client ID in `GOOGLE_CLIENT_ID` in `backend/.env`, and the same value in `NEXT_PUBLIC_GOOGLE_CLIENT_ID` in `frontend/.env.local`.

### 3. Configure the Frontend

Create a file named `.env.local` inside the `frontend` folder:

```env
# Required
NEXT_PUBLIC_API_URL=http://localhost:8080

# Optional: Google login (same value as GOOGLE_CLIENT_ID)
NEXT_PUBLIC_GOOGLE_CLIENT_ID=
```

| Variable | Required | What it does | If you leave it out |
|---|---|---|---|
| `NEXT_PUBLIC_API_URL` | Yes | Address of the backend, without a slash at the end. | The frontend cannot reach the backend. |
| `NEXT_PUBLIC_GOOGLE_CLIENT_ID` | No | Shows the Google login button. | The button is hidden. |

These values are built into the pages that the browser downloads, so never put a secret here. After a change, restart `npm run dev` or build again.

### Keep Secrets out of Git

Never commit `backend/.env` or `frontend/.env.local`. Before your first commit, check that Git ignores both files:

```bash
git check-ignore backend/.env frontend/.env.local
```

The command must print both paths. If one is missing, add it to `.gitignore`.

### 4. Run the Backend

Run it from the `backend` folder, because the app looks for `.env` in the folder it is started from.

On Windows:

```powershell
cd backend
.\mvnw.cmd spring-boot:run
```

On macOS or Linux:

```bash
cd backend
./mvnw spring-boot:run
```

The backend runs at `http://localhost:8080`.

> **Warning: starting the backend changes the database in `DB_URL`.**
>
> - **Tables:** Flyway runs every migration that the database does not have yet. An empty database gets all the tables. A database from before this version gets V8 (allows retakes), V9 (programs and curriculum), V10 (credits on published results), V11 (approval of new accounts, all existing accounts are approved) and V12 (the programs of a student and past studies: two new tables, and students in a batch get the program of that batch). Export your data first: the free Supabase plan has no backups. In the Table Editor, export at least `users`, `students`, `courses`, `enrollments` and `departments` as CSV.
> - **Notifications:** 2 minutes after each start, and every day at 7:00 (Asia/Colombo), the backend creates "due soon" notifications. Every student who has not handed in work that is due in the next 48 hours gets one for that work. Real students will see them. No email is sent.
>
> This also happens with Docker Compose. To try things out, use a separate test database.

### 5. Run the Frontend

Open a second terminal:

```bash
cd frontend
npm install
npm run dev
```

The frontend runs at `http://localhost:3000`.

`npm run dev` is for changing the code. To use the portal, run `npm run site` instead: the pages open much faster. It builds the website first when the code or the settings have changed.

### 6. Create the First Admin

There is no sign-up page, and a new database has no admin. To create the first one:

1. In the Supabase SQL Editor, add the account:

   ```sql
   INSERT INTO users (email, password_hash, role, email_verified)
   VALUES ('<your-email-in-lowercase>', 'not set', 'ADMIN', TRUE);
   ```

2. Open `http://localhost:3000/forgot-password` and enter that email.
3. Enter the code from your email, or from the backend log if email is not set up, and choose a password.
4. Sign in.

After that, the admin adds all other users on the Users page, each with a first password.

### 7. Set Up Subject Offerings

Students enroll in a subject offering, not directly in a subject. An offering is one subject taught in one term. It can also have a teacher, a batch and a capacity. As an admin, create things in this order:

1. Departments
2. Subjects
3. Programs with their curriculum, then batches, if you use them. Every batch belongs to a program.
4. Terms
5. Teachers and students on the Users page. Every new student gets a program, and a batch if there is one.
6. Offerings, one by one or for a whole semester of a batch from the curriculum
7. Enrollments, for one student or for a whole batch

After that, teachers can create assignments and exams. Final results can be published when the weights of an offering add up to 100% and all the work is marked.

### Run with Docker Compose (instead of steps 4 and 5)

Create `backend/.env` first, because Compose reads it. Then run this from the project root:

```bash
docker compose up --build
```

Add `-d` to run in the background. To stop:

```bash
docker compose down
```

The database is not in a container. The backend connects to the one in `DB_URL`.

Uploaded files are kept in the Docker volume `uploaded-files`. `docker compose down -v` deletes it.

Compose does not use `frontend/.env.local`. The API address is set in `docker-compose.yml`, and the Google client ID is not passed to the frontend build, so the Google button does not appear in the Docker version.

## Database Management

The application uses PostgreSQL, with Spring Data JPA and Hibernate for data access.

Flyway owns the database schema and runs new migrations each time the backend starts. The migrations are in `backend/src/main/resources/db/migration`. Hibernate only checks that the tables match the code (`ddl-auto=validate`) and never changes them. To change the schema, add a new migration with the next free number. Never edit one that has already run.

Use an empty database for a new setup. If the database already has tables but no Flyway history, Flyway skips the first migration (V1), because it expects the original tables to be there.

## Security

- JWT-based authentication.
- Spring Security for request authorization.
- Role-based access control for ADMIN, TEACHER, and STUDENT users.
- Protected API endpoints based on user permissions.
- Environment-based configuration for sensitive credentials.

## Testing

> **Warning:** a plain `./mvnw test` uses the database in `backend/.env` and runs new migrations on it. Set the variables below first, so that the tests use a local database instead.

The backend tests need an **empty** PostgreSQL database on your own computer. Create a new one for each run. Tests that need it are skipped when `TEST_DB_URL` is not set.

In PowerShell, from the `backend` folder:

```powershell
$env:TEST_DB_URL = "jdbc:postgresql://localhost:5432/nexora_test"
$env:TEST_DB_USERNAME = "postgres"
$env:TEST_DB_PASSWORD = "<local-password>"
$env:DB_URL = $env:TEST_DB_URL
$env:DB_USERNAME = $env:TEST_DB_USERNAME
$env:DB_PASSWORD = $env:TEST_DB_PASSWORD
.\mvnw.cmd test
```

These variables stay set until you close the PowerShell window. Close it before you start the backend again, or the backend uses the test database.

Check the frontend from the `frontend` folder:

```bash
npx next typegen
npx tsc --noEmit
npx eslint .
```

Postman can also be used to call the API.

## Development Workflow

The project uses Git and GitHub for source control and collaborative development, with feature branches used to organize changes.

## Future Improvements

- Add automated browser tests.
- Add attendance and timetables.
- Improve application monitoring and logging.
- Extend deployment and cloud infrastructure.
- Add API documentation.

## Author

**Mohamed Fayas**

Software Engineering Graduate | Backend Development

Portfolio: [fayasdev.vercel.app](https://fayasdev.vercel.app/)
