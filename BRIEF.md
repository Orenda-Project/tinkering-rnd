# Orenda Tinkering R&D: blog space, brief for builders and critics

Owner: Kamal (oyekamal) and the Orenda Project. Credit only these two. Not a company page, not a sales page.
Local dir: /home/oye/Documents/free_work/orenda-tinkering/ (git repo, will be published as Orenda-Project/tinkering-rnd on GitHub Pages at https://orenda-project.github.io/tinkering-rnd/).

## What this is
A public notebook where Orenda's tinkering R&D team shows small experiments, what they found and what failed. It must keep working for years: today it holds ONE post (Molde); later more projects get added by copying a folder. First post = a detailed explanation of the Molde research.

## The research question (the first post)
Can one very small model, trained for one task, replace the pile of one-purpose apps we install (a water tracker, a fee register, a cricket scorer)? Molde: an offline Android app where a 241 MB model (Gemma 3 270M, fine-tuned by us) writes a small app from a chat request, and changes it from chat, with all user data staying on the phone. No templates, ever: the model writes every app.

## The problem the post must explain (in plain words, for a smart non-expert)
1. Big models can write apps but need a server and send your data away. A phone model has to be tiny (about 100 to 300 MB).
2. A tiny model cannot write HTML/JavaScript reliably: about 1,000 tokens an app, syntax breaks, nothing stops it writing something unsafe.
3. So we gave it something much smaller to write: a language of our own, MoldeScript (about 100 tokens an app). We designed MoldeScript in this project. It is not an existing language (web search found none by that name). The model never executes anything; a checker validates each program and only our renderer draws it. A grammar-guided decoder lets the model emit only lines that parse.
4. The honest trade: a closed language can only express what its parts can express (trackers, logs, lists, planners, counters, simple calculators and charts). Not games, not network, not camera.

## Honest results to report (verify every number against the sources below; if a number is not in a source, drop it)
- Valid program on held-out requests; exact-build rate on 407 brand-new requests (37% exact, 71% if close counts for the round-3 model in the app); hand-label study on a fixed random 60 of 407 with an independent blind critic; small changes 14/40 (round 3) vs 25/40 (round 5c edit-instruction format); forced changes, chains; creates still fail the checker about 12%; bar was 60% exact and was NOT met (43-47%); n=60 is noisy; r5c vs r3 on exact is within noise, fewer wrong builds is the signal that holds.
- What we tried: whole-program rewrite vs patch operations on numbered lines (patch ops won at every epoch); plan-first creates; cleaned data v4 (18,122 rows); Roman Urdu paused; Qwen 0.8B as optional bigger model; Qwen 2B paused. A claim we had to retract after an independent critic re-labelled blind (builder labels were lenient). Say so plainly.
- Speed: ONLY laptop-CPU numbers exist; phone speed not measured. Do not claim a phone number.
- The shipped app still runs round 3; round 5c is built and tested in the app (0.7.0-dev) but not released. State this as of the date written.

## Voice and rules (unslop writing)
Plain English, short sentences, first person plural ("we"). No hype words (supercharge, seamless, unlock, magic, game-changing, revolutionary), no "AI-powered", no exclamation marks, no emoji, no unverifiable claims. Every number says what it compares to and where it comes from. Say what did not work as clearly as what did. Define each term once (token, fine-tune, checker, decoder). Do not use the user's private details, emails or tokens. English only.

## Source files for facts (read them; do not rely on memory)
App repo worktree: /tmp/molde-app (branch phase-5-app). On main: `git -C /tmp/molde-app show main:<path>`.
- /tmp/molde-app/README.md, docs/PLAN.md, lang/SPEC.md, lang/README.md, lang/SEMANTICS.md, lang/LESSON.md, TRAINING.md, train/REPORT-r1.md, train/REPORT-r2.md, train/data/out/DATASET_CARD.md, docs/HANDOFF.md
- /home/oye/Documents/free_work/molde-model/r4/REPORT.md, r5/REPORT.md, failhunt/REPORT.md (large; read in parts)
- /home/oye/Documents/free_work/molde-design/app-r6/REPORT.md, launch/hn-post.md, launch/share-copy.md
- Screenshots (on main branch): docs/images/app-create.png, app-change-undo.png, model-vs-handwritten-budget.png, app-ask.png; poster: /home/oye/Documents/free_work/molde-design/launch/molde-poster.jpg
- Public links: https://github.com/Orenda-Project/molde , https://huggingface.co/oyekamal/molde-tiny , https://huggingface.co/datasets/oyekamal/molde-data , https://orenda-project.github.io/molde/demo/ (demo shows hand-written apps, not model output; say so)

## Site design direction (unslop-ui)
- Product: a public lab notebook of small experiments, failures included.
- Character: plain-spoken, exact, a little workshop-warm. Not "clean/modern/premium".
- World: a workbench notebook. Light, quiet, readable for 15 minutes of reading.
- Palette: neutral ramp (graphite, NOT brown, no purple gradients), one accent teal (#1f6f6b light / #5fc4bd dark). Tokens on :root as --bg --surface --fg --muted --line --accent --good --warn --bad, redefined under @media (prefers-color-scheme: dark) guarded by :root:not([data-theme="light"]) and again under :root[data-theme="dark"]. body has explicit background.
- Type: Source Serif 4 for long prose (18px/1.65, measure about 66ch), Inter for UI/labels, JetBrains Mono for code and figures. Weights 400/500/600 only. Sentence case. tabular-nums in tables.
- Moments: the MoldeScript code block placed next to a REAL app screenshot, and the results table. Chrome stays quiet.
- Signature: a "status strip" under every post title: Stage (Research / Prototype / Shipped), Last checked date, Code link. Functional, used on every post.
- Layout checks at 360x640, 412x915, 600x960, 800x1280 and wide desktop; no horizontal scroll; touch targets at least 44px; visible focus; contrast at least 4.5:1; one h1 per page; skip link.
- No framework, no build step: plain HTML/CSS, one tiny optional JS for nothing essential (theme toggle optional). GitHub Pages serves the folder root. Include .nojekyll, 404.html, feed.xml (Atom), sitemap.xml, robots.txt, per-page <title>, meta description, Open Graph tags with an og image.

## Space structure (the part that lets future projects be added)
```
index.html            home: one-paragraph intro, post list (newest first), "How we work" short note
posts/<slug>/index.html   each post; images beside it
about/index.html      who we are (Orenda Project tinkering R&D, Kamal), how to follow, license note
assets/style.css  assets/site.js(optional)  assets/og.png  assets/favicon.svg
feed.xml  sitemap.xml  robots.txt  404.html  .nojekyll
README.md             how to add a post or project in 5 steps (copy _template/, edit, add to index + feed)
_template/            a post skeleton with the status strip
```
Honesty rule for the home page: say plainly that this is new and has one post; do not pad with fake posts or "coming soon" cards.

## Gauntlet
Builder is never the judge. Three independent critics later: FACTS (every number and claim vs sources), DESIGN (rendered, five widths, blind against a named bar), READER (fresh cold read). Bars: writing = Julia Evans posts at https://jvns.ca ; layout = https://thinkingmachines.ai/blog/ (fallback https://simonwillison.net). Exit = critic picks ours or finds nothing material.
