<?php

header("Access-Control-Allow-Origin: http://localhost:5173");
header("Access-Control-Allow-Credentials: true");
header("Access-Control-Allow-Methods: GET, POST, OPTIONS");
header("Access-Control-Allow-Headers: Content-Type, Authorization");
header("Content-Type: application/json; charset=utf-8");

$input = $_GET["ids"] ?? "";
if (
    !is_string($input) ||
    !preg_match('/^[1-9][0-9]{0,19}(?:,[1-9][0-9]{0,19}){0,99}$/D', $input)
) {
    http_response_code(400);
    echo '{"error":"Supply 1 to 100 scorecard IDs"}';
    exit();
}

$ids = array_values(array_unique(explode(",", $input)));

try {
    if ($_SERVER["HTTP_HOST"] == "localhost") {
        //dev settings
        $SERVERNAME = "database";
        $USERNAME = "root";
        $PASSWORD = "";
        $DATABASE = "golf";
    } else {
        $SERVERNAME = "localhost";
        $USERNAME = "ralphwar";
        $PASSWORD = "Rdubz1984";
        $DATABASE = "ralphwar_golf";
    }

    mysqli_report(MYSQLI_REPORT_ERROR | MYSQLI_REPORT_STRICT);
    // Replace this connection block with your existing mysqli bootstrap if preferred.
    $mysqli = new mysqli($SERVERNAME, $USERNAME, $PASSWORD, $DATABASE);
    $mysqli->set_charset("utf8mb4");
    $marks = implode(",", array_fill(0, count($ids), "?"));
    $stmt = $mysqli->prepare("
    SELECT scorecard_id, hole_number, hole_name, yards, par, stroke_index
    FROM sg_scorecard_holes WHERE scorecard_id IN ($marks)
    ORDER BY scorecard_id, hole_number
    ");

    $stmt->bind_param(str_repeat("s", count($ids)), ...$ids);
    $stmt->execute();
    $stmt->bind_result($id, $number, $name, $yards, $par, $si);
    $cards = [];
    while ($stmt->fetch()) {
        $cards[$id][] = [
            "number" => (int) $number,
            "name" => $name,
            "yards" => $yards,
            "par" => $par,
            "si" => $si,
        ];
    }
    echo json_encode((object) $cards, JSON_THROW_ON_ERROR);
} catch (Throwable $error) {
    error_log("Scorecard lookup failed: " . $error->getMessage());
    http_response_code(500);
    echo '{"error":"Unable to load scorecards"}';
}
