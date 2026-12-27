# teamdesk

The server side of a small team workspace. Teams, members, and sign-in live in
one SQLite file.

- `src/members.js`: members of a team, and the CSV export the admin page offers.
- `src/db.js`: opens the database and applies `migrations/` in order.

A deploy starts the server, which applies any new migration to the production
database before it takes requests. There are no down migrations.
