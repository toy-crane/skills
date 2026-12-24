SELECT SUM(failed) AS failed, COUNT(*) AS total, CASE WHEN SUM(failed) * 100 <= COUNT(*) THEN 1 ELSE 0 END AS passed FROM photo_uploads;
