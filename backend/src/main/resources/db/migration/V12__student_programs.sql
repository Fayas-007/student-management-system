-- V12: which programs a student follows now (one, or two at the same time), and what the
-- student has studied before.
-- ADDITIVE ONLY: two new tables. No existing table or row is changed or deleted.

-- One row for each program of a student. The batch is empty until the office chooses one.
-- The program is empty only for a batch from before programs existed (see V9).
CREATE TABLE student_programs (
    id         BIGSERIAL PRIMARY KEY,
    student_id BIGINT      NOT NULL REFERENCES students(id) ON DELETE CASCADE,
    program_id BIGINT      REFERENCES programs(id),
    batch_id   BIGINT      REFERENCES batches(id) ON DELETE SET NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    CONSTRAINT uq_student_programs UNIQUE (student_id, program_id)
);

CREATE INDEX idx_student_programs_program ON student_programs(program_id);
CREATE INDEX idx_student_programs_batch   ON student_programs(batch_id);

-- Students who are in a batch today follow the program of that batch.
-- students.batch_id stays, and always holds the batch of the first program.
INSERT INTO student_programs (student_id, program_id, batch_id)
SELECT s.id, b.program_id, b.id
FROM students s
JOIN batches b ON b.id = s.batch_id
ORDER BY s.id;

-- Studies from before, at any institute: a title such as "Diploma", and the subject.
CREATE TABLE past_studies (
    id            BIGSERIAL PRIMARY KEY,
    student_id    BIGINT       NOT NULL REFERENCES students(id) ON DELETE CASCADE,
    title         VARCHAR(50)  NOT NULL,
    name          VARCHAR(150) NOT NULL,
    institute     VARCHAR(150),
    finished_year INT          CHECK (finished_year BETWEEN 1950 AND 2100),
    created_at    TIMESTAMPTZ  NOT NULL DEFAULT now()
);

CREATE INDEX idx_past_studies_student ON past_studies(student_id);

-- Supabase: block the public REST API, like every other table.
ALTER TABLE student_programs ENABLE ROW LEVEL SECURITY;
ALTER TABLE past_studies     ENABLE ROW LEVEL SECURITY;
