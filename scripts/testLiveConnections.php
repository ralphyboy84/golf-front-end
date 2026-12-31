<?php

require_once "../api/config_live.php";

mysqli_report(MYSQLI_REPORT_ERROR | MYSQLI_REPORT_STRICT);

try {
    $mysqli = mysqli_init();

    $mysqli->options(MYSQLI_OPT_CONNECT_TIMEOUT, 10);
    $mysqli->options(MYSQLI_OPT_SSL_VERIFY_SERVER_CERT, true);
    $mysqli->ssl_set(null, null, null, null, null);

    $mysqli->real_connect(
        $SERVERNAME,
        $USERNAME,
        $PASSWORD,
        $DATABASE,
        3306,
        null,
        MYSQLI_CLIENT_SSL,
    );

    $mysqli->set_charset("utf8mb4");

    echo "Successfully connected to live!<br>";

    $sql = "SELECT COUNT(*) AS total FROM clubs WHERE top100 = 1";

    $result = $mysqli->query($sql);
    $row = $result->fetch_assoc();

    echo "Top 100 courses: " . $row["total"];
} catch (mysqli_sql_exception $e) {
    echo "Connection failed: " . htmlspecialchars($e->getMessage());
}
