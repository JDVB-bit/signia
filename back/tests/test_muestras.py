"""`POST /muestras`: lo que sube el front acaba en el dataset, o no sube nada."""

from __future__ import annotations

import pytest
from signia_modelo.dominio.contrato import SCHEMA

from tests import factorias

RUTA = "/muestras"
CREADO = 201
CONTRATO_INCUMPLIDO = 422


class TestLoteValido:
    def test_responde_201(self, cliente, lote):
        respuesta = cliente.post(RUTA, json=lote([factorias.muestra()]))
        assert respuesta.status_code == CREADO

    def test_las_muestras_quedan_en_el_dataset(self, cliente, lote, repo):
        """La prueba de que el bucle grabar -> subir -> entrenar cierra."""
        cliente.post(RUTA, json=lote([factorias.muestra("hola"), factorias.muestra("hola")]))
        assert repo.contar() == {"hola": 2}

    def test_informa_de_lo_que_entro_por_etiqueta(self, cliente, lote):
        cuerpo = lote([factorias.muestra("hola"), factorias.muestra("reposo")])
        datos = cliente.post(RUTA, json=cuerpo).json()
        assert datos["guardadas"] == 2
        assert datos["por_etiqueta"] == {"hola": 1, "reposo": 1}

    def test_devuelve_un_identificador_por_muestra(self, cliente, lote):
        datos = cliente.post(RUTA, json=lote([factorias.muestra()] * 3)).json()
        assert len(set(datos["identificadores"])) == 3

    def test_acepta_frases_ademas_de_senas_sueltas(self, cliente, lote, repo):
        cliente.post(RUTA, json=lote([factorias.frase(("hola", "tu"))]))
        assert [m.tipo for m in repo.listar()] == ["frase"]

    def test_dos_envios_se_acumulan(self, cliente, lote, repo):
        cliente.post(RUTA, json=lote([factorias.muestra("hola")]))
        cliente.post(RUTA, json=lote([factorias.muestra("hola")]))
        assert repo.contar() == {"hola": 2}


class TestLoteRechazado:
    def test_un_sobre_sin_schema_no_pasa(self, cliente, lote):
        cuerpo = lote([factorias.muestra()])
        del cuerpo["schema"]
        assert cliente.post(RUTA, json=cuerpo).status_code == CONTRATO_INCUMPLIDO

    def test_un_lote_vacio_no_pasa(self, cliente):
        """Subir cero muestras es un error del cliente, no un exito silencioso."""
        respuesta = cliente.post(RUTA, json={"schema": SCHEMA, "muestras": []})
        assert respuesta.status_code == CONTRATO_INCUMPLIDO

    def test_una_muestra_invalida_tumba_el_lote_entero(self, cliente, lote, repo):
        """Media tanda guardada seria peor que ninguna: nadie sabria cual falta."""
        cuerpo = lote([factorias.muestra("hola"), factorias.muestra("tu")])
        del cuerpo["muestras"][1]["etiqueta"]

        assert cliente.post(RUTA, json=cuerpo).status_code == CONTRATO_INCUMPLIDO
        assert repo.contar() == {}

    def test_el_error_dice_que_muestra_fallo(self, cliente, lote):
        cuerpo = lote([factorias.muestra(), factorias.muestra()])
        cuerpo["muestras"][1]["frames"][0]["manos"][0]["lado"] = "left"
        detalle = cliente.post(RUTA, json=cuerpo).json()["detail"]
        assert "muestra 1 del lote" in detalle
        assert "lado invalido" in detalle

    @pytest.mark.parametrize("basura", [{}, {"schema": SCHEMA}, {"muestras": []}, []])
    def test_rechaza_cuerpos_que_no_son_un_lote(self, cliente, basura):
        assert cliente.post(RUTA, json=basura).status_code == CONTRATO_INCUMPLIDO

    def test_un_schema_futuro_se_rechaza_con_su_motivo(self, cliente, lote):
        cuerpo = lote([factorias.muestra()])
        cuerpo["schema"] = SCHEMA + 1
        respuesta = cliente.post(RUTA, json=cuerpo)
        assert respuesta.status_code == CONTRATO_INCUMPLIDO
        assert "schema de lote" in respuesta.json()["detail"]


class TestSeguridad:
    """Tests de las caracteristicas de seguridad añadidas (TECH-01)."""

    def test_rate_limiter_en_app_state(self, app):
        """Verifica que el rate limiter esta configurado en app.state."""
        from slowapi import Limiter
        # Verificar que el limiter existe en app.state
        assert hasattr(app.state, "limiter")
        assert isinstance(app.state.limiter, Limiter)

    def test_payload_normal_sigue_funcionando(self, cliente, lote):
        """Requests normales (bajo el limite) siguen funcionando."""
        respuesta = cliente.post(RUTA, json=lote([factorias.muestra()]))
        assert respuesta.status_code == CREADO


class TestCORSProduccion:
    """Tests de validacion CORS en produccion (requieren ENTORNO=production)."""

    def test_cors_asterisco_rechazado_en_produccion(self):
        """Configurar CORS con '*' en produccion debe fallar al arrancar."""
        from app.config import Ajustes, ENTORNO_PRODUCCION, _validar_cors_produccion

        with pytest.raises(ValueError, match="CORS inseguro"):
            _validar_cors_produccion(("*",), ENTORNO_PRODUCCION)

    def test_cors_vacio_rechazado_en_produccion(self):
        """CORS vacio en produccion debe fallar al arrancar."""
        from app.config import _validar_cors_produccion, ENTORNO_PRODUCCION

        with pytest.raises(ValueError, match="obligatorio en produccion"):
            _validar_cors_produccion((), ENTORNO_PRODUCCION)

    def test_cors_formato_invalido_rechazado_en_produccion(self):
        """Origenes CORS sin http/https deben fallar en produccion."""
        from app.config import _validar_cors_produccion, ENTORNO_PRODUCCION

        with pytest.raises(ValueError, match="Origen CORS invalido"):
            _validar_cors_produccion(("localhost:5173",), ENTORNO_PRODUCCION)

    def test_cors_valido_en_produccion_pasa(self):
        """Origenes CORS validos en produccion pasan la validacion."""
        from app.config import _validar_cors_produccion, ENTORNO_PRODUCCION

        # No debe lanzar excepcion
        _validar_cors_produccion(
            ("https://signia-front.onrender.com", "https://midominio.com"),
            ENTORNO_PRODUCCION,
        )

    def test_cors_desarrollo_permite_defaults(self):
        """En desarrollo, CORS vacio usa defaults y '*' no se valida."""
        from app.config import _validar_cors_produccion, ENTORNO_DESARROLLO

        # No debe lanzar excepcion en desarrollo
        _validar_cors_produccion((), ENTORNO_DESARROLLO)
        _validar_cors_produccion(("*",), ENTORNO_DESARROLLO)
