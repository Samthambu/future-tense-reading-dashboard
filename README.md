# Future Tense Reading Dashboard

Microlearning reader, book pages and blog for Future Tense Publishing. Simple. Sincere. Sacred.

## What's here
- `/`: the reading app (Library, Ideas, Stash, Journal, Progress)
- `/books/` and `/books/<book>/`: SEO book pages with **Book now** (WhatsApp)
- `/blog/` and `/blog/<post>/`: SEO blog
- `/admin/`: admin dashboard (see **ADMIN-SETUP.md**)

## Edit content
Use the admin dashboard, or edit the JSON files in `content/` (see ADMIN-SETUP.md).

## Run on your computer (optional)
    npm ci
    npm run dev        # http://localhost:3000
    npm run preview    # single-file preview in preview/dist/index.html (admin saves to the browser)

## Publish
Push to `main`. GitHub Actions builds the site and deploys it to GitHub Pages at
https://futuretensebangalore.com (see `public/CNAME`). The build also writes
`sitemap.xml` and `robots.txt` from the content.

## Privacy
Readers' progress, saved ideas and reflections are stored only in their own
browser. Nothing is sent to a server. Readers can download or delete their
data from the Progress page.
