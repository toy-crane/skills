SELECT SUM(saw_error) AS saw_error, COUNT(*) AS total, CASE WHEN SUM(saw_error) * 100 <= COUNT(*) * 5 THEN 1 ELSE 0 END AS passed FROM signups;
