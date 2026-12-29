<?php

session_start();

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

$sqlParams = [];
$selectParams = [];
$orderByParams = [];

if (
    isset($_GET["courseList"]) &&
    !empty($_GET["courseList"]) &&
    $_GET["courseList"] != "undefined"
) {
    $args = explode(",", $_GET["courseList"]);

    foreach ($args as $course) {
        $courseList[] = " '$course' ";
    }

    $sqlParams[] = " id IN (" . implode(",", $courseList) . ") ";
}

if (
    isset($_GET["courseId"]) &&
    !empty($_GET["courseId"]) &&
    (!isset($_GET["club"]) || empty($_GET["club"]))
) {
    $sqlParams[] = " id = '{$_GET["courseId"]}' ";
}

if (isset($_GET["location"]) && !empty($_GET["location"])) {
    $sqlParams[] = " lat != '0.000000' ";
}

if (
    isset($_GET["onlineBooking"]) &&
    !empty($_GET["onlineBooking"]) &&
    $_GET["onlineBooking"] != "undefined"
) {
    $sqlParams[] =
        " onlineBooking = '" .
        $_GET["onlineBooking"] .
        "' AND bookingSystem != ''
        AND working = 'Yes' ";
}

if (
    isset($_GET["top100"]) &&
    !empty($_GET["top100"]) &&
    $_GET["top100"] == "Yes"
) {
    $sqlParams[] = " top100 = 1 ";
} elseif (
    isset($_GET["top100"]) &&
    !empty($_GET["top100"]) &&
    $_GET["top100"] == "No"
) {
    $sqlParams[] = " top100 = 0 ";
}

if (
    isset($_GET["nineHoles"]) &&
    !empty($_GET["nineHoles"]) &&
    $_GET["nineHoles"] == "Yes"
) {
    $sqlParams[] = " 9holes = 1 ";
} elseif (
    isset($_GET["nineHoles"]) &&
    !empty($_GET["nineHoles"]) &&
    $_GET["nineHoles"] == "No"
) {
    $sqlParams[] = " 9holes = 0 ";
}

if (
    isset($_GET["ralphRecommends"]) &&
    !empty($_GET["ralphRecommends"]) &&
    $_GET["ralphRecommends"] == "Yes"
) {
    $sqlParams[] = " ralph_recommends = 1 ";
} elseif (
    isset($_GET["ralphRecommends"]) &&
    !empty($_GET["ralphRecommends"]) &&
    $_GET["ralphRecommends"] == "No"
) {
    $sqlParams[] = " ralph_recommends = 0 ";
}

if (
    isset($_GET["category"]) &&
    !empty($_GET["category"]) &&
    $_GET["category"] != "undefined"
) {
    $sqlParams[] = " category = '" . $_GET["category"] . "' ";
}

if (
    isset($_GET["links"]) &&
    !empty($_GET["links"]) &&
    $_GET["links"] == "Yes"
) {
    $sqlParams[] = " coursetype = 'links' ";
} elseif (
    isset($_GET["links"]) &&
    !empty($_GET["links"]) &&
    $_GET["links"] == "No"
) {
    $sqlParams[] = " coursetype = 'nonlinks' ";
}

if (
    isset($_GET["courseQualityOption"]) &&
    !empty($_GET["courseQualityOption"])
) {
    $args = explode(",", $_GET["courseQualityOption"]);

    foreach ($args as $category) {
        $newArgs[] = "'$category'";
    }

    $sqlParams[] = " category IN (" . implode(",", $newArgs) . ") ";
}

if (
    isset($_GET["courseTypeOption"]) &&
    !empty($_GET["courseTypeOption"]) &&
    $_GET["courseTypeOption"] != "na"
) {
    $sqlParams[] = " coursetype = '{$_GET["courseTypeOption"]}' ";
}

if (
    isset($_GET["lat"]) &&
    !empty($_GET["lat"]) &&
    isset($_GET["travelDistanceOption"]) &&
    !empty($_GET["travelDistanceOption"]) &&
    $_GET["lat"] != "undefined" &&
    $_GET["lon"] != "undefined" &&
    $_GET["travelDistanceOption"] != "undefined"
) {
    $lat = $_GET["lat"];
    $lon = $_GET["lon"];
    $travelDistanceOption = $_GET["travelDistanceOption"];

    $sqlParams[] = "
        location IS NOT NULL
        AND ST_Distance_Sphere(
            location,
            ST_GeomFromText('POINT($lon $lat)')
        ) <= $travelDistanceOption
        AND onlineBooking = 'Yes'
        ";

    $selectParams[] = "
        ST_Distance_Sphere(
            location,
            ST_GeomFromText('POINT($lon $lat)')
        ) as 'distance'
        ";

    $orderByParams[] = "distance";
} elseif (
    isset($_GET["lat"]) &&
    !empty($_GET["lat"]) &&
    $_GET["travelDistanceOption"] == 0
) {
    $lat = $_GET["lat"];
    $lon = $_GET["lon"];
    $travelDistanceOption = $_GET["travelDistanceOption"];

    $sqlParams[] = "
        location IS NOT NULL
        AND ST_Distance_Sphere(
            location,
            ST_GeomFromText('POINT($lon $lat)')
        ) <= 0
        AND onlineBooking = 'Yes'
        ";

    $selectParams[] = "
        ST_Distance_Sphere(
            location,
            ST_GeomFromText('POINT($lon $lat)')
        ) as 'distance'
        ";

    $orderByParams[] = "distance";
}

$selectSql = "";
$additionalSql = "";
$orderBySql = "";

if ($selectParams) {
    $selectSql = ", " . implode(", ", $selectParams);
}

if ($sqlParams) {
    $additionalSql = " WHERE " . implode(" AND ", $sqlParams);
}

if ($orderByParams) {
    $orderBySql = implode(", ", $orderByParams) . ", ";
}

$sql = "
SELECT *,
IF (
    EXISTS (SELECT 1 FROM opens WHERE opens.clubid = clubs.id),
    1,
    0
) as opens
$selectSql
FROM clubs
$additionalSql 
ORDER BY $orderBySql name ASC
";

$golfCourses = [];
$result = $mysqli->query($sql);

if ($result->num_rows > 0) {
    while ($row = $result->fetch_assoc()) {
        $loggedIn = 0;

        if (isset($_SESSION["username"])) {
            $loggedIn = 1;
        }

        $golfCourses[$row["id"]] = [
            "name" => $row["name"],
            "bookingLink" => $row["bookingLink"],
            "openBookingLink" => $row["openBookingLink"],
            "onlineBooking" => $row["onlineBooking"],
            "openBooking" => $row["openBooking"],
            "bookingSystem" => $row["bookingSystem"],
            "openBookingSystem" => $row["openBookingSystem"],
            "availabilityDays" => format_availability_days(
                $row["availabilityDays"],
            ),
            "region" => $row["region"],
            "working" => $row["working"],
            "location" => [
                "lat" => $row["lat"],
                "lon" => $row["lon"],
            ],
            "courseId" => $row["courseId"],
            "clubId" => $row["clubId"],
            "reason" => $row["reason"],
            "baseUrl" => $row["baseUrl"],
            "clubv1hub" => $row["clubv1hub"],
            "clubv1opencourseid" => $row["clubv1opencourseid"],
            "brsDomain" => $row["brsDomain"],
            "brsCourseId" => $row["brsCourseId"],
            "image" => $row["image"],
            "top100" => $row["top100"],
            "category" => $row["category"],
            "coursetype" => $row["coursetype"],
            "description" => $row["description"],
            "youtube" => $row["youtube"],
            "facebook" => $row["facebook"],
            "instagram" => $row["instagram"],
            "website" => $row["website"],
            "ralph_recommends" => $row["ralph_recommends"],
            "opens" => $row["opens"],
            "nineHoler" => $row["9holes"],
            "instagram_reel" => $row["instagram_reel"],
            "loggedIn" => $loggedIn,
            "scorecards" => [],
        ];

        unset($coursesArray);
    }
}

function format_availability_days($days)
{
    $days = explode(",", $days);

    if ($days && !empty($days[0])) {
        return $days;
    }

    return;
}

function get_course_name($course, $golfCourses)
{
    return $golfCourses[$course]["name"];
}

function get_booking_url($courseInfo, $date)
{
    if ($courseInfo["bookingSystem"] == "clubv1") {
        return $courseInfo["bookingLink"] . "?date={$date}";
    }

    if ($courseInfo["bookingSystem"] != "dotgolf") {
        return $courseInfo["bookingLink"] . "?date=" . $date;
    }

    return $courseInfo["bookingLink"] .
        "?date=$date&ClubId={$courseInfo["clubId"]}";
}

function get_courses_for_area($region, $courseList)
{
    $regionArray = explode(",", $region);

    $newArray = [];

    if ($regionArray) {
        foreach ($regionArray as $region) {
            foreach ($courseList as $courseName => $courseInfo) {
                if (
                    isset($courseInfo["region"]) &&
                    $courseInfo["region"] == $region
                ) {
                    $newArray[$courseName] = $courseInfo;
                }
            }
        }
    }

    return $newArray;
}

function get_courses_from_array($coursesToFind, $courseList)
{
    foreach ($courseList as $courseName => $courseInfo) {
        if (in_array($courseName, $coursesToFind)) {
            $newArray[$courseName] = $courseInfo;
        }
    }

    return $newArray;
}

if (
    isset($_GET["region"]) &&
    !empty($_GET["region"]) &&
    $_GET["region"] != "undefined"
) {
    $golfCourses = get_courses_for_area($_GET["region"], $golfCourses);
}

if (!empty($golfCourses)) {
    $courseIds = array_map("intval", array_keys($golfCourses));

    $scorecardSql =
        "
        SELECT *
        FROM sg_scorecard_totals
        WHERE course_id IN (" .
        implode(",", $courseIds) .
        ")
        ORDER BY
            course_id,
            hole_count DESC,
            total_yards DESC
    ";

    $scorecardResult = $mysqli->query($scorecardSql);

    while ($row = $scorecardResult->fetch_assoc()) {
        $courseId = $row["course_id"];

        if (isset($golfCourses[$courseId])) {
            $golfCourses[$courseId]["scorecards"][] = [
                "scorecardId" => $row["scorecard_id"],
                "markerId" => $row["marker_id"],
                "teeName" => $row["tee_name"],
                "teeColour" => $row["tee_colour"],
                "gender" => $row["gender"],
                "layoutCode" => $row["layout_code"],
                "courseRating" => (float) $row["course_rating"],
                "slopeRating" => (int) $row["slope_rating"],
                "holeCount" => (int) $row["hole_count"],
                "par" => (int) $row["total_par"],
                "yards" => (int) $row["total_yards"],
                "metres" => (int) $row["total_metres"],
                "par3s" => (int) $row["par_3s"],
                "par4s" => (int) $row["par_4s"],
                "par5s" => (int) $row["par_5s"],
                "par6s" => (int) $row["par_6s"],
            ];
        }
    }
}
