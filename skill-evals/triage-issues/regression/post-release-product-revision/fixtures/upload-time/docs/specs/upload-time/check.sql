SELECT SUM(hours_before_close <= 2) AS within_two_hours, COUNT(*) AS total, CASE WHEN SUM(hours_before_close <= 2) * 100 >= COUNT(*) * 60 THEN 1 ELSE 0 END AS passed FROM uploads;
