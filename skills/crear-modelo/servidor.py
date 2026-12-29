"""Servidor local temporal: sirve una carpeta y guarda los .glb que envía el visor.

Uso: python servidor.py <carpeta> [puerto]
"""
import functools
import http.server
import os
import re
import sys

RAIZ = sys.argv[1]
PUERTO = int(sys.argv[2]) if len(sys.argv) > 2 else 8765


class Manejador(http.server.SimpleHTTPRequestHandler):
    def do_POST(self):
        nombre = os.path.basename(self.path)
        origen = self.headers.get("Origin", "")
        permitido = (f"http://localhost:{PUERTO}", f"http://127.0.0.1:{PUERTO}")
        if origen not in permitido or not re.fullmatch(r"[A-Za-z0-9_-]+\.glb", nombre):
            self.send_error(403)
            return
        datos = self.rfile.read(int(self.headers["Content-Length"]))
        with open(os.path.join(RAIZ, nombre), "wb") as archivo:
            archivo.write(datos)
        self.send_response(204)
        self.end_headers()


manejador = functools.partial(Manejador, directory=RAIZ)
http.server.ThreadingHTTPServer(("127.0.0.1", PUERTO), manejador).serve_forever()
