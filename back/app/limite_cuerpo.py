"""Limita el tamaño de cuerpos HTTP sin confiar en Content-Length.

Se aceptan cuerpos de hasta 10 MiB inclusive. El middleware conserva como
máximo ese tamaño para reproducir el stream que FastAPI leerá normalmente.
"""

from __future__ import annotations

import json
from starlette.types import ASGIApp, Message, Receive, Scope, Send

LIMITE_CUERPO_BYTES = 10 * 1024 * 1024


class LimiteCuerpoMiddleware:
    """Aplica un tope de bytes a cada petición HTTP entrante."""

    def __init__(self, app: ASGIApp, limite: int = LIMITE_CUERPO_BYTES) -> None:
        self.app = app
        self.limite = limite

    async def __call__(self, scope: Scope, receive: Receive, send: Send) -> None:
        if scope["type"] != "http":
            await self.app(scope, receive, send)
            return

        encabezados = [
            valor
            for nombre, valor in scope.get("headers", [])
            if nombre.lower() == b"content-length"
        ]
        if len(encabezados) > 1:
            await self._rechazar(send, 400, "Content-Length inválido")
            return
        if encabezados:
            try:
                valor_longitud = encabezados[0].decode("ascii")
                if not valor_longitud.isdigit():
                    raise ValueError
                longitud = int(valor_longitud)
            except (UnicodeDecodeError, ValueError):
                await self._rechazar(send, 400, "Content-Length inválido")
                return
            if longitud > self.limite:
                await self._rechazar(send, 413, "El cuerpo supera el límite de 10 MiB")
                return

        trozos: list[bytes] = []
        total = 0
        while True:
            mensaje = await receive()
            if mensaje["type"] == "http.disconnect":
                return
            if mensaje["type"] != "http.request":
                continue

            cuerpo = mensaje.get("body", b"")
            total += len(cuerpo)
            if total > self.limite:
                await self._rechazar(send, 413, "El cuerpo supera el límite de 10 MiB")
                return
            if cuerpo:
                trozos.append(cuerpo)
            if not mensaje.get("more_body", False):
                break

        indice = 0

        async def recibir_reproducido() -> Message:
            nonlocal indice
            if indice < len(trozos):
                parte = trozos[indice]
                indice += 1
                return {
                    "type": "http.request",
                    "body": parte,
                    "more_body": indice < len(trozos),
                }
            return {"type": "http.request", "body": b"", "more_body": False}

        await self.app(scope, recibir_reproducido, send)

    @staticmethod
    async def _rechazar(send: Send, codigo: int, detalle: str) -> None:
        cuerpo = json.dumps({"detail": detalle}, ensure_ascii=False).encode("utf-8")
        await send(
            {
                "type": "http.response.start",
                "status": codigo,
                "headers": [(b"content-type", b"application/json")],
            }
        )
        await send({"type": "http.response.body", "body": cuerpo})
