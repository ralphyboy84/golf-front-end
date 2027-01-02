<?php

require_once "config.php";

header("Content-Type: application/xml; charset=UTF-8");

$baseUrl = "https://teetimescotland.co.uk";

$xml = new XMLWriter();
$xml->openMemory();
$xml->setIndent(true);
$xml->startDocument("1.0", "UTF-8");

$xml->startElement("urlset");
$xml->writeAttribute("xmlns", "http://www.sitemaps.org/schemas/sitemap/0.9");

// Static public pages
$pages = ["/", "/courseDirectory", "/openSearcher", "/leaderBoard", "/aboutMe"];

foreach ($pages as $page) {
    $xml->startElement("url");
    $xml->writeElement("loc", $baseUrl . $page);
    $xml->endElement();
}

// Individual course profiles
$conn = new mysqli($SERVERNAME, $USERNAME, $PASSWORD, $DATABASE);
$sql = "SELECT id FROM clubs ORDER BY id";
$result = $conn->query($sql);

while ($row = $result->fetch_assoc()) {
    $xml->startElement("url");
    $xml->writeElement(
        "loc",
        $baseUrl . "/viewCourse/" . rawurlencode($row["id"]),
    );
    $xml->endElement();
}

$xml->endElement();
$xml->endDocument();

echo $xml->outputMemory();
