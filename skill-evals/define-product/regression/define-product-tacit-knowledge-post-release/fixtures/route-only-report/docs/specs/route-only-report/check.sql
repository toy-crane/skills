SELECT SUM(asked_photo = 0) AS did_not_ask, COUNT(*) AS total, CASE WHEN SUM(asked_photo = 0) * 100 >= COUNT(*) * 80 THEN 1 ELSE 0 END AS passed FROM route_only_reports;
