#!/bin/sh
# Copy the site to a scratch dir, assemble the dummy post there, run the screenshot checks.
set -e
cd "$(dirname "$0")/.."
rm -rf /tmp/oti && mkdir -p /tmp/oti
rsync -a --exclude .git ./ /tmp/oti/tinkering-rnd/
(cd /tmp/oti/tinkering-rnd && node _work/assemble.mjs --body ${BODY:-_work/dummy-body.html} --meta ${META:-_work/dummy-meta.json} --img ${IMG:-_work/dummy-img})
python3 _work/shoot.py /tmp/oti _work/shots
