-- V7: course offerings go live.
-- Every existing course gets one "Legacy" offering, every existing enrollment
-- is attached to it (grades are kept), and enrollments must now have an offering.
-- course_id on enrollments is kept for now, so the current screens keep working.

-- Offerings get their own dates, shown to students as the course duration.
ALTER TABLE course_offerings
    ADD COLUMN start_date DATE,
    ADD COLUMN end_date   DATE,
    ADD CONSTRAINT chk_offering_dates
        CHECK (start_date IS NULL OR end_date IS NULL OR end_date > start_date);

-- A term to hold everything that existed before terms did.
INSERT INTO terms (name, start_date, end_date, is_current)
SELECT 'Legacy', DATE '2000-01-01', DATE '2000-12-31', FALSE
WHERE NOT EXISTS (SELECT 1 FROM terms WHERE name = 'Legacy');

-- One open offering per existing course: no teacher, no batch, no dates.
INSERT INTO course_offerings (course_id, term_id, status)
SELECT c.id, t.id, 'OPEN'
FROM courses c
CROSS JOIN terms t
WHERE t.name = 'Legacy'
  AND NOT EXISTS (
      SELECT 1 FROM course_offerings o
      WHERE o.course_id = c.id AND o.term_id = t.id AND o.batch_id IS NULL
  );

-- Attach every existing enrollment to its course's Legacy offering.
UPDATE enrollments e
SET offering_id = o.id
FROM course_offerings o
JOIN terms t ON t.id = o.term_id
WHERE e.offering_id IS NULL
  AND o.course_id = e.course_id
  AND o.batch_id IS NULL
  AND t.name = 'Legacy';

-- Stop here (and roll everything back) if any enrollment was missed.
DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM enrollments WHERE offering_id IS NULL) THEN
        RAISE EXCEPTION 'V7: some enrollments have no offering';
    END IF;
END $$;

ALTER TABLE enrollments ALTER COLUMN offering_id SET NOT NULL;

ALTER TABLE enrollments
    ADD CONSTRAINT uq_enrollments_student_offering UNIQUE (student_id, offering_id);