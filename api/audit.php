<?php

function getDeviceType(): string
{
    $userAgent = $_SERVER["HTTP_USER_AGENT"] ?? "";

    if (empty($userAgent)) {
        return "unknown";
    }

    if (preg_match("/bot|crawler|spider|slurp/i", $userAgent)) {
        return "bot";
    }

    if (preg_match("/ipad|tablet|playbook|silk/i", $userAgent)) {
        return "tablet";
    }

    if (
        preg_match("/android/i", $userAgent) &&
        !preg_match("/mobile/i", $userAgent)
    ) {
        return "tablet";
    }

    if (preg_match("/mobile|iphone|ipod|android/i", $userAgent)) {
        return "mobile";
    }

    return "desktop";
}

function auditEvent(
    mysqli $conn,
    string $eventType,
    ?string $entityId = null,
    ?array $metadata = null,
): void {
    try {
        $sql = "INSERT INTO analytics_events
                (event_type, entity_id, device_type, metadata)
                VALUES (?, ?, ?, ?)";

        $stmt = $conn->prepare($sql);

        $deviceType = getDeviceType();
        $metadataJson =
            $metadata !== null
                ? json_encode($metadata, JSON_THROW_ON_ERROR)
                : null;

        $stmt->bind_param(
            "ssss",
            $eventType,
            $entityId,
            $deviceType,
            $metadataJson,
        );

        $stmt->execute();
        $stmt->close();
    } catch (Throwable $e) {
        error_log("Analytics event failed: " . $eventType);
    }
}
