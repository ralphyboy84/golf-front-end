<?php

header("Access-Control-Allow-Origin: http://localhost:5173");
header("Access-Control-Allow-Credentials: true");
header("Access-Control-Allow-Methods: GET, POST, OPTIONS");
header("Access-Control-Allow-Headers: Content-Type, Authorization");
header("Content-Type: application/json; charset=utf-8");

require_once "config.php";

$mysqli = new mysqli($SERVERNAME, $USERNAME, $PASSWORD, $DATABASE);

$sql = "
SELECT userid, id, region, coursetype, 9holes, category
FROM usercourses, clubs
WHERE userid = '{$_GET["username"]}'
AND usercourses.courseid = clubs.id
";

$result = $mysqli->query($sql);

if ($result->num_rows > 0) {
    $x = 0;

    while ($row = $result->fetch_assoc()) {
        $userCourses[$x] = $row;
        $x++;
    }
} else {
    $userCourses = [];
}

echo json_encode($userCourses);
