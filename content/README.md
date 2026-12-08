# Source material

Raw material the site is built from. Files here are **not served** on the site.

- `Profile.pdf`: the LinkedIn export (LinkedIn → More → Save to PDF). `src/content.ts` is filled from it, and the
  AI chat uses it as its knowledge base. When the profile changes, export it again and ask Claude to update `src/content.ts`.
- `profile-picture.jpeg`: the original photo. A copy is served as `public/photo.jpg`.

The CV page (`/cv`) has a "Print / Save as PDF" button instead of a downloadable PDF, so the email stays hidden from spam bots.
