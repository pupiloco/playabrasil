"""Avisa a IndexNow (Bing, Yandex, Seznam) qué páginas cambiaron en el último commit de datos.

Espera a que Cloudflare haya desplegado. Si falla, lo deja en el log: nunca rompe la corrida.
"""
import json, socket, subprocess, sys, time, urllib.request
from pathlib import Path

RAIZ, BASE = Path(__file__).resolve().parent.parent, "https://playabrasil.com"
CLAVE = json.loads((RAIZ / "config.json").read_text("utf-8"))["indexnow_key"]


def traer(u):
    with urllib.request.urlopen(urllib.request.Request(u, headers={"User-Agent": "playabrasil-indexnow", "Cache-Control": "no-cache"}), timeout=30) as r: return r.read().decode()


def main():
    cambios = subprocess.run(["git", "diff", "--name-only", sys.argv[1], "HEAD", "--", "sitio"], cwd=RAIZ, check=True, capture_output=True, text=True).stdout.split()
    urls = sorted(f"{BASE}/{f[len('sitio/'):-len('index.html')]}" for f in cambios if f.endswith("index.html"))
    if not urls: return print("Ninguna página cambió")
    try: socket.getaddrinfo(BASE.split("//")[1], 443)
    except OSError: return print("::notice::playabrasil.com todavía no apunta a Cloudflare Pages; no aviso a buscadores")
    quiero = json.loads((RAIZ / "sitio/api/v1/datos.json").read_text("utf-8"))["corrida"]
    for _ in range(12):
        try:
            if json.loads(traer(BASE + "/api/v1/datos.json"))["corrida"] == quiero: break
        except (OSError, ValueError, KeyError) as e: print("Todavía no está publicado:", e)
        time.sleep(20)
    else: return print("::warning::El sitio publicado no es el del repo; no aviso a IndexNow")
    cuerpo = json.dumps({"host": BASE.split("//")[1], "key": CLAVE, "keyLocation": f"{BASE}/{CLAVE}.txt", "urlList": urls}).encode()
    with urllib.request.urlopen(urllib.request.Request("https://api.indexnow.org/indexnow", data=cuerpo, headers={"Content-Type": "application/json; charset=utf-8"}), timeout=60) as r: print("IndexNow respondió", r.status, "para", len(urls), "páginas")


if __name__ == "__main__":
    try: main()
    except Exception as e: print("::warning::IndexNow:", e)  # noqa: BLE001
