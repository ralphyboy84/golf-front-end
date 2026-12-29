<?php

$SERVERNAME = "database";
$USERNAME = "root";
$PASSWORD = "";
$DATABASE = "golf";

$mysqli = new mysqli($SERVERNAME, $USERNAME, $PASSWORD, $DATABASE);

$sql = "
SELECT *
FROM clubs
WHERE clubId != 0
AND sg_course_id IS NULL
AND clubId IN (
    SELECT clubId
    FROM clubs
    GROUP BY clubId
    HAVING COUNT(*) = 1
)
ORDER BY name
LIMIT 50;
";

$result = $mysqli->query($sql);

if ($result->num_rows > 0) {
    while ($row = $result->fetch_assoc()) {
        $clubId = $row["clubId"];
        $courseId = $row["id"];

        $url = "https://www.scottishgolf.org/api/clubs/getCourses?clubId={$clubId}";

        $ch = curl_init();

        curl_setopt_array($ch, [
            CURLOPT_URL => $url,
            CURLOPT_RETURNTRANSFER => true,
            CURLOPT_FOLLOWLOCATION => true,
            CURLOPT_TIMEOUT => 30,
            CURLOPT_HTTPHEADER => ["Accept: application/json"],
        ]);

        $response = curl_exec($ch);

        if ($response === false) {
            die("cURL Error: " . curl_error($ch));
        }

        curl_close($ch);

        $courses = json_decode($response, true);

        if ($courses) {
            foreach ($courses as $course) {
                $sgCourseId = $course["CourseId"];

                // Skip courses that don't match an existing mapping
                if (
                    !empty($row["sg_course_id"]) &&
                    $row["sg_course_id"] != $sgCourseId
                ) {
                    continue;
                }

                // Skip ambiguous courses for now
                if (empty($row["sg_course_id"])) {
                    $check = $mysqli->prepare("
                        SELECT COUNT(*) FROM clubs WHERE clubId = ?
                    ");

                    $check->execute([$clubId]);
                    $check->bind_result($clubCount);
                    $check->fetch();
                    $check->close();

                    if (count($courses) > 1 || $clubCount > 1) {
                        echo "Multiple courses found for $clubId<br>";
                        break;
                    }

                    // Update Scottish Golf course ID
                    $stmt = $mysqli->prepare("
                        UPDATE clubs
                        SET sg_course_id = ?
                        WHERE id = ?
                    ");

                    $stmt->execute([$sgCourseId, $courseId]);
                }

                $url = "https://www.scottishgolf.org/api/clubs/getMarkers?courseId={$sgCourseId}&gender=M&isNineHoles=false&memberUid=1";

                $ch = curl_init();

                curl_setopt_array($ch, [
                    CURLOPT_URL => $url,
                    CURLOPT_RETURNTRANSFER => true,
                    CURLOPT_FOLLOWLOCATION => true,
                    CURLOPT_TIMEOUT => 30,
                    CURLOPT_HTTPHEADER => ["Accept: application/json"],
                ]);

                $response = curl_exec($ch);

                if ($response === false) {
                    die("cURL Error: " . curl_error($ch));
                }

                curl_close($ch);

                $markers = json_decode($response, true);

                if ($markers) {
                    $markers = array_column($markers, null, "MarkerId");

                    foreach ($markers as $marker) {
                        // Insert or update scorecard
                        $stmt = $mysqli->prepare("
                            INSERT INTO sg_scorecards (
                                course_id,
                                marker_id,
                                gender,
                                layout_code,
                                tee_name,
                                tee_colour,
                                course_rating,
                                slope_rating
                            )
                            VALUES (?, ?, 'M', 'FULL', ?, ?, ?, ?)
                            ON DUPLICATE KEY UPDATE
                                id = LAST_INSERT_ID(id),
                                tee_name = VALUES(tee_name),
                                tee_colour = VALUES(tee_colour),
                                course_rating = VALUES(course_rating),
                                slope_rating = VALUES(slope_rating),
                                imported_at = NOW()
                        ");

                        $stmt->execute([
                            $courseId,
                            $marker["MarkerId"],
                            $marker["DisplayMarkerName"],
                            $marker["MarkerColor"],
                            $marker["UsgaNzcr"],
                            $marker["SlopeRating"],
                        ]);

                        $scorecardId = $mysqli->insert_id;

                        // Insert or update individual holes
                        $stmt = $mysqli->prepare("
                            INSERT INTO sg_scorecard_holes (
                                scorecard_id,
                                hole_number,
                                hole_name,
                                par,
                                stroke_index,
                                yards,
                                metres
                            )
                            VALUES (?, ?, ?, ?, ?, ?, ?)
                            ON DUPLICATE KEY UPDATE
                                hole_name = VALUES(hole_name),
                                par = VALUES(par),
                                stroke_index = VALUES(stroke_index),
                                yards = VALUES(yards),
                                metres = VALUES(metres)
                        ");

                        foreach ($marker["Holes"] as $index => $hole) {
                            $stmt->execute([
                                $scorecardId,
                                $index + 1,
                                $hole["HoleName"],
                                $hole["Par"],
                                $hole["Stroke"],
                                $hole["DistanceYards"],
                                $hole["DistanceMetres"],
                            ]);
                        }

                        echo "Imported {$row["name"]} - 
                              {$marker["DisplayMarkerName"]} tees<br>";
                    }
                } else {
                    echo "No holes found for $clubId - $sgCourseId<br>";
                }
            }
        } else {
            echo "No courses found for $clubId<br>";
        }
    }
}
