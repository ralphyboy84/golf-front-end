<?php
declare(strict_types=1);

header("Access-Control-Allow-Origin: http://localhost:5173");
header("Access-Control-Allow-Credentials: true");
header("Access-Control-Allow-Methods: GET, POST, OPTIONS");
header("Access-Control-Allow-Headers: Content-Type, X-Wishlist-Token");
header("Content-Type: application/json; charset=utf-8");

function wishlistResponse(array $data, int $status = 200): never
{
    $json = json_encode($data, JSON_THROW_ON_ERROR | JSON_UNESCAPED_UNICODE);
    http_response_code($status);
    echo $json;
    exit;
}

// Use competition-specific destinations, never the ordinary visitor tee sheet.
function wishlistOpenUrl(array $row): ?string
{
    $id = trim((string) $row["openid"]);
    if ($id === "" || $id === "0") {
        return null;
    }
    $id = rawurlencode($id);
    switch (strtolower(trim((string) $row["openBookingSystem"]))) {
        case "brs":
            $domain = trim((string) $row["brsDomain"]);
            if ($domain === "" || $domain === "0") {
                return null;
            }
            return "https://visitors.brsgolf.com/" . rawurlencode($domain)
                . "#/open-competitions/$id/teesheet";

        case "clubv1":
            $token = trim((string) $row["token"]);
            if ($token === "" || $token === "0") {
                return null;
            }
            return "https://howdidido-whs.clubv1.com/hdidbooking/open?token="
                . rawurlencode($token) . "&cid=$id&rd=1";

        case "intelligent":
            $base = rtrim(trim((string) $row["baseUrl"]), "/");
            if (!filter_var($base, FILTER_VALIDATE_URL)
                || !preg_match('~^https?://[^/?#@]+(?:/[^?#]*)?$~i', $base)) {
                return null;
            }
            return "$base/competition2.php?tab=details&compid=$id";

        default:
            return null;
    }
}

$method = $_SERVER["REQUEST_METHOD"];
if ($method === "OPTIONS") {
    http_response_code(204);
    exit;
}
if (!in_array($method, ["GET", "POST"], true)) {
    header("Allow: GET, POST, OPTIONS");
    wishlistResponse(["error" => "Method not allowed"], 405);
}

session_start();
header("Cache-Control: private, no-store");
$user = $_SESSION["username"] ?? null;
if (!is_string($user) || $user === "") {
    wishlistResponse(["error" => "Please log in"], 401);
}

// Bind writes to the user whose list was loaded, even if another tab switches account.
if (($_SESSION["wishlistOwner"] ?? null) !== $user || empty($_SESSION["wishlistToken"])) {
    $_SESSION["wishlistOwner"] = $user;
    $_SESSION["wishlistToken"] = bin2hex(random_bytes(32));
}
$token = $_SESSION["wishlistToken"];
session_write_close();

if ($method === "POST" && !hash_equals($token, $_SERVER["HTTP_X_WISHLIST_TOKEN"] ?? "")) {
    wishlistResponse(["error" => "Reload the page before changing your wishlist"], 403);
}

$id = $method === "POST" ? ($_POST["courseid"] ?? "") : ($_GET["courseid"] ?? null);
if ($id !== null && (!is_string($id) || trim($id) === "" || strlen($id) > 400)) {
    wishlistResponse(["error" => "Invalid course"], 400);
}

require_once __DIR__ . "/config.php";
mysqli_report(MYSQLI_REPORT_ERROR | MYSQLI_REPORT_STRICT);

try {
    $db = new mysqli($SERVERNAME, $USERNAME, $PASSWORD, $DATABASE);
    $db->set_charset("utf8mb4");

    if ($method === "POST") {
        $action = $_POST["action"] ?? "";
        if ($action === "save") {
            $course = $db->execute_query("SELECT id FROM clubs WHERE id = ?", [$id])->fetch_assoc();
            if (!$course) {
                wishlistResponse(["error" => "Course not found"], 404);
            }
            $db->execute_query(
                "INSERT INTO user_wish_list (userid, courseid) VALUES (?, ?)
                 ON DUPLICATE KEY UPDATE courseid = VALUES(courseid)",
                [$user, $course["id"]]
            );
        } elseif ($action === "remove") {
            $db->execute_query(
                "DELETE FROM user_wish_list WHERE userid = ? AND courseid = ?",
                [$user, $id]
            );
        } else {
            wishlistResponse(["error" => "Invalid action"], 400);
        }
        wishlistResponse(["saved" => $action === "save"]);
    }

    if ($id !== null) {
        $result = $db->execute_query(
            "SELECT 1 FROM user_wish_list WHERE userid = ? AND courseid = ?",
            [$user, $id]
        );
        wishlistResponse(["saved" => $result->num_rows > 0, "token" => $token]);
    }

    $today = (new DateTimeImmutable("today", new DateTimeZone("Europe/London")))->format("Y-m-d");
    // Store canonical clubs.id values on save. The binary comparison also works
    // when the legacy clubs table and the new wishlist have different collations.
    $result = $db->execute_query(
        "SELECT c.id, c.name, c.region, c.image, c.category, c.ralph_recommends,
                c.openBookingSystem, c.brsDomain, c.baseUrl, o.openid, o.token,
                o.name AS open_name, DATE(o.date) AS open_date
         FROM user_wish_list w
         JOIN clubs c ON c.id = BINARY w.courseid
         LEFT JOIN opens o ON o.clubid = c.id AND o.date >= ?
         WHERE w.userid = ?
         ORDER BY o.date IS NULL, o.date, c.name, c.id, o.name",
        [$today, $user]
    );

    $courses = [];
    while ($row = $result->fetch_assoc()) {
        $key = $row["id"];
        $courses[$key] ??= [
            "id" => (string) $key,
            "name" => $row["name"],
            "region" => $row["region"],
            "image" => $row["image"] === "Yes",
            "category" => $row["category"],
            "recommended" => (bool) $row["ralph_recommends"],
            "opens" => [],
        ];
        if ($row["open_date"] !== null) {
            $courses[$key]["opens"][] = [
                "date" => $row["open_date"],
                "name" => $row["open_name"],
                "url" => wishlistOpenUrl($row),
            ];
        }
    }
    wishlistResponse(["courses" => array_values($courses), "token" => $token]);
} catch (Throwable $e) {
    error_log("Wishlist error " . $e->getCode());
    wishlistResponse(["error" => "Could not process the wishlist"], 500);
}
