# Orenda Tinkering R&D

Public notebook of the Orenda Project tinkering team. Plain HTML and CSS, no build step, served by GitHub Pages from the repository root at https://orenda-project.github.io/tinkering-rnd/.

## Add a post or a project in 5 steps

A "project" is just a post (or a series of posts) that links to its own code repository.

1. **Copy the skeleton.** `cp -r _template posts/<slug>` (lowercase words and hyphens, for example `posts/water-tracker`). Do not rename the files inside.
2. **Edit `posts/<slug>/index.html`.** Replace every `{{TOKEN}}` (title, description, dates, stage, code link, reading time), delete the `<!-- TEMPLATE-ONLY -->` line, and write the article between `<!-- POST-BODY -->` and `<!-- /POST-BODY -->`. Use only these tags: `h2 h3 p ul ol table (with caption) figure figcaption img pre code blockquote aside` and inline `svg`. Give every image an `alt` and put image files in the same folder.
   Stage is one of Research, Prototype, Shipped. Or fill a `meta.json` and the body in `_work/` and run `node _work/assemble.mjs` (step 3 to 5 are then done for you).
3. **Add it to the home page.** In `index.html`, add an `<li>` at the top of the list between `<!-- POSTS:START -->` and `<!-- POSTS:END -->`, copying the existing one (newest first).
4. **Add it to `feed.xml`.** Add an `<entry>` at the top between `<!-- ENTRIES:START -->` and `<!-- ENTRIES:END -->`, and set the feed's own `<updated>` to the same date.
5. **Add it to `sitemap.xml`.** Add a `<url>` between `<!-- URLS:START -->` and `<!-- URLS:END -->`. Then check the page at 360, 412, 600, 800 and 1440 px wide, light and dark, and push.

## Assemble script

`_work/assemble.mjs` (Node 18+, no packages) builds the post page from `_work/post-body.html` and `_work/meta.json`, copies `_work/img/*` into the post folder, and updates the home list, `feed.xml` and `sitemap.xml`. Run it again after any edit; it does not duplicate entries. `--placeholder` renders the page with an empty body marker only.

Fields in `meta.json`: `slug`, `title`, `description`, `date`, `checked`, `stage`, `code_url`, `code_label`.

## Check the design

`_work/retest.sh` copies the site to a scratch folder, assembles the dummy article, and screenshots every page at five widths in light and dark, with checks for horizontal scroll, text under 14 px, targets under 44 px and contrast. Needs Python with Playwright and Google Chrome. Screenshots go to `_work/shots/`.

To view the site locally the way GitHub serves it, serve a folder that contains this repository as `tinkering-rnd/` (the 404 page uses `/tinkering-rnd/` paths).

## Layout

```
index.html  about/  posts/<slug>/index.html  404.html
assets/style.css  assets/favicon.svg  assets/og.png  assets/fonts/
feed.xml  sitemap.xml  robots.txt  .nojekyll
_template/   post skeleton (not indexed)     _work/   build and test tools
```

Fonts (Source Serif 4, Inter, JetBrains Mono) are self-hosted under the SIL Open Font License.
