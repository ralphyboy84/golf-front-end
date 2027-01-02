<?php

header("Access-Control-Allow-Origin: http://localhost:5173");
header("Access-Control-Allow-Credentials: true");
header("Access-Control-Allow-Methods: GET, POST, OPTIONS");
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

require_once __DIR__ . "/config.php";

$selectedVenues = ["carnoustie", "crudenbay", "northberwick", "royaldornoch"];

$placeholders = implode(", ", array_fill(0, count($selectedVenues), "?"));

$sql = "
    SELECT
        v.id,
        v.name,
        m.distance,
        m.duration
    FROM clubs AS c
    JOIN clubs AS v
        ON v.id IN ($placeholders)
    JOIN mapping_new AS m ON (
        (
            m.from_lat = c.lat
            AND m.from_lon = c.lon
            AND m.to_lat = v.lat
            AND m.to_lon = v.lon
        )
        OR
        (
            m.from_lat = v.lat
            AND m.from_lon = v.lon
            AND m.to_lat = c.lat
            AND m.to_lon = c.lon
        )
    )
    WHERE c.id = ?
";

mysqli_report(MYSQLI_REPORT_ERROR | MYSQLI_REPORT_STRICT);

try {
    $mysqli = new mysqli($SERVERNAME, $USERNAME, $PASSWORD, $DATABASE);

    $mysqli->set_charset("utf8mb4");

    $stmt = $mysqli->prepare($sql);

    $params = [...$selectedVenues, $courseId];

    $stmt->bind_param(str_repeat("s", count($params)), ...$params);

    $stmt->execute();

    $stmt->bind_result($id, $name, $distance, $duration);

    $journeys = [];

    while ($stmt->fetch()) {
        $journeys[$id] = [
            "distance" => (string) $distance,
            "duration" => gmdate("H:i:s", (int) $duration),
            "name" => $name,
        ];
    }

    // Preserve the original venue ordering
    $result = [];

    foreach ($selectedVenues as $venue) {
        if (isset($journeys[$venue])) {
            $result[$venue] = $journeys[$venue];
        }
    }

    echo json_encode($result, JSON_THROW_ON_ERROR);
} catch (mysqli_sql_exception | JsonException $e) {
    error_log($e->getMessage());
    http_response_code(500);
    echo "[]";
}

require_once "audit.php";

auditEvent($mysqli, "travel_time_viewed", $_GET["courseid"]);
