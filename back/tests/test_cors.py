"""Comportamiento real de la política CORS del servicio."""

from __future__ import annotations

import pytest

from app.config import (
    Ajustes,
    ENTORNO_DESARROLLO,
    ENTORNO_PRODUCCION,
    _validar_cors_produccion,
)
from app.main import crear_app
from fastapi.testclient import TestClient

ORIGEN_DE_PRUEBA = "http://localhost:5173"


class TestValidacionCorsProduccion:
    @pytest.mark.parametrize(
        "origenes",
        [
            (),
            ("*",),
            ("localhost:5173",),
            ("https://",),
            ("https://example.com/ruta",),
            ("https://usuario:clave@example.com",),
            ("https://example.com:99999",),
        ],
    )
    def test_rechaza_origenes_no_seguros_o_mal_formados(self, origenes):
        with pytest.raises(ValueError):
            _validar_cors_produccion(origenes, ENTORNO_PRODUCCION)

    def test_acepta_origenes_http_y_https_validos(self):
        _validar_cors_produccion(
            ("https://signia.example", "http://localhost:5173"),
            ENTORNO_PRODUCCION,
        )

    def test_configuracion_inyectada_tambien_rechaza_asterisco(self):
        with pytest.raises(ValueError, match="CORS inseguro"):
            Ajustes(datos_dir=None, origenes_cors=("*",), entorno=ENTORNO_PRODUCCION)

    def test_desarrollo_no_aplica_restricciones_de_produccion(self):
        _validar_cors_produccion((), ENTORNO_DESARROLLO)
        _validar_cors_produccion(("*",), ENTORNO_DESARROLLO)


class TestCabecerasCors:
    def test_el_origen_del_front_esta_permitido(self, cliente):
        respuesta = cliente.get("/salud", headers={"Origin": ORIGEN_DE_PRUEBA})

        assert respuesta.headers["access-control-allow-origin"] == ORIGEN_DE_PRUEBA
        assert "access-control-allow-credentials" not in respuesta.headers

    def test_un_origen_desconocido_no_recibe_permiso(self, cliente):
        respuesta = cliente.get("/salud", headers={"Origin": "https://otra-web.example"})

        assert "access-control-allow-origin" not in respuesta.headers

    def test_preflight_permitido_refleja_origen_metodo_y_cabecera(self, cliente):
        respuesta = cliente.options(
            "/muestras",
            headers={
                "Origin": ORIGEN_DE_PRUEBA,
                "Access-Control-Request-Method": "POST",
                "Access-Control-Request-Headers": "content-type",
            },
        )

        assert respuesta.status_code == 200
        assert respuesta.headers["access-control-allow-origin"] == ORIGEN_DE_PRUEBA
        assert "POST" in respuesta.headers["access-control-allow-methods"]
        assert "content-type" in respuesta.headers["access-control-allow-headers"].lower()
        assert "access-control-allow-credentials" not in respuesta.headers

    def test_origen_no_permitido_no_recibe_cabecera_allow_origin(self, cliente):
        respuesta = cliente.options(
            "/muestras",
            headers={
                "Origin": "https://untrusted.example",
                "Access-Control-Request-Method": "POST",
            },
        )

        assert respuesta.status_code == 400
        assert "access-control-allow-origin" not in respuesta.headers

    def test_metodo_no_permitido_se_rechaza(self, cliente):
        respuesta = cliente.options(
            "/muestras",
            headers={
                "Origin": ORIGEN_DE_PRUEBA,
                "Access-Control-Request-Method": "DELETE",
            },
        )

        assert respuesta.status_code == 400

    def test_produccion_refleja_solo_el_origen_explicito(self):
        aplicacion = crear_app(
            Ajustes(
                datos_dir=None,
                origenes_cors=("https://signia.example",),
                entorno=ENTORNO_PRODUCCION,
            )
        )
        cliente_produccion = TestClient(aplicacion)
        respuesta = cliente_produccion.options(
            "/muestras",
            headers={
                "Origin": "https://signia.example",
                "Access-Control-Request-Method": "POST",
            },
        )

        assert respuesta.status_code == 200
        assert respuesta.headers["access-control-allow-origin"] == "https://signia.example"
        assert "*" not in respuesta.headers["access-control-allow-origin"]
