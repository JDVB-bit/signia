"""⚙️ Configuracion del servicio: todo por variables de entorno, sin ficheros.

Regla del plan (independencia del despliegue): el codigo no sabe si corre en
un portatil, en una VM o en un contenedor. Lo unico que cambia entre ellos son
estas variables, y todas tienen un valor por defecto que funciona en local.
"""

from __future__ import annotations

import os
from dataclasses import dataclass
from functools import lru_cache
from urllib.parse import urlsplit

#: Variables de entorno reconocidas.
ENV_DATOS_DIR = "DATOS_DIR"
ENV_ORIGENES = "SIGNIA_ORIGENES_CORS"
ENV_ENTORNO = "ENVIRONMENT"

#: El front en desarrollo (ver `.claude/launch.json`).
ORIGENES_POR_DEFECTO = ("http://localhost:5173", "http://127.0.0.1:5173")

#: Separador de la lista de origenes en la variable de entorno.
SEPARADOR_DE_ORIGENES = ","

#: Valores validos para ENTORNO.
ENTORNO_DESARROLLO = "development"
ENTORNO_PRODUCCION = "production"
ENTORNOS_VALIDOS = (ENTORNO_DESARROLLO, ENTORNO_PRODUCCION)


@dataclass(frozen=True, slots=True)
class Ajustes:
    """Lo que el servicio necesita saber de su entorno."""

    datos_dir: str | None
    origenes_cors: tuple[str, ...]
    entorno: str

    def __post_init__(self) -> None:
        """Aplica las reglas de CORS también a configuraciones inyectadas."""
        _validar_cors_produccion(self.origenes_cors, self.entorno)


def _origenes(crudo: str | None) -> tuple[str, ...]:
    """Lista separada por comas -> tupla, ignorando espacios y vacios."""
    if not crudo:
        return ORIGENES_POR_DEFECTO
    troceados = (origen.strip() for origen in crudo.split(SEPARADOR_DE_ORIGENES))
    return tuple(origen for origen in troceados if origen)


def _entorno(crudo: str | None) -> str:
    """Entorno de ejecucion: development (default) o production."""
    if not crudo:
        return ENTORNO_DESARROLLO
    valor = crudo.strip().lower()
    if valor not in ENTORNOS_VALIDOS:
        raise ValueError(
            f"ENTORNO invalido: {valor!r}. Valores validos: {ENTORNOS_VALIDOS}"
        )
    return valor


def _validar_cors_produccion(origenes: tuple[str, ...], entorno: str) -> None:
    """Valida que la configuracion CORS sea segura en produccion."""
    if entorno != ENTORNO_PRODUCCION:
        return
    if not origenes:
        raise ValueError(
            "SIGNIA_ORIGENES_CORS es obligatorio en produccion (ENVIRONMENT=production)"
        )
    if "*" in origenes:
        raise ValueError(
            "CORS inseguro: '*' no esta permitido en produccion. "
            "Configure SIGNIA_ORIGENES_CORS con origenes explicitos."
        )
    # Un origen CORS es una tupla scheme://host[:port], sin ruta ni credenciales.
    for origen in origenes:
        try:
            partes = urlsplit(origen)
            puerto = partes.port  # También valida puertos fuera de rango.
        except ValueError as error:
            raise ValueError(
                f"Origen CORS invalido: {origen!r}. Debe ser un origen HTTP(S) valido."
            ) from error
        if (
            any(caracter.isspace() for caracter in origen)
            or partes.scheme not in ("http", "https")
            or not partes.hostname
            or partes.username is not None
            or partes.password is not None
            or partes.path
            or partes.query
            or partes.fragment
            or partes.netloc.endswith(":")
            or (puerto is not None and not 1 <= puerto <= 65535)
        ):
            raise ValueError(
                f"Origen CORS invalido: {origen!r}. "
                "Debe ser un origen HTTP(S) sin ruta ni credenciales."
            )


@lru_cache
def ajustes() -> Ajustes:
    """Ajustes del proceso. Se cachean: el entorno no cambia en caliente.

    `datos_dir` puede quedarse en `None`: entonces manda el valor por defecto
    del propio paquete del modelo, que es quien define donde vive el dataset.
    """
    entorno = _entorno(os.environ.get(ENV_ENTORNO))
    origenes_cors = _origenes(os.environ.get(ENV_ORIGENES))
    return Ajustes(
        datos_dir=os.environ.get(ENV_DATOS_DIR),
        origenes_cors=origenes_cors,
        entorno=entorno,
    )
