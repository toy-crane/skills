SELECT SUM(choice = 'distance') AS distance, SUM(choice = 'discount') AS discount, COUNT(*) AS total, CASE WHEN SUM(choice = 'distance') * 2 >= COUNT(*) THEN 1 ELSE 0 END AS passed FROM sort_choices;
