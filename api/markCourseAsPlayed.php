<?php

header("Access-Control-Allow-Origin: http://localhost:5173");
header("Access-Control-Allow-Credentials: true");
header("Access-Control-Allow-Methods: GET, POST, OPTIONS");
header("Access-Control-Allow-Headers: Content-Type, Authorization");
header("Content-Type: application/json; charset=utf-8");

session_start();

require_once "config.php";

$mysqli = new mysqli($SERVERNAME, $USERNAME, $PASSWORD, $DATABASE);

if ($_SESSION["username"]) {
    $sql = "
    SELECT *
    FROM usercourses
    WHERE userid = '{$_SESSION["username"]}'
    AND courseid = '{$_POST["courseid"]}'
    ";

    $result = $mysqli->query($sql);

    if ($result->num_rows == 0) {
        $sql = "
        INSERT INTO usercourses (`userid`, `courseid`)
        VALUES
        ('{$_SESSION["username"]}', '{$_POST["courseid"]}')
        ";

        $mysqli->query($sql);

        $args["success"] = "link created";
    } else {
        $args["error"] = "already added";
    }
} else {
    $args["error"] = "no session";
}

echo json_encode($args);
