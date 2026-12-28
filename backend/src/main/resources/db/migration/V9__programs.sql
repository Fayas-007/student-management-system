-- V9: programs (e.g. "HND in Computing, 24 months") and their curriculum.
-- ADDITIVE ONLY: no existing row is changed. Existing batches keep an empty
-- program_id until an admin chooses their program.

CREATE TABLE programs (
    id              BIGSERIAL PRIMARY KEY,
    department_id   BIGINT       NOT NULL REFERENCES departments(id),
    code            VARCHAR(20)  NOT NULL UNIQUE,
    name            VARCHAR(150) NOT NULL,
    level           VARCHAR(30),
    duration_months INT          NOT NULL CHECK (duration_months BETWEEN 1 AND 120),
    description     VARCHAR(500),
    status          VARCHAR(20)  NOT NULL DEFAULT 'ACTIVE',   -- ACTIVE, ARCHIVED
    created_at      TIMESTAMPTZ  NOT NULL DEFAULT now()
);

CREATE INDEX idx_programs_department ON programs(department_id);

-- The expected end date of a batch is start_date + duration_months. It is
-- worked out in the code and not stored.
ALTER TABLE batches
    ADD COLUMN program_id BIGINT REFERENCES programs(id);

CREATE INDEX idx_batches_program ON batches(program_id);

-- Curriculum: which courses belong to a program, in which semester, and
-- whether every student takes it (core) or it is a choice (elective).
CREATE TABLE program_courses (
    program_id  BIGINT  NOT NULL REFERENCES programs(id) ON DELETE CASCADE,
    course_id   BIGINT  NOT NULL REFERENCES courses(id),
    semester_no INT     NOT NULL CHECK (semester_no > 0),
    is_core     BOOLEAN NOT NULL DEFAULT TRUE,
    PRIMARY KEY (program_id, course_id)
);

CREATE INDEX idx_program_courses_course ON program_courses(course_id);

-- Supabase: block the public REST API, like every other table.
ALTER TABLE programs        ENABLE ROW LEVEL SECURITY;
ALTER TABLE program_courses ENABLE ROW LEVEL SECURITY;
