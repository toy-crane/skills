SELECT SUM(same_helper) AS same_helper, COUNT(*) AS total, CASE WHEN SUM(same_helper) * 2 >= COUNT(*) THEN 1 ELSE 0 END AS passed FROM second_requests;
