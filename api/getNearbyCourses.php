<?php

header("Access-Control-Allow-Origin: http://localhost:5173");
header("Access-Control-Allow-Credentials: true");
header("Access-Control-Allow-Methods: GET, OPTIONS");
header("Access-Control-Allow-Headers: Content-Type, Authorization");
header("Content-Type: application/json; charset=utf-8");

if ($_SERVER["REQUEST_METHOD"] === "OPTIONS") {
    http_response_code(204);
    exit();
}

$courseId = $_GET["courseid"] ?? null;

if (!is_string($courseId) || trim($courseId) === "") {
    http_response_code(400);
    echo "[]";
    exit();
}

session_start(["read_and_close" => true]);
header("Cache-Control: private, no-store");
$username = $_SESSION["username"] ?? null;
if (!is_string($username) || $username === "") {
    $username = null;
}

require_once __DIR__ . "/config.php";

// Look up both ends of the stored pair. Separate courses may share a location.
$sql = "
    SELECT nearby.*,
           EXISTS (
               SELECT 1
               FROM usercourses uc
               WHERE uc.courseid = nearby.id
                 AND LOWER(uc.userid) = LOWER(?)
           ) AS played
    FROM (
        SELECT v.id, v.name, j.distance, j.duration, j.same_location,
               v.category, v.ralph_recommends
        FROM (
            SELECT m.to_lat AS lat, m.to_lon AS lon, m.distance, m.duration, 0 AS same_location
            FROM clubs c
            JOIN mapping_new m ON m.from_lat = c.lat AND m.from_lon = c.lon
            WHERE c.id = ? AND c.region <> 'islands'

            UNION ALL

            SELECT m.from_lat, m.from_lon, m.distance, m.duration, 0
            FROM clubs c
            JOIN mapping_new m ON m.to_lat = c.lat AND m.to_lon = c.lon
            WHERE c.id = ? AND c.region <> 'islands'

            UNION ALL

            SELECT c.lat, c.lon, 0, 0, 1
            FROM clubs c
            WHERE c.id = ? AND c.region <> 'islands'
              AND (c.lat <> 0 OR c.lon <> 0)
        ) j
        JOIN clubs v ON v.lat = j.lat AND v.lon = j.lon
        WHERE v.id <> ? AND v.region <> 'islands'
        ORDER BY j.distance, j.duration, v.name, v.id
        LIMIT 5
    ) nearby
    ORDER BY nearby.distance, nearby.duration, nearby.name, nearby.id
";

mysqli_report(MYSQLI_REPORT_ERROR | MYSQLI_REPORT_STRICT);

try {
    $mysqli = new mysqli($SERVERNAME, $USERNAME, $PASSWORD, $DATABASE);
    $mysqli->set_charset("utf8mb4");

    $stmt = $mysqli->prepare($sql);
    $stmt->bind_param(
        "sssss",
        $username,
        $courseId,
        $courseId,
        $courseId,
        $courseId,
    );
    $stmt->execute();
    $stmt->bind_result(
        $id,
        $name,
        $distance,
        $duration,
        $sameLocation,
        $category,
        $recommended,
        $played,
    );

    $courses = [];

    while ($stmt->fetch()) {
        $courses[] = [
            "id" => $id,
            "name" => $name,
            "distance" => (int) $distance,
            "duration" => gmdate("H:i:s", (int) $duration),
            "sameLocation" => (bool) $sameLocation,
            "category" => $category,
            "ralph_recommends" => (int) $recommended,
            "played" => $username !== null && (bool) $played,
        ];
    }

    echo json_encode($courses, JSON_THROW_ON_ERROR);
} catch (mysqli_sql_exception | JsonException $e) {
    error_log($e->getMessage());
    http_response_code(500);
    echo "[]";
}

require_once "audit.php";

auditEvent($mysqli, "nearby_courses_viewed", $_GET["courseid"]);
