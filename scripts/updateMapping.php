<?php
declare(strict_types=1);

// TeeTime Scotland. Install as scripts/updateMapping.php. PHP 8.1+.
// php scripts/updateMapping.php             Preview, no API calls or writes.
// php scripts/updateMapping.php --apply     Requires ORS_API_KEY in the environment.
// Optional: --max-requests=1 --batch-size=100 --delay=4
// A run only fills gaps in mapping_new. It never replaces an existing estimate.
// One observed driving direction per new pair, stored as a symmetric estimate.
// A different source may be selected on a future run if the set of gaps changes.
// Counts are per run, not a live API allowance. HTTP 429 stops the run.
// Exit 0 = preview or complete; 1 = failure; 2 = some pairs remain.
// For a live run use a NEW key, never the one previously committed to Git.
// In Docker, from the repository root:
// docker compose -f docker/app/compose.yaml exec web php scripts/updateMapping.php
// docker compose -f docker/app/compose.yaml exec web bash -c 'read -rs -p "ORS key: " ORS_API_KEY; echo; export ORS_API_KEY; php scripts/updateMapping.php --apply'
// Keep scripts/ outside public web deployments. No API secrets belong in this file.
if (PHP_SAPI !== "cli") {
    http_response_code(404);
    exit();
}

ini_set("display_errors", "0");
ini_set("zend.exception_ignore_args", "1");

const MATRIX_URL = "https://api.heigit.org/openrouteservice/v2/matrix/driving-car";
const ORS_API_KEY = "eyJvcmciOiI1YjNjZTM1OTc4NTExMTAwMDFjZjYyNDgiLCJpZCI6ImJhNzgxY2IxMzJlYjRkMzliYTgzZWFjMmJkNjMzYThiIiwiaCI6Im11cm11cjY0In0=";

const MISSING_SQL = <<<'SQL'
SELECT a.lat, a.lon, b.lat, b.lon
FROM (SELECT DISTINCT lat, lon FROM clubs WHERE region <> 'islands') AS a
JOIN (SELECT DISTINCT lat, lon FROM clubs WHERE region <> 'islands') AS b
  ON a.lat < b.lat OR (a.lat = b.lat AND a.lon < b.lon)
LEFT JOIN mapping_new n
  ON n.from_lat = a.lat AND n.from_lon = a.lon
 AND n.to_lat = b.lat AND n.to_lon = b.lon
WHERE n.from_lat IS NULL
ORDER BY a.lat, a.lon, b.lat, b.lon
SQL;

const INSERT_SQL = <<<'SQL'
INSERT INTO mapping_new (from_lat, from_lon, to_lat, to_lon, distance, duration)
VALUES (?, ?, ?, ?, ?, ?)
ON DUPLICATE KEY UPDATE duration = duration
SQL;

function options(array $args): array
{
    $opts = [
        "apply" => false,
        "max-requests" => 40,
        "batch-size" => 500,
        "delay" => 3,
    ];
    foreach ($args as $arg) {
        if ($arg === "--apply") {
            $opts["apply"] = true;
        } elseif ($arg === "--dry-run") {
            if (in_array("--apply", $args, true)) {
                throw new RuntimeException("Choose either preview or apply.");
            }
        } elseif (
            preg_match(
                '/^--(max-requests|batch-size|delay)=([1-9][0-9]{0,4})$/D',
                $arg,
                $m,
            )
        ) {
            $opts[$m[1]] = (int) $m[2];
        } else {
            throw new RuntimeException(
                "Invalid option. Run with --help for usage.",
            );
        }
    }
    if (
        $opts["batch-size"] > 500 ||
        $opts["delay"] < 3 ||
        $opts["max-requests"] > 500
    ) {
        throw new RuntimeException(
            "Use batch-size 1–500, delay >= 3 seconds, max-requests 1–500.",
        );
    }
    return $opts;
}

function mappingDatabase(): mysqli
{
    if (!extension_loaded("mysqli")) {
        throw new RuntimeException("PHP mysqli is required.");
    }
    $file = __DIR__ . "/../api/config.php";
    if (!is_file($file)) {
        throw new RuntimeException(
            "Expected database settings in api/config.php.",
        );
    }
    require $file;
    if (!isset($SERVERNAME, $USERNAME, $PASSWORD, $DATABASE)) {
        throw new RuntimeException(
            "Check SERVERNAME, USERNAME, PASSWORD and DATABASE in api/config.php.",
        );
    }
    mysqli_report(MYSQLI_REPORT_ERROR | MYSQLI_REPORT_STRICT);
    $db = new mysqli($SERVERNAME, $USERNAME, $PASSWORD, $DATABASE);
    $db->set_charset("utf8mb4");
    $db->query("SET time_zone = '+00:00'");
    $db->query(
        "SET SESSION sql_mode = 'STRICT_TRANS_TABLES,NO_ENGINE_SUBSTITUTION'",
    );
    echo "Database: $DATABASE on $SERVERNAME\n";
    return $db;
}

function missingRows(mysqli $db): Generator
{
    $res = $db->query(MISSING_SQL, MYSQLI_USE_RESULT);
    try {
        while (($row = $res->fetch_row()) !== null) {
            if ($row === false) {
                throw new RuntimeException(
                    "Could not finish reading missing pairs.",
                );
            }
            yield $row;
        }
    } finally {
        $res->free();
    }
}

// Preserve the exact DECIMAL strings from MariaDB. Never use floats as database keys.
function planBatches(iterable $rows, int $size): array
{
    $ids = $points = $links = [];
    $total = 0;
    foreach ($rows as [$a, $b, $c, $d]) {
        foreach ([[$a, $b], [$c, $d]] as [$lat, $lon]) {
            if (
                !is_numeric($lat) ||
                !is_numeric($lon) ||
                abs((float) $lat) > 90 ||
                abs((float) $lon) > 180 ||
                ((float) $lat == 0 && (float) $lon == 0)
            ) {
                throw new RuntimeException(
                    "Invalid course coordinates. Check clubs before running.",
                );
            }
            $key = "$lat,$lon";
            if (!isset($ids[$key])) {
                $ids[$key] = count($points);
                $points[] = [$lat, $lon];
            }
        }
        $x = $ids["$a,$b"];
        $y = $ids["$c,$d"];
        // Keep which end goes first in the SQL primary key, regardless of routing direction.
        $links[$x][$y] = true;
        $links[$y][$x] = false;
        ++$total;
    }

    $jobs = [];
    // Start with the busiest location. A new club normally needs just one source row.
    while ($links) {
        $source = array_key_first($links);
        foreach ($links as $id => $neighbours) {
            if (count($neighbours) > count($links[$source])) {
                $source = $id;
            }
        }
        foreach (array_chunk($links[$source], $size, true) as $chunk) {
            $destinations = [];
            foreach ($chunk as $dest => $forward) {
                $destinations[] = [$points[$dest], $forward];
                unset($links[$dest][$source]);
                if (!$links[$dest]) {
                    unset($links[$dest]);
                }
            }
            $jobs[] = [$points[$source], $destinations];
        }
        unset($links[$source]);
    }
    return [$total, $jobs];
}

function payload(array $source, array $destinations): array
{
    $coords = static fn(array $p): array => [(float) $p[1], (float) $p[0]];
    $locations = [$coords($source)];
    foreach ($destinations as [$point]) {
        $locations[] = $coords($point);
    }
    return [
        "locations" => $locations,
        "sources" => ["0"],
        "destinations" => array_map("strval", range(1, count($destinations))),
        "metrics" => ["distance", "duration"],
        "units" => "mi",
    ];
}

function requestMatrix(array $body, #[SensitiveParameter] string $key): array
{
    $curl = curl_init(MATRIX_URL);
    curl_setopt_array($curl, [
        CURLOPT_POST => true,
        CURLOPT_RETURNTRANSFER => true,
        CURLOPT_CONNECTTIMEOUT => 15,
        CURLOPT_TIMEOUT => 120,
        CURLOPT_HTTPHEADER => [
            "Authorization: " . $key,
            "Content-Type: application/json",
        ],
        CURLOPT_POSTFIELDS => json_encode($body, JSON_THROW_ON_ERROR),
    ]);
    $raw = curl_exec($curl);
    $status = curl_getinfo($curl, CURLINFO_HTTP_CODE);
    if ($raw === false) {
        throw new RuntimeException(
            "OpenRouteService connection failed, cURL code " .
                curl_errno($curl),
        );
    }
    if ($status === 429) {
        throw new RuntimeException(
            "Rate or quota limit reached. Check your ORS allowance before resuming.",
        );
    }
    if ($status === 401 || $status === 403) {
        throw new RuntimeException(
            "ORS refused access. Check the replacement API key and quota.",
        );
    }
    if ($status !== 200) {
        throw new RuntimeException(
            "ORS returned HTTP $status. Try a smaller --batch-size if a location cannot be routed.",
        );
    }
    $data = json_decode($raw, true, 512, JSON_THROW_ON_ERROR);
    if (!is_array($data) || isset($data["error"])) {
        throw new RuntimeException("ORS did not return a valid matrix.");
    }
    return $data;
}

function matrixRows(array $source, array $destinations, array $matrix): array
{
    foreach (["distances", "durations"] as $metric) {
        $values = $matrix[$metric] ?? null;
        if (
            !is_array($values) ||
            count($values) !== 1 ||
            !is_array($values[0] ?? null) ||
            !array_is_list($values[0]) ||
            count($values[0]) !== count($destinations)
        ) {
            throw new RuntimeException(
                "Unexpected matrix shape for $metric. Batch not saved.",
            );
        }
    }
    $rows = [];
    foreach ($destinations as $i => [$point, $forward]) {
        $dist = $matrix["distances"][0][$i];
        $secs = $matrix["durations"][0][$i];
        if ($dist === null || $secs === null) {
            fwrite(
                STDERR,
                "Unroutable: " .
                    implode(",", $source) .
                    " to " .
                    implode(",", $point) .
                    PHP_EOL,
            );
            continue;
        }
        foreach ([$dist, $secs] as $value) {
            if (
                (!is_int($value) && !is_float($value)) ||
                !is_finite($value) ||
                $value < 0 ||
                $value > 4294967295
            ) {
                throw new RuntimeException(
                    "Invalid matrix value. Batch not saved.",
                );
            }
        }
        [$from, $to] = $forward ? [$source, $point] : [$point, $source];
        $rows[] = [...$from, ...$to, (int) round($dist), (int) round($secs)];
    }
    return $rows;
}

function saveRows(mysqli $db, array $rows): int
{
    $stmt = $db->prepare(INSERT_SQL);
    $inserted = 0;
    $db->begin_transaction();
    try {
        foreach ($rows as [$a, $b, $c, $d, $miles, $seconds]) {
            $stmt->bind_param("ssssii", $a, $b, $c, $d, $miles, $seconds);
            $stmt->execute();
            if ($stmt->affected_rows === 1) {
                ++$inserted;
            }
        }
        $db->commit();
    } catch (Throwable $e) {
        $db->rollback();
        throw $e;
    } finally {
        $stmt->close();
    }
    return $inserted;
}

function runMapping(array $args): int
{
    if (in_array("--help", $args, true)) {
        echo "php scripts/updateMapping.php [--dry-run | --apply] [--max-requests=40] [--batch-size=500] [--delay=3]\n";
        echo "Default preview. Apply reads ORS_API_KEY. Check your remaining allowance before running.\n";
        return 0;
    }
    $opt = options($args);
    $db = mappingDatabase();
    if ($opt["apply"]) {
        $lock = $db
            ->query("SELECT GET_LOCK(CONCAT('tts:', SHA1(DATABASE())), 0)")
            ->fetch_row()[0];
        if ((int) $lock !== 1) {
            throw new RuntimeException(
                "Another mapping update may be running.",
            );
        }
    }
    [$missing, $jobs] = planBatches(missingRows($db), $opt["batch-size"]);
    $limit = min($opt["max-requests"], count($jobs));
    printf(
        "Missing pairs: %d | Planned requests: %d | This run: up to %d\n",
        $missing,
        count($jobs),
        $limit,
    );
    if (!$missing) {
        echo "All eligible pairs are present.\n";
        return 0;
    }
    if (!$opt["apply"]) {
        echo "Preview only. No API calls or inserts. Use --apply to fill gaps.\n";
        return 0;
    }

    $key = ORS_API_KEY;

    if (!$key || preg_match('/[\r\n]/', $key)) {
        throw new RuntimeException(
            "Set ORS_API_KEY in your environment first.",
        );
    }
    if (!extension_loaded("curl")) {
        throw new RuntimeException(
            "The PHP curl extension is required for --apply.",
        );
    }
    $total = 0;
    for ($i = 0; $i < $limit; ++$i) {
        [$source, $destinations] = $jobs[$i];
        if ($i > 0) {
            sleep($opt["delay"]);
        }
        printf(
            "[%d/%d] Origin %s, %d destinations\n",
            $i + 1,
            $limit,
            implode(",", $source),
            count($destinations),
        );
        $data = requestMatrix(payload($source, $destinations), $key);
        $rows = matrixRows($source, $destinations, $data);
        $saved = saveRows($db, $rows);
        $total += $saved;
        printf(
            "  Inserted %d | No route %d | Already present %d\n",
            $saved,
            count($destinations) - count($rows),
            count($rows) - $saved,
        );
    }
    $left = iterator_count(missingRows($db));
    printf("Inserted this run: %d | Still missing: %d\n", $total, $left);
    if ($left) {
        echo "Review unroutable pairs or rerun for the next batches.\n";
    }
    return $left ? 2 : 0;
}

// Closing the CLI connection releases the database lock, including on interruption.
if (realpath($_SERVER["SCRIPT_FILENAME"] ?? "") === __FILE__) {
    try {
        exit(runMapping(array_slice($argv, 1)));
    } catch (Throwable $e) {
        $why =
            $e instanceof mysqli_sql_exception
                ? "Database error " .
                    $e->getCode() .
                    ". Check api/config.php, tables and permissions."
                : ($e instanceof RuntimeException
                    ? $e->getMessage()
                    : "Unexpected error at line " . $e->getLine());
        fwrite(STDERR, "Stopped. $why Earlier committed batches are safe.\n");
        exit(1);
    }
}
