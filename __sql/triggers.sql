CREATE TRIGGER `clubs_location_insert` BEFORE INSERT ON `clubs`
 FOR EACH ROW SET NEW.location = IF(
    NEW.lat <> 0 AND NEW.lon <> 0,
    ST_GeomFromText(
        CONCAT('POINT(', NEW.lon, ' ', NEW.lat, ')'),
        4326
    ),
    NULL
);

CREATE TRIGGER `clubs_location_update` BEFORE UPDATE ON `clubs`
 FOR EACH ROW SET NEW.location = IF(
    NEW.lat <> 0 AND NEW.lon <> 0,
    ST_GeomFromText(
        CONCAT('POINT(', NEW.lon, ' ', NEW.lat, ')'),
        4326
    ),
    NULL
);

CREATE TRIGGER `tts_log_clubs_delete` AFTER DELETE ON `clubs`
 FOR EACH ROW INSERT INTO `database_change_log`
    (table_name, record_id, action, old_value)
VALUES (
    'clubs', OLD.`id`, 'DELETE',
    JSON_OBJECT(
        'id', OLD.`id`,
        'name', OLD.`name`,
        'bookingLink', OLD.`bookingLink`,
        'openBookingLink', OLD.`openBookingLink`,
        'onlineBooking', OLD.`onlineBooking`,
        'openBooking', OLD.`openBooking`,
        'bookingSystem', OLD.`bookingSystem`,
        'openBookingSystem', OLD.`openBookingSystem`,
        'availabilityDays', OLD.`availabilityDays`,
        'region', OLD.`region`,
        'working', OLD.`working`,
        'lat', OLD.`lat`,
        'lon', OLD.`lon`,
        'courseId', OLD.`courseId`,
        'clubId', OLD.`clubId`,
        'reason', OLD.`reason`,
        'baseUrl', OLD.`baseUrl`,
        'clubv1hub', OLD.`clubv1hub`,
        'clubv1opencourseid', OLD.`clubv1opencourseid`,
        'brsDomain', OLD.`brsDomain`,
        'brsCourseId', OLD.`brsCourseId`,
        'top100', OLD.`top100`,
        'category', OLD.`category`,
        'coursetype', OLD.`coursetype`,
        'image', OLD.`image`,
        'description', OLD.`description`,
        'youtube', OLD.`youtube`,
        'facebook', OLD.`facebook`,
        'website', OLD.`website`,
        'instagram', OLD.`instagram`,
        'ralph_recommends', OLD.`ralph_recommends`,
        'confirmed_no_opens', OLD.`confirmed_no_opens`,
        '9holes', OLD.`9holes`,
        'instagram_reel', OLD.`instagram_reel`,
        'sg_course_id', OLD.`sg_course_id`
    )
);

CREATE TRIGGER `tts_log_clubs_insert` AFTER INSERT ON `clubs`
 FOR EACH ROW INSERT INTO `database_change_log`
    (table_name, record_id, action, new_value)
VALUES (
    'clubs', NEW.`id`, 'INSERT',
    JSON_OBJECT(
        'id', NEW.`id`,
        'name', NEW.`name`,
        'bookingLink', NEW.`bookingLink`,
        'openBookingLink', NEW.`openBookingLink`,
        'onlineBooking', NEW.`onlineBooking`,
        'openBooking', NEW.`openBooking`,
        'bookingSystem', NEW.`bookingSystem`,
        'openBookingSystem', NEW.`openBookingSystem`,
        'availabilityDays', NEW.`availabilityDays`,
        'region', NEW.`region`,
        'working', NEW.`working`,
        'lat', NEW.`lat`,
        'lon', NEW.`lon`,
        'courseId', NEW.`courseId`,
        'clubId', NEW.`clubId`,
        'reason', NEW.`reason`,
        'baseUrl', NEW.`baseUrl`,
        'clubv1hub', NEW.`clubv1hub`,
        'clubv1opencourseid', NEW.`clubv1opencourseid`,
        'brsDomain', NEW.`brsDomain`,
        'brsCourseId', NEW.`brsCourseId`,
        'top100', NEW.`top100`,
        'category', NEW.`category`,
        'coursetype', NEW.`coursetype`,
        'image', NEW.`image`,
        'description', NEW.`description`,
        'youtube', NEW.`youtube`,
        'facebook', NEW.`facebook`,
        'website', NEW.`website`,
        'instagram', NEW.`instagram`,
        'ralph_recommends', NEW.`ralph_recommends`,
        'confirmed_no_opens', NEW.`confirmed_no_opens`,
        '9holes', NEW.`9holes`,
        'instagram_reel', NEW.`instagram_reel`,
        'sg_course_id', NEW.`sg_course_id`
    )
);

CREATE TRIGGER `tts_log_clubs_update` AFTER UPDATE ON `clubs`
 FOR EACH ROW INSERT INTO `database_change_log`
    (table_name, record_id, action, column_name, old_value, new_value)
SELECT 'clubs', OLD.`id`, 'UPDATE', 'id',
       OLD.`id`, NEW.`id`
WHERE NOT (BINARY OLD.`id` <=> BINARY NEW.`id`)
UNION ALL
SELECT 'clubs', OLD.`id`, 'UPDATE', 'name',
       OLD.`name`, NEW.`name`
WHERE NOT (BINARY OLD.`name` <=> BINARY NEW.`name`)
UNION ALL
SELECT 'clubs', OLD.`id`, 'UPDATE', 'bookingLink',
       OLD.`bookingLink`, NEW.`bookingLink`
WHERE NOT (BINARY OLD.`bookingLink` <=> BINARY NEW.`bookingLink`)
UNION ALL
SELECT 'clubs', OLD.`id`, 'UPDATE', 'openBookingLink',
       OLD.`openBookingLink`, NEW.`openBookingLink`
WHERE NOT (BINARY OLD.`openBookingLink` <=> BINARY NEW.`openBookingLink`)
UNION ALL
SELECT 'clubs', OLD.`id`, 'UPDATE', 'onlineBooking',
       OLD.`onlineBooking`, NEW.`onlineBooking`
WHERE NOT (BINARY OLD.`onlineBooking` <=> BINARY NEW.`onlineBooking`)
UNION ALL
SELECT 'clubs', OLD.`id`, 'UPDATE', 'openBooking',
       OLD.`openBooking`, NEW.`openBooking`
WHERE NOT (BINARY OLD.`openBooking` <=> BINARY NEW.`openBooking`)
UNION ALL
SELECT 'clubs', OLD.`id`, 'UPDATE', 'bookingSystem',
       OLD.`bookingSystem`, NEW.`bookingSystem`
WHERE NOT (BINARY OLD.`bookingSystem` <=> BINARY NEW.`bookingSystem`)
UNION ALL
SELECT 'clubs', OLD.`id`, 'UPDATE', 'openBookingSystem',
       OLD.`openBookingSystem`, NEW.`openBookingSystem`
WHERE NOT (BINARY OLD.`openBookingSystem` <=> BINARY NEW.`openBookingSystem`)
UNION ALL
SELECT 'clubs', OLD.`id`, 'UPDATE', 'availabilityDays',
       OLD.`availabilityDays`, NEW.`availabilityDays`
WHERE NOT (BINARY OLD.`availabilityDays` <=> BINARY NEW.`availabilityDays`)
UNION ALL
SELECT 'clubs', OLD.`id`, 'UPDATE', 'region',
       OLD.`region`, NEW.`region`
WHERE NOT (BINARY OLD.`region` <=> BINARY NEW.`region`)
UNION ALL
SELECT 'clubs', OLD.`id`, 'UPDATE', 'working',
       OLD.`working`, NEW.`working`
WHERE NOT (BINARY OLD.`working` <=> BINARY NEW.`working`)
UNION ALL
SELECT 'clubs', OLD.`id`, 'UPDATE', 'lat',
       OLD.`lat`, NEW.`lat`
WHERE NOT (BINARY OLD.`lat` <=> BINARY NEW.`lat`)
UNION ALL
SELECT 'clubs', OLD.`id`, 'UPDATE', 'lon',
       OLD.`lon`, NEW.`lon`
WHERE NOT (BINARY OLD.`lon` <=> BINARY NEW.`lon`)
UNION ALL
SELECT 'clubs', OLD.`id`, 'UPDATE', 'courseId',
       OLD.`courseId`, NEW.`courseId`
WHERE NOT (BINARY OLD.`courseId` <=> BINARY NEW.`courseId`)
UNION ALL
SELECT 'clubs', OLD.`id`, 'UPDATE', 'clubId',
       OLD.`clubId`, NEW.`clubId`
WHERE NOT (BINARY OLD.`clubId` <=> BINARY NEW.`clubId`)
UNION ALL
SELECT 'clubs', OLD.`id`, 'UPDATE', 'reason',
       OLD.`reason`, NEW.`reason`
WHERE NOT (BINARY OLD.`reason` <=> BINARY NEW.`reason`)
UNION ALL
SELECT 'clubs', OLD.`id`, 'UPDATE', 'baseUrl',
       OLD.`baseUrl`, NEW.`baseUrl`
WHERE NOT (BINARY OLD.`baseUrl` <=> BINARY NEW.`baseUrl`)
UNION ALL
SELECT 'clubs', OLD.`id`, 'UPDATE', 'clubv1hub',
       OLD.`clubv1hub`, NEW.`clubv1hub`
WHERE NOT (BINARY OLD.`clubv1hub` <=> BINARY NEW.`clubv1hub`)
UNION ALL
SELECT 'clubs', OLD.`id`, 'UPDATE', 'clubv1opencourseid',
       OLD.`clubv1opencourseid`, NEW.`clubv1opencourseid`
WHERE NOT (BINARY OLD.`clubv1opencourseid` <=> BINARY NEW.`clubv1opencourseid`)
UNION ALL
SELECT 'clubs', OLD.`id`, 'UPDATE', 'brsDomain',
       OLD.`brsDomain`, NEW.`brsDomain`
WHERE NOT (BINARY OLD.`brsDomain` <=> BINARY NEW.`brsDomain`)
UNION ALL
SELECT 'clubs', OLD.`id`, 'UPDATE', 'brsCourseId',
       OLD.`brsCourseId`, NEW.`brsCourseId`
WHERE NOT (BINARY OLD.`brsCourseId` <=> BINARY NEW.`brsCourseId`)
UNION ALL
SELECT 'clubs', OLD.`id`, 'UPDATE', 'top100',
       OLD.`top100`, NEW.`top100`
WHERE NOT (BINARY OLD.`top100` <=> BINARY NEW.`top100`)
UNION ALL
SELECT 'clubs', OLD.`id`, 'UPDATE', 'category',
       OLD.`category`, NEW.`category`
WHERE NOT (BINARY OLD.`category` <=> BINARY NEW.`category`)
UNION ALL
SELECT 'clubs', OLD.`id`, 'UPDATE', 'coursetype',
       OLD.`coursetype`, NEW.`coursetype`
WHERE NOT (BINARY OLD.`coursetype` <=> BINARY NEW.`coursetype`)
UNION ALL
SELECT 'clubs', OLD.`id`, 'UPDATE', 'image',
       OLD.`image`, NEW.`image`
WHERE NOT (BINARY OLD.`image` <=> BINARY NEW.`image`)
UNION ALL
SELECT 'clubs', OLD.`id`, 'UPDATE', 'description',
       OLD.`description`, NEW.`description`
WHERE NOT (BINARY OLD.`description` <=> BINARY NEW.`description`)
UNION ALL
SELECT 'clubs', OLD.`id`, 'UPDATE', 'youtube',
       OLD.`youtube`, NEW.`youtube`
WHERE NOT (BINARY OLD.`youtube` <=> BINARY NEW.`youtube`)
UNION ALL
SELECT 'clubs', OLD.`id`, 'UPDATE', 'facebook',
       OLD.`facebook`, NEW.`facebook`
WHERE NOT (BINARY OLD.`facebook` <=> BINARY NEW.`facebook`)
UNION ALL
SELECT 'clubs', OLD.`id`, 'UPDATE', 'website',
       OLD.`website`, NEW.`website`
WHERE NOT (BINARY OLD.`website` <=> BINARY NEW.`website`)
UNION ALL
SELECT 'clubs', OLD.`id`, 'UPDATE', 'instagram',
       OLD.`instagram`, NEW.`instagram`
WHERE NOT (BINARY OLD.`instagram` <=> BINARY NEW.`instagram`)
UNION ALL
SELECT 'clubs', OLD.`id`, 'UPDATE', 'ralph_recommends',
       OLD.`ralph_recommends`, NEW.`ralph_recommends`
WHERE NOT (BINARY OLD.`ralph_recommends` <=> BINARY NEW.`ralph_recommends`)
UNION ALL
SELECT 'clubs', OLD.`id`, 'UPDATE', 'confirmed_no_opens',
       OLD.`confirmed_no_opens`, NEW.`confirmed_no_opens`
WHERE NOT (BINARY OLD.`confirmed_no_opens` <=> BINARY NEW.`confirmed_no_opens`)
UNION ALL
SELECT 'clubs', OLD.`id`, 'UPDATE', '9holes',
       OLD.`9holes`, NEW.`9holes`
WHERE NOT (BINARY OLD.`9holes` <=> BINARY NEW.`9holes`)
UNION ALL
SELECT 'clubs', OLD.`id`, 'UPDATE', 'instagram_reel',
       OLD.`instagram_reel`, NEW.`instagram_reel`
WHERE NOT (BINARY OLD.`instagram_reel` <=> BINARY NEW.`instagram_reel`)
UNION ALL
SELECT 'clubs', OLD.`id`, 'UPDATE', 'sg_course_id',
       OLD.`sg_course_id`, NEW.`sg_course_id`
WHERE NOT (BINARY OLD.`sg_course_id` <=> BINARY NEW.`sg_course_id`);
