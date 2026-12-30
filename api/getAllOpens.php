<?php

header("Access-Control-Allow-Origin: http://localhost:5173");
header("Access-Control-Allow-Credentials: true");
header("Access-Control-Allow-Methods: GET, POST, OPTIONS");
header("Access-Control-Allow-Headers: Content-Type, Authorization");

session_start();

require_once "database/database.php";
require_once "opens/opens.php";
require_once "config.php";

$database = new database($SERVERNAME, $USERNAME, $PASSWORD, $DATABASE);

$regions = "";
$courses = "";
$top100 = "";
$keyword = "";
$distance = "";
$latlon = "";
$played = "";

if (isset($_GET["regions"]) && !empty($_GET["regions"])) {
    $regions = $_GET["regions"];
}

if (isset($_GET["top100"]) && !empty($_GET["top100"])) {
    $top100 = $_GET["top100"];
}

if (isset($_GET["courses"]) && !empty($_GET["courses"])) {
    $courses = $_GET["courses"];
}

if (isset($_GET["keyword"]) && !empty($_GET["keyword"])) {
    $keyword = $_GET["keyword"];
}

if (isset($_GET["distance"]) && !empty($_GET["distance"])) {
    $distance = $_GET["distance"];
}

if (isset($_GET["latlon"]) && !empty($_GET["latlon"])) {
    $latlon = $_GET["latlon"];
}

if (isset($_GET["played"]) && !empty($_GET["played"])) {
    $played = $_GET["played"];
}

$opens = new opens();
$allOpens = $opens->getAllOpens(
    $database->getDatabaseConnection(),
    $regions,
    $top100,
    $courses,
    $keyword,
    $distance,
    $latlon,
    $played,
);

echo json_encode($allOpens, JSON_INVALID_UTF8_SUBSTITUTE);
