# Source material

Raw material the site is built from. Files here are **not served** on the site.

- `Profile.pdf`: the LinkedIn export (LinkedIn → More → Save to PDF). `src/content.ts` is filled from it, and the
  AI chat uses it as its knowledge base. When the profile changes, export it again and ask Claude to update `src/content.ts`.
- `profile-picture.jpeg`: the original photo. A copy is served as `public/photo.jpg`.
- `bearded_man_-_low_poly_animated/`: an animated low-poly character (glTF, from Sketchfab) for the player avatar. It is
  CC-BY-4.0: wherever it is used on the site, credit it as `license.txt` asks ("Bearded man - Low poly animated" by
  Agor_2012). The textures are large (the base colour PNG is ~20 MB), so shrink them before serving a copy.

The CV page (`/cv`) has a "Print / Save as PDF" button instead of a downloadable PDF, so the email stays hidden from spam bots.
