-- V10: a published result keeps the credits the course had on that day, so
-- editing the course later does not change the GPA of old results.
-- Nothing has written to final_results before this version, but the steps also
-- work when it has rows.

ALTER TABLE final_results ADD COLUMN credits INT;

UPDATE final_results r
SET credits = COALESCE(c.credits, 0)
FROM enrollments e
JOIN courses c ON c.id = e.course_id
WHERE e.id = r.enrollment_id;

ALTER TABLE final_results
    ALTER COLUMN credits SET NOT NULL,
    ADD CONSTRAINT chk_final_results_credits CHECK (credits >= 0);
