#!/usr/bin/env python3
"""Screenshot + machine checks. usage: shoot.py <site-parent-dir> <outdir> [pages...]
Serves <site-parent-dir> (must contain tinkering-rnd/) and checks each page at five widths, light and dark."""
import sys, json, threading, http.server, functools, os
from playwright.sync_api import sync_playwright
parent, out = sys.argv[1], sys.argv[2]
pages = sys.argv[3:] or ["", "posts/molde-tiny-app-builder/", "about/", "404.html"]
os.makedirs(out, exist_ok=True)
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a, **k): pass
H = functools.partial(Q, directory=parent)
srv = http.server.ThreadingHTTPServer(("127.0.0.1", 0), H); port = srv.server_address[1]
threading.Thread(target=srv.serve_forever, daemon=True).start()
SIZES = [(360, 640), (412, 915), (600, 960), (800, 1280), (1440, 900)]
JS = r"""
() => {
  const res = {hscroll: document.documentElement.scrollWidth > innerWidth + 1, scrollW: document.documentElement.scrollWidth, small: [], targets: [], contrast: [], noalt: 0};
  const rgb = s => { const m = s.match(/[\d.]+/g).map(Number); return {r:m[0], g:m[1], b:m[2], a: m.length>3?m[3]:1}; };
  const lum = c => { const f = v => { v/=255; return v<=0.03928? v/12.92 : Math.pow((v+0.055)/1.055,2.4); }; return 0.2126*f(c.r)+0.7152*f(c.g)+0.0722*f(c.b); };
  const bgOf = el => { let stack=[]; for (let e=el; e; e=e.parentElement) { const c = rgb(getComputedStyle(e).backgroundColor); if (c.a>0) stack.push(c); if (c.a>=1) break; }
    let base = {r:255,g:255,b:255}; // blend from bottom
    for (let i=stack.length-1;i>=0;i--) { const c=stack[i]; base={r:c.r*c.a+base.r*(1-c.a), g:c.g*c.a+base.g*(1-c.a), b:c.b*c.a+base.b*(1-c.a)}; } return base; };
  const label = e => e.tagName.toLowerCase() + (e.className? '.'+String(e.className).split(' ')[0] : '') + ':' + (e.textContent||'').trim().slice(0,30);
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  const seen = new Set();
  while (walker.nextNode()) {
    const t = walker.currentNode; if (!t.textContent.trim()) continue; const el = t.parentElement;
    if (seen.has(el)) continue; seen.add(el);
    const cs = getComputedStyle(el); if (cs.visibility==='hidden' || cs.display==='none') continue;
    if (el.closest('title,script,style,svg title,svg desc,.skip')) continue;
    const fs = parseFloat(cs.fontSize);
    if (fs < 14 && !el.closest('svg')) res.small.push([label(el), fs]);
    const fg = rgb(cs.color), bg = bgOf(el);
    const fga = {r:fg.r*fg.a+bg.r*(1-fg.a), g:fg.g*fg.a+bg.g*(1-fg.a), b:fg.b*fg.a+bg.b*(1-fg.a)};
    const L1 = lum(fga), L2 = lum(bg); const cr = (Math.max(L1,L2)+0.05)/(Math.min(L1,L2)+0.05);
    const large = fs>=24 || (fs>=18.66 && parseInt(cs.fontWeight)>=700);
    if (cr < (large?3:4.5)) res.contrast.push([label(el), +cr.toFixed(2)]);
  }
  document.querySelectorAll('a, button, [tabindex="0"]').forEach(a => {
    if (a.closest('.skip')) return; const r = a.getBoundingClientRect(); if (!r.width) return;
    const inline = a.tagName==='A' && a.closest('p,li,figcaption,blockquote,aside,.note,.plain,.home-intro,dd,.site-foot') && getComputedStyle(a).display==='inline';
    if (inline) return;
    if (a.tagName!=='A' && r.width>=44 && r.height>=44) return;
    if (r.height < 43.5 || r.width < 43.5) { if (a.matches('[tabindex="0"]') && !a.matches('a')) return; res.targets.push([label(a), Math.round(r.width), Math.round(r.height)]); }
  });
  document.querySelectorAll('img').forEach(i => { if (!i.hasAttribute('alt')) res.noalt++; });
  res.h1 = document.querySelectorAll('h1').length;
  // elements poking past the viewport
  res.overflowEls = [...document.querySelectorAll('body *')].filter(e => { const r=e.getBoundingClientRect(); return r.right > innerWidth+1 && !e.closest('.table-scroll,pre,svg') && getComputedStyle(e).position!=='fixed'; }).slice(0,5).map(label);
  return res;
}"""
report = {}
with sync_playwright() as p:
    b = p.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--no-sandbox"])
    for scheme in ("light", "dark"):
        for (w, h) in SIZES:
            ctx = b.new_context(viewport={"width": w, "height": h}, color_scheme=scheme, device_scale_factor=1)
            pg = ctx.new_page()
            for path in pages:
                pg.goto(f"http://127.0.0.1:{port}/tinkering-rnd/{path}", wait_until="networkidle")
                pg.evaluate("document.fonts.ready"); pg.evaluate("document.querySelectorAll('img').forEach(i=>{i.loading='eager'})"); pg.wait_for_function("[...document.images].every(i=>i.complete&&i.naturalWidth>0)", timeout=5000); pg.evaluate("async()=>{for(let y=0;y<document.body.scrollHeight;y+=400){scrollTo(0,y);await new Promise(r=>setTimeout(r,40))}scrollTo(0,0)}"); pg.wait_for_timeout(300)
                name = (path.strip("/").replace("/", "-") or "home").replace(".html", "")
                pg.screenshot(path=f"{out}/{name}-{w}-{scheme}.png", full_page=True)
                r = pg.evaluate(JS)
                issues = {k: v for k, v in r.items() if v and k not in ("scrollW", "h1")}
                if r["h1"] != 1: issues["h1"] = r["h1"]
                report[f"{name} {w} {scheme}"] = issues
            ctx.close()
    b.close()
bad = {k: v for k, v in report.items() if v}
print(json.dumps(bad, indent=1) if bad else "ALL CHECKS CLEAN", f"({len(report)} page/width/scheme combos)")
