-- V5: student portal schema.
-- ADDITIVE ONLY: nothing existing is renamed, dropped or made stricter,
-- so the current backend keeps working until each module is switched over.
-- Postgres runs a migration in one transaction: it either all applies or none.

-- =====================================================================
-- People and structure
-- =====================================================================

CREATE TABLE teachers (
    id            BIGSERIAL PRIMARY KEY,
    user_id       BIGINT       NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,
    first_name    VARCHAR(100) NOT NULL,
    last_name     VARCHAR(100) NOT NULL,
    email         VARCHAR(150) NOT NULL UNIQUE,
    phone         VARCHAR(20),
    department_id BIGINT       REFERENCES departments(id) ON DELETE SET NULL,
    job_title     VARCHAR(100),
    created_at    TIMESTAMPTZ  NOT NULL DEFAULT now()
);

-- Existing TEACHER users get a profile row. The names are placeholders taken
-- from the email address, because nothing better is stored. Edit them later.
INSERT INTO teachers (user_id, first_name, last_name, email)
SELECT u.id, split_part(u.email, '@', 1), '', u.email
FROM users u
WHERE u.role = 'TEACHER';

-- A batch is a group of students who started together, e.g. "24.1".
CREATE TABLE batches (
    id            BIGSERIAL PRIMARY KEY,
    department_id BIGINT      NOT NULL REFERENCES departments(id),
    name          VARCHAR(50) NOT NULL,
    start_date    DATE,
    status        VARCHAR(20) NOT NULL DEFAULT 'ACTIVE',   -- ACTIVE, GRADUATED
    created_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
    UNIQUE (department_id, name)
);

ALTER TABLE students
    ADD COLUMN batch_id BIGINT REFERENCES batches(id) ON DELETE SET NULL;

CREATE INDEX idx_students_batch_id ON students(batch_id);

-- A term is a semester, e.g. "2026 Semester 1".
CREATE TABLE terms (
    id         BIGSERIAL PRIMARY KEY,
    name       VARCHAR(100) NOT NULL UNIQUE,
    start_date DATE         NOT NULL,
    end_date   DATE         NOT NULL,
    is_current BOOLEAN      NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ  NOT NULL DEFAULT now(),
    CHECK (end_date > start_date)
);

-- At most one current term.
CREATE UNIQUE INDEX idx_terms_one_current ON terms(is_current) WHERE is_current;

-- =====================================================================
-- Teaching: a course (the subject) is taught as an offering
-- (that subject, in one term, by one teacher, usually for one batch).
-- =====================================================================

CREATE TABLE course_offerings (
    id         BIGSERIAL PRIMARY KEY,
    course_id  BIGINT      NOT NULL REFERENCES courses(id),
    term_id    BIGINT      NOT NULL REFERENCES terms(id),
    teacher_id BIGINT      REFERENCES teachers(id) ON DELETE SET NULL,
    batch_id   BIGINT      REFERENCES batches(id),
    capacity   INT         CHECK (capacity IS NULL OR capacity > 0),
    status     VARCHAR(20) NOT NULL DEFAULT 'OPEN',        -- OPEN, CLOSED
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Same subject, term and batch only once (batch may be empty = open to all).
CREATE UNIQUE INDEX uq_course_offerings
    ON course_offerings (course_id, term_id, (COALESCE(batch_id, 0)));

CREATE INDEX idx_course_offerings_teacher ON course_offerings(teacher_id);
CREATE INDEX idx_course_offerings_term    ON course_offerings(term_id);

-- Enrollments will point at an offering instead of a bare course.
-- Nullable for now; the next migration backfills it and then makes it required.
ALTER TABLE enrollments
    ADD COLUMN offering_id BIGINT REFERENCES course_offerings(id);

CREATE INDEX idx_enrollments_offering_id ON enrollments(offering_id);

-- =====================================================================
-- Files: one table for every upload. storage_key says where the bytes live
-- (a local path now, an S3 key later). The database never holds the bytes.
-- =====================================================================

CREATE TABLE stored_files (
    id            BIGSERIAL PRIMARY KEY,
    uploaded_by   BIGINT       REFERENCES users(id) ON DELETE SET NULL,
    original_name VARCHAR(255) NOT NULL,
    content_type  VARCHAR(100) NOT NULL,
    size_bytes    BIGINT       NOT NULL CHECK (size_bytes >= 0),
    storage_key   VARCHAR(500) NOT NULL UNIQUE,
    created_at    TIMESTAMPTZ  NOT NULL DEFAULT now()
);

-- =====================================================================
-- Coursework
-- =====================================================================

CREATE TABLE assignments (
    id             BIGSERIAL PRIMARY KEY,
    offering_id    BIGINT       NOT NULL REFERENCES course_offerings(id) ON DELETE CASCADE,
    created_by     BIGINT       REFERENCES teachers(id) ON DELETE SET NULL,
    title          VARCHAR(200) NOT NULL,
    description    TEXT,
    due_at         TIMESTAMPTZ  NOT NULL,
    max_marks      NUMERIC(6,2) NOT NULL CHECK (max_marks > 0),
    weight_percent NUMERIC(5,2) NOT NULL DEFAULT 0 CHECK (weight_percent BETWEEN 0 AND 100),
    allow_late     BOOLEAN      NOT NULL DEFAULT FALSE,
    status         VARCHAR(20)  NOT NULL DEFAULT 'DRAFT',  -- DRAFT, PUBLISHED, CLOSED
    published_at   TIMESTAMPTZ,
    created_at     TIMESTAMPTZ  NOT NULL DEFAULT now(),
    updated_at     TIMESTAMPTZ  NOT NULL DEFAULT now()
);

CREATE INDEX idx_assignments_offering ON assignments(offering_id);
CREATE INDEX idx_assignments_due_at   ON assignments(due_at);

-- Files the teacher attaches to an assignment (briefs, templates).
CREATE TABLE assignment_files (
    assignment_id BIGINT NOT NULL REFERENCES assignments(id)  ON DELETE CASCADE,
    file_id       BIGINT NOT NULL REFERENCES stored_files(id) ON DELETE CASCADE,
    PRIMARY KEY (assignment_id, file_id)
);

-- One submission per student per assignment. Resubmitting updates the row.
-- "marks <= the assignment's max_marks" is checked in the service, because
-- a CHECK cannot look at another table.
CREATE TABLE submissions (
    id            BIGSERIAL PRIMARY KEY,
    assignment_id BIGINT       NOT NULL REFERENCES assignments(id) ON DELETE CASCADE,
    student_id    BIGINT       NOT NULL REFERENCES students(id)    ON DELETE CASCADE,
    text_answer   TEXT,
    status        VARCHAR(20)  NOT NULL DEFAULT 'DRAFT',   -- DRAFT, SUBMITTED, GRADED
    submitted_at  TIMESTAMPTZ,
    is_late       BOOLEAN      NOT NULL DEFAULT FALSE,
    marks         NUMERIC(6,2) CHECK (marks IS NULL OR marks >= 0),
    feedback      TEXT,
    graded_by     BIGINT       REFERENCES teachers(id) ON DELETE SET NULL,
    graded_at     TIMESTAMPTZ,
    created_at    TIMESTAMPTZ  NOT NULL DEFAULT now(),
    updated_at    TIMESTAMPTZ  NOT NULL DEFAULT now(),
    UNIQUE (assignment_id, student_id)
);

CREATE INDEX idx_submissions_student ON submissions(student_id);

CREATE TABLE submission_files (
    submission_id BIGINT NOT NULL REFERENCES submissions(id)  ON DELETE CASCADE,
    file_id       BIGINT NOT NULL REFERENCES stored_files(id) ON DELETE CASCADE,
    PRIMARY KEY (submission_id, file_id)
);

-- =====================================================================
-- Exams, quizzes and results (things that are marked but not submitted)
-- =====================================================================

CREATE TABLE assessments (
    id             BIGSERIAL PRIMARY KEY,
    offering_id    BIGINT       NOT NULL REFERENCES course_offerings(id) ON DELETE CASCADE,
    title          VARCHAR(200) NOT NULL,
    kind           VARCHAR(20)  NOT NULL DEFAULT 'EXAM',   -- EXAM, QUIZ, PRACTICAL, OTHER
    max_marks      NUMERIC(6,2) NOT NULL CHECK (max_marks > 0),
    weight_percent NUMERIC(5,2) NOT NULL DEFAULT 0 CHECK (weight_percent BETWEEN 0 AND 100),
    held_on        DATE,
    published      BOOLEAN      NOT NULL DEFAULT FALSE,
    created_at     TIMESTAMPTZ  NOT NULL DEFAULT now()
);

CREATE INDEX idx_assessments_offering ON assessments(offering_id);

CREATE TABLE assessment_marks (
    id            BIGSERIAL PRIMARY KEY,
    assessment_id BIGINT       NOT NULL REFERENCES assessments(id) ON DELETE CASCADE,
    student_id    BIGINT       NOT NULL REFERENCES students(id)    ON DELETE CASCADE,
    marks         NUMERIC(6,2) NOT NULL CHECK (marks >= 0),
    remarks       VARCHAR(255),
    UNIQUE (assessment_id, student_id)
);

CREATE INDEX idx_assessment_marks_student ON assessment_marks(student_id);

-- Percentage to grade. The values below are a common 4.0 scale: change them
-- to match your institute. It is data, so no code change is needed.
CREATE TABLE grade_scale (
    min_percent  NUMERIC(5,2) PRIMARY KEY,
    grade        VARCHAR(5)   NOT NULL UNIQUE,
    grade_points NUMERIC(3,2) NOT NULL
);

INSERT INTO grade_scale (min_percent, grade, grade_points) VALUES
    (85, 'A+', 4.00),
    (75, 'A',  4.00),
    (70, 'A-', 3.70),
    (65, 'B+', 3.30),
    (60, 'B',  3.00),
    (55, 'B-', 2.70),
    (50, 'C+', 2.30),
    (45, 'C',  2.00),
    (40, 'C-', 1.70),
    (35, 'D',  1.00),
    (0,  'F',  0.00);

-- The published result for one student in one offering. It is a snapshot
-- written when the teacher publishes, so later edits never change history.
CREATE TABLE final_results (
    id            BIGSERIAL PRIMARY KEY,
    enrollment_id BIGINT       NOT NULL UNIQUE REFERENCES enrollments(id) ON DELETE CASCADE,
    total_percent NUMERIC(5,2) NOT NULL,
    grade         VARCHAR(5)   NOT NULL,
    grade_points  NUMERIC(3,2) NOT NULL,
    published_by  BIGINT       REFERENCES teachers(id) ON DELETE SET NULL,
    published_at  TIMESTAMPTZ  NOT NULL DEFAULT now()
);

-- =====================================================================
-- Communication
-- =====================================================================

-- Both offering_id and batch_id empty = for everyone.
CREATE TABLE announcements (
    id          BIGSERIAL PRIMARY KEY,
    author_id   BIGINT       REFERENCES users(id) ON DELETE SET NULL,
    offering_id BIGINT       REFERENCES course_offerings(id) ON DELETE CASCADE,
    batch_id    BIGINT       REFERENCES batches(id) ON DELETE CASCADE,
    title       VARCHAR(200) NOT NULL,
    body        TEXT         NOT NULL,
    created_at  TIMESTAMPTZ  NOT NULL DEFAULT now()
);

CREATE INDEX idx_announcements_offering ON announcements(offering_id);
CREATE INDEX idx_announcements_batch    ON announcements(batch_id);

CREATE TABLE notifications (
    id         BIGSERIAL PRIMARY KEY,
    user_id    BIGINT       NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    type       VARCHAR(30)  NOT NULL,   -- ASSIGNMENT_POSTED, DUE_SOON, GRADED, RESULT_PUBLISHED, ANNOUNCEMENT
    title      VARCHAR(200) NOT NULL,
    body       VARCHAR(500),
    link       VARCHAR(300),            -- page to open, e.g. /dashboard/assignments/12
    read_at    TIMESTAMPTZ,
    created_at TIMESTAMPTZ  NOT NULL DEFAULT now()
);

CREATE INDEX idx_notifications_user        ON notifications(user_id, created_at DESC);
CREATE INDEX idx_notifications_user_unread ON notifications(user_id, created_at DESC)
    WHERE read_at IS NULL;

-- =====================================================================
-- Supabase: block the public REST API on every new table.
-- Row level security with no policies denies anon/authenticated access.
-- The backend connects as the table owner, which is not affected.
-- =====================================================================

ALTER TABLE teachers          ENABLE ROW LEVEL SECURITY;
ALTER TABLE batches           ENABLE ROW LEVEL SECURITY;
ALTER TABLE terms             ENABLE ROW LEVEL SECURITY;
ALTER TABLE course_offerings  ENABLE ROW LEVEL SECURITY;
ALTER TABLE stored_files      ENABLE ROW LEVEL SECURITY;
ALTER TABLE assignments       ENABLE ROW LEVEL SECURITY;
ALTER TABLE assignment_files  ENABLE ROW LEVEL SECURITY;
ALTER TABLE submissions       ENABLE ROW LEVEL SECURITY;
ALTER TABLE submission_files  ENABLE ROW LEVEL SECURITY;
ALTER TABLE assessments       ENABLE ROW LEVEL SECURITY;
ALTER TABLE assessment_marks  ENABLE ROW LEVEL SECURITY;
ALTER TABLE grade_scale       ENABLE ROW LEVEL SECURITY;
ALTER TABLE final_results     ENABLE ROW LEVEL SECURITY;
ALTER TABLE announcements     ENABLE ROW LEVEL SECURITY;
ALTER TABLE notifications     ENABLE ROW LEVEL SECURITY;