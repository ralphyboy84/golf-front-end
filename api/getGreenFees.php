<?php

header("Access-Control-Allow-Origin: http://localhost:5173");
header("Access-Control-Allow-Credentials: true");
header("Access-Control-Allow-Methods: GET, POST, OPTIONS");
header("Access-Control-Allow-Headers: Content-Type, Authorization");
header("Content-Type: application/json; charset=utf-8");

$id = $_GET["courseid"] ?? null;

if (!is_string($id) || trim($id) === "" || strlen($id) > 400) {
    http_response_code(400);
    echo "[]";
    exit();
}
try {
    mysqli_report(MYSQLI_REPORT_ERROR | MYSQLI_REPORT_STRICT);
    require "config.php";
    $year = (int) date("Y");

    $mysqli = new mysqli($SERVERNAME, $USERNAME, $PASSWORD, $DATABASE);
    $stmt = $mysqli->prepare(
        "SELECT fee_year, season, date_from, date_to, days_of_week, time_from, time_to,
                rate_type, eligibility, holes, min_players, max_players,
                price, price_max, price_from, notes, source_url, last_verified
         FROM green_fees WHERE course_id = ? AND fee_year = ?
         ORDER BY date_from, holes, min_players, time_from, price",
    );
    $stmt->bind_param("si", $id, $year);
    $stmt->execute();
    echo json_encode(
        $stmt->get_result()->fetch_all(MYSQLI_ASSOC),
        JSON_THROW_ON_ERROR,
    );
} catch (Throwable $error) {
    http_response_code(500);
    echo "[]";
}
