
<?php
$SERVERNAME = "database";
$USERNAME = "root";
$PASSWORD = "";
$DATABASE = "golf";

$mysqli = new mysqli($SERVERNAME, $USERNAME, $PASSWORD, $DATABASE);

$sql = "
SELECT *
FROM clubs c
WHERE c.clubId != 0
AND NOT EXISTS (
    SELECT 1
    FROM sg_scorecards s
    WHERE s.course_id = c.id
    AND s.gender = 'M'
    AND s.layout_code = 'FULL'
)
AND (
    c.sg_course_id IS NOT NULL
    OR c.clubId IN (
        SELECT clubId
        FROM clubs
        GROUP BY clubId
        HAVING COUNT(*) = 1
    )
)
ORDER BY c.name
LIMIT 50;
";

$result = $mysqli->query($sql);

if ($result->num_rows > 0) {
    while ($row = $result->fetch_assoc()) {
        $clubId = $row["clubId"];
        $courseId = $row["id"];

        // Use existing Scottish Golf course ID if available
        if (!empty($row["sg_course_id"])) {
            $sgCourseId = $row["sg_course_id"];

            echo "Using existing mapping for {$row["name"]}<br>";
        } else {
            // Discover Scottish Golf course ID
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
                echo "cURL Error: " . curl_error($ch) . "<br>";
                curl_close($ch);
                continue;
            }

            curl_close($ch);

            $courses = json_decode($response, true);

            if (empty($courses) || !is_array($courses)) {
                echo "No courses found for {$row["name"]}<br>";
                continue;
            }

            // Skip ambiguous course mappings
            if (count($courses) !== 1) {
                echo "Multiple courses found for {$row["name"]}<br>";
                continue;
            }

            $sgCourseId = $courses[0]["CourseId"];

            // Update Scottish Golf course ID
            $stmt = $mysqli->prepare("
                UPDATE clubs
                SET sg_course_id = ?
                WHERE id = ?
            ");

            $stmt->execute([$sgCourseId, $courseId]);
            $stmt->close();

            echo "New mapping saved for {$row["name"]}<br>";
        }

        // Retrieve scorecard markers using Scottish Golf course ID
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
            echo "cURL Error: " . curl_error($ch) . "<br>";
            curl_close($ch);
            continue;
        }

        curl_close($ch);

        $markers = json_decode($response, true);

        if (!empty($markers) && is_array($markers)) {
            $markers = array_column($markers, null, "MarkerId");

            // Import each course within a transaction
            $mysqli->begin_transaction();

            try {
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

                    $stmt->close();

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

                    $stmt->close();
                }

                $mysqli->commit();

                echo "Successfully imported {$row["name"]} - " .
                    count($markers) .
                    " sets of tees<br>";
            } catch (Throwable $e) {
                $mysqli->rollback();

                echo "Import failed for {$row["name"]}: " .
                    $e->getMessage() .
                    "<br>";
            }
        } else {
            echo "No markers found for {$row["name"]} - $sgCourseId<br>";
        }
    }
} else {
    echo "No outstanding eligible courses found.<br>";
}

$mysqli->close();

