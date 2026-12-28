<?php

$url = "https://www.masterscoreboard.co.uk/ClubOpens.php?CWID=6159";

$ch = curl_init();

curl_setopt_array($ch, [
    CURLOPT_URL => $url,
    CURLOPT_RETURNTRANSFER => true,
    CURLOPT_FOLLOWLOCATION => true,
    CURLOPT_TIMEOUT => 30,
    CURLOPT_USERAGENT => "TeeTimeScotland/1.0",
]);

$response = curl_exec($ch);
$httpCode = curl_getinfo($ch, CURLINFO_HTTP_CODE);
$error = curl_error($ch);

curl_close($ch);

echo "<pre>";
echo "HTTP Status: " . $httpCode . PHP_EOL;
echo "Error: " . $error . PHP_EOL;
echo "Response Size: " . strlen((string) $response) . " bytes";
echo "</pre>";

echo htmlspecialchars((string) $response, ENT_QUOTES, "UTF-8");
