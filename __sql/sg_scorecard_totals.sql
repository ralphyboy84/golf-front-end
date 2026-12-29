CREATE OR REPLACE VIEW `sg_scorecard_totals` AS
SELECT
    s.id AS scorecard_id,
    s.course_id,
    s.marker_id,
    s.gender,
    s.layout_code,
    s.tee_name,
    s.tee_colour,
    s.course_rating,
    s.slope_rating,
    COUNT(h.id) AS hole_count,
    SUM(h.par) AS total_par,
    SUM(h.yards) AS total_yards,
    SUM(h.metres) AS total_metres,
    SUM(CASE WHEN h.par = 3 THEN 1 ELSE 0 END) AS par_3s,
    SUM(CASE WHEN h.par = 4 THEN 1 ELSE 0 END) AS par_4s,
    SUM(CASE WHEN h.par = 5 THEN 1 ELSE 0 END) AS par_5s,
    SUM(CASE WHEN h.par = 6 THEN 1 ELSE 0 END) AS par_6s
FROM sg_scorecards s
INNER JOIN sg_scorecard_holes h
    ON h.scorecard_id = s.id
GROUP BY
    s.id,
    s.course_id,
    s.marker_id,
    s.gender,
    s.layout_code,
    s.tee_name,
    s.tee_colour,
    s.course_rating,
    s.slope_rating;