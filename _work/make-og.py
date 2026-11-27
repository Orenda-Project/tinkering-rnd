#!/usr/bin/env python3
"""Per-post social card. usage: make-og.py "<title>" <out.png>"""
import sys, html, pathlib
from playwright.sync_api import sync_playwright
title, out = sys.argv[1], sys.argv[2]
root = pathlib.Path(__file__).resolve().parent.parent
page = f'''<style>@font-face{{font-family:Inter;font-weight:400 600;src:url(file://{root}/assets/fonts/inter-latin.woff2)}}
body{{margin:0;width:1200px;height:630px;background:#fafafa;font-family:Inter;color:#171717;position:relative}}
.m{{position:absolute;left:80px;top:72px;width:44px;height:44px;border-radius:50%;border:9px solid #1f6f6b;box-sizing:border-box}}
.s{{position:absolute;left:144px;top:76px;font-size:32px;font-weight:600}}
h1{{position:absolute;left:80px;top:190px;width:1040px;margin:0;font-size:72px;line-height:1.15;font-weight:600;letter-spacing:-1px;text-wrap:balance}}
p{{position:absolute;left:80px;bottom:64px;margin:0;font-size:30px;color:#666}}
.r{{position:absolute;left:0;right:0;bottom:0;height:12px;background:#1f6f6b}}</style>
<div class="m"></div><div class="s">Orenda Tinkering R&amp;D</div><h1>{html.escape(title)}</h1><p>By Kamal and the Orenda Project</p><div class="r"></div>'''
open("/tmp/og-post.html", "w").write(page)
with sync_playwright() as p:
    b = p.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--no-sandbox", "--allow-file-access-from-files"])
    pg = b.new_page(viewport={"width": 1200, "height": 630})
    pg.goto("file:///tmp/og-post.html"); pg.evaluate("document.fonts.ready"); pg.wait_for_timeout(300)
    pg.screenshot(path=out); b.close()
