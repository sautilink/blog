# Studio publishing and recruitment
- Featured checkbox uses existing article JSON. The latest published featured story is the homepage hero; other routes remain chronological.
- Scheduled articles use a future published_at timestamp and remain invisible to public listings, direct article routes and public media until due. No cron required: visibility is evaluated on request. Studio shows scheduled status. Browser local time is converted to UTC. Existing caches can delay visibility by several minutes.
- Draft deletion is permanent; media remains intact. Duplicate prepares a new draft, with unique slug validation. 
- To activate Job Board, execute migrations/0002_jobs.sql in the existing D1 console (or apply with Wrangler). No new database or secret is required. Until migration is applied, public board remains empty and the Studio reports that jobs are unavailable.
- Job listings use an official HTTPS application URL, not a candidate data collection system. Closing dates are inclusive UTC dates. Job cards are listed on /board and /careers. Staff authentication remains shared admin token; no RBAC or analytics.
