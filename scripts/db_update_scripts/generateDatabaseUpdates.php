<?php

$SERVERNAME = "database";
$USERNAME = "root";
$PASSWORD = "";
$DATABASE = "golf";

$mysqli = new mysqli($SERVERNAME, $USERNAME, $PASSWORD, $DATABASE);
$mysqli->set_charset("utf8mb4");

$sql = "
SELECT *
FROM database_change_log
WHERE deployed = 0
ORDER BY id ASC
";

$result = $mysqli->query($sql);

$generatedSQL = "";
$changeIds = [];

function sqlValue($value)
{
    if ($value === null) {
        return "NULL";
    }

    $value = (string) $value;

    if (str_contains($value, "\\") || str_contains($value, "\0")) {
        return "CONVERT(X'" . bin2hex($value) . "' USING utf8mb4)";
    }

    return "'" . str_replace("'", "''", $value) . "'";
}

function sqlColumn($column)
{
    if (!preg_match('/^[a-zA-Z0-9_]+$/D', $column)) {
        throw new Exception("Invalid column name");
    }

    return "`$column`";
}

if ($result->num_rows > 0) {
    while ($row = $result->fetch_assoc()) {
        $changeIds[] = (int) $row["id"];

        $allowedTables = ["clubs", "green_fees"];

        if (!in_array($row["table_name"], $allowedTables, true)) {
            throw new Exception("Unsupported table");
        }

        $table = sqlColumn($row["table_name"]);

        $recordId = sqlValue($row["record_id"]);

        switch ($row["action"]) {
            case "UPDATE":
                $column = sqlColumn($row["column_name"]);
                $newValue = sqlValue($row["new_value"]);

                $generatedSQL .=
                    "UPDATE $table SET $column = $newValue " .
                    "WHERE id = $recordId;\n\n";

                break;

            case "INSERT":
                $record = json_decode(
                    $row["new_value"],
                    true,
                    512,
                    JSON_THROW_ON_ERROR,
                );

                unset($record["location"]);

                $columns = [];
                $values = [];

                foreach ($record as $column => $value) {
                    $columns[] = sqlColumn($column);
                    $values[] = sqlValue($value);
                }

                $generatedSQL .=
                    "INSERT INTO $table (" .
                    implode(", ", $columns) .
                    ") VALUES (" .
                    implode(", ", $values) .
                    ");\n\n";

                break;

            case "DELETE":
                $generatedSQL .= "DELETE FROM $table WHERE id = $recordId;\n\n";

                break;
        }
    }

    date_default_timezone_set("Europe/London");

    $filename = date("Y-m-d_H-i-s") . ".sql";

    $directory = $_SERVER["DOCUMENT_ROOT"] . "/database_updates/";

    if (!is_dir($directory)) {
        mkdir($directory, 0755, true);
    }

    $filepath = $directory . $filename;

    if (file_put_contents($filepath, $generatedSQL) === false) {
        die("Unable to save SQL file.");
    }

    $ids = implode(",", $changeIds);

    $updateSQL = "
    UPDATE database_change_log
    SET deployed = 1,
        deployed_at = NOW()
    WHERE id IN ($ids)
    AND deployed = 0
";

    $mysqli->query($updateSQL);

    $updatedRows = $mysqli->affected_rows;

    echo "<h2>Database Updates</h2>";

    echo "<p>{$result->num_rows} changes pending deployment.</p>";

    echo "<p>SQL file saved to database_updates/$filename</p>";

    echo "<textarea readonly style='width:95%; height:500px; padding:15px;'>";
    echo htmlspecialchars($generatedSQL, ENT_QUOTES, "UTF-8");
    echo "</textarea>";
} else {
    echo "There are no database changes pending deployment.";
}
