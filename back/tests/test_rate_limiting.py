"""Pruebas de aplicación efectiva del límite en POST /muestras."""

from __future__ import annotations

import pytest
from fastapi.testclient import TestClient

from app.limitador import limiter
from tests import factorias

RUTA = "/muestras"
LIMITE = 10


@pytest.fixture(autouse=True)
def limpiar_contadores_del_limiter():
    limiter.reset()
    yield
    limiter.reset()


def enviar_muestra(cliente, lote):
    return cliente.post(RUTA, json=lote([factorias.muestra()]))


class TestRateLimitingMuestras:
    def test_permite_las_diez_peticiones_del_limite(self, app, lote):
        with TestClient(app, client=("192.0.2.10", 12345)) as cliente:
            respuestas = [enviar_muestra(cliente, lote) for _ in range(LIMITE)]

        assert [respuesta.status_code for respuesta in respuestas] == [201] * LIMITE

    def test_peticion_siguiente_responde_429_con_detalle(self, app, lote):
        with TestClient(app, client=("192.0.2.11", 12345)) as cliente:
            respuestas = [enviar_muestra(cliente, lote) for _ in range(LIMITE)]
            excedida = enviar_muestra(cliente, lote)

        assert all(respuesta.status_code == 201 for respuesta in respuestas)
        assert excedida.status_code == 429
        assert "detail" in excedida.json()
        assert "10 per 1 minute" in excedida.json()["detail"]

    def test_clientes_distintos_tienen_contadores_separados(self, app, lote):
        with TestClient(app, client=("192.0.2.12", 12345)) as primer_cliente:
            for _ in range(LIMITE):
                assert enviar_muestra(primer_cliente, lote).status_code == 201
            assert enviar_muestra(primer_cliente, lote).status_code == 429

        with TestClient(app, client=("192.0.2.13", 12345)) as segundo_cliente:
            assert enviar_muestra(segundo_cliente, lote).status_code == 201

    def test_rutas_no_limitadas_siguen_respondiendo(self, app):
        with TestClient(app, client=("192.0.2.14", 12345)) as cliente:
            for _ in range(LIMITE + 2):
                assert cliente.get("/salud").status_code == 200
