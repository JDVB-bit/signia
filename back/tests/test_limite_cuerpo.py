"""Pruebas HTTP del límite de cuerpos, incluido el modo streaming."""

from __future__ import annotations

import asyncio
import json

import pytest
from fastapi.testclient import TestClient

from app.limite_cuerpo import LIMITE_CUERPO_BYTES, LimiteCuerpoMiddleware
from tests import factorias

RUTA = "/muestras"


def cuerpo_valido(lote) -> bytes:
    return json.dumps(lote([factorias.muestra()]), separators=(",", ":")).encode()


def test_cuerpo_inferior_al_limite_se_procesa(app, lote):
    with TestClient(app) as cliente:
        respuesta = cliente.post(RUTA, json=lote([factorias.muestra()]))

    assert respuesta.status_code == 201


def test_cuerpo_exactamente_en_el_limite_se_acepta(app, lote):
    cuerpo = cuerpo_valido(lote)
    assert len(cuerpo) < LIMITE_CUERPO_BYTES
    cuerpo += b" " * (LIMITE_CUERPO_BYTES - len(cuerpo))

    with TestClient(app) as cliente:
        respuesta = cliente.post(
            RUTA,
            content=cuerpo,
            headers={"Content-Type": "application/json"},
        )

    assert respuesta.status_code == 201


def test_payload_mayor_10mb_devuelve_413(app, lote):
    cuerpo = cuerpo_valido(lote)
    cuerpo += b" " * (LIMITE_CUERPO_BYTES + 1 - len(cuerpo))

    with TestClient(app) as cliente:
        respuesta = cliente.post(
            RUTA,
            content=cuerpo,
            headers={
                "Content-Type": "application/json",
                "Origin": "http://localhost:5173",
            },
        )

    assert respuesta.status_code == 413
    assert respuesta.json()["detail"]
    assert respuesta.headers["access-control-allow-origin"] == "http://localhost:5173"


def test_cuerpo_superior_transmitido_por_streaming_responde_413(app, lote):
    cuerpo = cuerpo_valido(lote)
    padding = LIMITE_CUERPO_BYTES + 1 - len(cuerpo)
    partes = [cuerpo, b" " * (padding // 2), b" " * (padding - padding // 2)]

    with TestClient(app) as cliente:
        respuesta = cliente.post(
            RUTA,
            content=iter(partes),
            headers={"Content-Type": "application/json"},
        )

    assert respuesta.status_code == 413


def test_json_malformado_bajo_el_limite_conserva_error_de_validacion(app):
    with TestClient(app) as cliente:
        respuesta = cliente.post(
            RUTA,
            content=b"{",
            headers={"Content-Type": "application/json"},
        )

    assert respuesta.status_code == 422


def test_content_length_malformado_responde_400_sin_invocar_la_app():
    respuestas = []

    async def app_no_debe_invocarse(scope, receive, send):
        raise AssertionError("Un Content-Length inválido no debe llegar a FastAPI")

    async def receive():
        return {"type": "http.request", "body": b"", "more_body": False}

    async def send(mensaje):
        respuestas.append(mensaje)

    scope = {
        "type": "http",
        "method": "POST",
        "path": RUTA,
        "headers": [(b"content-length", b"not-a-number")],
    }
    middleware = LimiteCuerpoMiddleware(app_no_debe_invocarse)

    asyncio.run(middleware(scope, receive, send))

    assert respuestas[0]["status"] == 400
    assert b"Content-Length inv" in respuestas[1]["body"]


@pytest.mark.parametrize(
    "cabeceras",
    [[], [(b"content-length", b"1")]],
    ids=["sin-content-length", "content-length-inferior-al-recibido"],
)
def test_streaming_se_cuenta_hasta_superar_el_limite(cabeceras):
    respuestas = []
    partes = iter(
        [
            {
                "type": "http.request",
                "body": b"x" * (LIMITE_CUERPO_BYTES // 2),
                "more_body": True,
            },
            {
                "type": "http.request",
                "body": b"y" * (LIMITE_CUERPO_BYTES // 2 + 1),
                "more_body": True,
            },
        ]
    )

    async def app_no_debe_invocarse(scope, receive, send):
        raise AssertionError("El stream excedido no debe llegar a FastAPI")

    async def receive():
        return next(partes)

    async def send(mensaje):
        respuestas.append(mensaje)

    scope = {
        "type": "http",
        "method": "POST",
        "path": RUTA,
        "headers": cabeceras,
    }
    middleware = LimiteCuerpoMiddleware(app_no_debe_invocarse)

    asyncio.run(middleware(scope, receive, send))

    assert respuestas[0]["status"] == 413
