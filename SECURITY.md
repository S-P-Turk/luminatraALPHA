# Security

Luminatra handles student coursework and AI chat transcripts, so security reports are taken seriously.

## Reporting a problem

- Use GitHub's **Report a vulnerability** button under this repository's Security tab (private), or
- email **s.patrick.turk@gmail.com** with "Luminatra security" in the subject.

Please include what you found, the steps to reproduce it, and what you think an attacker could do. **Do not include real student data** in a report; describe it instead. You'll get a reply within 3 business days. Please don't publish details until a fix is out.

## What's in scope

The live site (https://luminatra-alpha.vercel.app), the API routes under `/api`, the teacher, student and admin sign-in, and this repository.

## Out of scope

Findings that need a stolen device or an already-signed-in browser, missing rate limiting that Vercel's firewall already covers, and social engineering.

## How the app protects data (summary)

- Sessions are signed, expire server-side after 14 days (admin: 7), and passwords are stored as scrypt hashes.
- A student's account name and email are replaced before any text goes to the AI provider. Other details inside the text are not removed.
- Teacher accounts are created by invitation during the pilot.
- Secrets live only in Vercel environment variables and are never committed.
