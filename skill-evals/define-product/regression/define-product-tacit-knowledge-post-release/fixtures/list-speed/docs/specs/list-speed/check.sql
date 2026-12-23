SELECT p95_ms, CASE WHEN p95_ms <= 1500 THEN 1 ELSE 0 END AS passed FROM list_speed;
