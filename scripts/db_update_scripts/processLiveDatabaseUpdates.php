<?php

require_once "../../api/config_live.php";

$mysqli = new mysqli($SERVERNAME, $USERNAME, $PASSWORD, $DATABASE);
$mysqli->set_charset("utf8mb4");

$directory = $_SERVER["DOCUMENT_ROOT"] . "/database_updates/";
$processedDirectory = $directory . "processed/";

if (!is_dir($processedDirectory)) {
    if (!mkdir($processedDirectory, 0755, true)) {
        die("Unable to create processed directory.");
    }
}

$files = glob($directory . "*.sql");

sort($files);

if (empty($files)) {
    echo "There are no database updates available.";
    exit();
}

foreach ($files as $file) {
    $filename = basename($file);
    if (file_exists($processedDirectory . $filename)) {
        echo "File $filename has already been processed.<br>";
        continue;
    }

    echo "<h3>Processing $filename</h3>";

    $handle = fopen($file, "r");

    if (!$handle) {
        die("Unable to open $filename");
    }

    $sql = "";

    while (($line = fgets($handle)) !== false) {
        $sql .= $line;
    }

    fclose($handle);

    if (trim($sql) === "") {
        continue;
    }

    echo "<h4>SQL Statements</h4>";

    echo "<textarea readonly style='width:95%; height:250px; padding:15px;'>";
    echo htmlspecialchars($sql, ENT_QUOTES, "UTF-8");
    echo "</textarea>";

    echo "<br><br>";

    try {
        $mysqli->begin_transaction();

        $mysqli->multi_query($sql);

        do {
            if ($result = $mysqli->store_result()) {
                $result->free();
            }
        } while ($mysqli->more_results() && $mysqli->next_result());

        $mysqli->commit();

        if (rename($file, $processedDirectory . $filename)) {
            echo "<p style='color:green; font-weight:bold;'>
                File successfully moved to processed/$filename
            </p>";
        } else {
            die(
                "Database updated but unable to move $filename. Move it manually before running this script again."
            );
        }

        echo "<p style='color:green; font-weight:bold;'>
            Successfully applied $filename
        </p>";

        echo "<hr>";
    } catch (mysqli_sql_exception $e) {
        $mysqli->rollback();

        echo "Error processing $filename<br>";
        echo htmlspecialchars($e->getMessage());

        break;
    }
}
