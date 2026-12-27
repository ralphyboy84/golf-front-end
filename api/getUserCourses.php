<?php

header("Access-Control-Allow-Origin: *");
header("Content-Type: application/json; charset=utf-8");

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

$mysqli = new mysqli($SERVERNAME, $USERNAME, $PASSWORD, $DATABASE);

$sql = "
SELECT *
FROM usercourses
WHERE userid = '{$_GET["username"]}'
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
