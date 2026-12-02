#!/usr/bin/env python3
"""Maakt contactvellen met alle tekeningen van een examen, om ze na te kijken.

Gebruik:  python3 tools/tekeningen.py r01-e01 [uitvoer-voorvoegsel]
Vereist:  pip install playwright pillow && playwright install chromium
"""
import sys, io, os, threading, http.server, socketserver, functools
from playwright.sync_api import sync_playwright
from PIL import Image, ImageDraw

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
exam = sys.argv[1]
prefix = sys.argv[2] if len(sys.argv) > 2 else f"tekeningen-{exam}"

handler = functools.partial(http.server.SimpleHTTPRequestHandler, directory=ROOT)
handler.log_message = lambda *a: None
srv = socketserver.TCPServer(("127.0.0.1", 0), handler)
port = srv.server_address[1]
threading.Thread(target=srv.serve_forever, daemon=True).start()

with sync_playwright() as p:
    b = p.chromium.launch()
    pg = b.new_page(viewport={"width": 760, "height": 1000}, device_scale_factor=1.5)
    fouten = []
    pg.on("pageerror", lambda e: fouten.append(str(e)))
    pg.goto(f"http://127.0.0.1:{port}/index.html#/preview/{exam}")
    pg.wait_for_timeout(1500)
    shots = []
    for i, c in enumerate(pg.query_selector_all(".vraag-kaart"), 1):
        fig = c.query_selector(".beeld-wrap")
        if fig:
            shots.append((i, Image.open(io.BytesIO(fig.screenshot())).convert("RGB")))
    b.close()
srv.shutdown()

W, H = 560, 2400
vellen, cur, kol = [], Image.new("RGB", (W * 2 + 30, H), "white"), [0, 0]
for i, im in shots:
    r = (W - 20) / im.width
    im = im.resize((int(im.width * r), int(im.height * r)))
    k = 0 if kol[0] <= kol[1] else 1
    if kol[k] + im.height + 40 > H:
        vellen.append(cur); cur, kol, k = Image.new("RGB", (W * 2 + 30, H), "white"), [0, 0], 0
    x = 10 + k * (W + 10)
    ImageDraw.Draw(cur).text((x, kol[k] + 6), f"Vraag {i}", fill="#c00")
    cur.paste(im, (x, kol[k] + 24))
    kol[k] += im.height + 40
vellen.append(cur)
for n, v in enumerate(vellen, 1):
    v.save(f"{prefix}-{n}.png")
    print(f"{prefix}-{n}.png")
print("JavaScript-fouten:", fouten or "geen")
