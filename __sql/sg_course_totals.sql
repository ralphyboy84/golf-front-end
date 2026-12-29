CREATE OR REPLACE VIEW `sg_course_totals` AS
SELECT
    course_id,
    MIN(total_yards) AS shortest_yards,
    MAX(total_yards) AS longest_yards,
    COUNT(*) AS scorecard_count
FROM sg_scorecard_totals
WHERE hole_count = 18
GROUP BY course_id;