-- V8: a student can take the same course again in another term.
-- The old rule was one enrollment per student and course. The rule that stays is
-- uq_enrollments_student_offering (V7): one enrollment per student and offering.
-- The service also blocks the same course twice in one term.
-- No rows are changed.

-- The original tables were not always created by V1, so the old rule may have
-- another name. Find it by its columns instead of by its name.
DO $$
DECLARE
    item RECORD;
BEGIN
    FOR item IN
        SELECT i.indexrelid::regclass AS index_name, c.conname
        FROM pg_index i
        LEFT JOIN pg_constraint c
               ON c.conindid = i.indexrelid AND c.contype = 'u'
        WHERE i.indrelid = 'enrollments'::regclass
          AND i.indisunique
          AND NOT i.indisprimary
          AND i.indnkeyatts = 2
          AND (
              SELECT array_agg(a.attname::text ORDER BY a.attname::text)
              FROM pg_attribute a
              WHERE a.attrelid = i.indrelid AND a.attnum = ANY (i.indkey::smallint[])
          ) = ARRAY['course_id', 'student_id']
    LOOP
        IF item.conname IS NOT NULL THEN
            EXECUTE format('ALTER TABLE enrollments DROP CONSTRAINT %I', item.conname);
        ELSE
            EXECUTE format('DROP INDEX %s', item.index_name);
        END IF;
    END LOOP;
END $$;

-- The old rule also worked as an index for looking up a student's courses.
CREATE INDEX IF NOT EXISTS idx_enrollments_student_course
    ON enrollments (student_id, course_id);
