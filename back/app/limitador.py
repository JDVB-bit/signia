"""Configuración compartida del rate limiter HTTP del backend.

El almacenamiento en memoria se comparte por worker, no entre procesos. Si el
servicio escala a varios workers, debe usarse un storage compartido.
"""

from fastapi import Request, status
from fastapi.responses import JSONResponse
from slowapi import Limiter
from slowapi.errors import RateLimitExceeded
from slowapi.util import get_remote_address


# No se confía en X-Forwarded-For; solo debe habilitarse tras configurar un
# proxy confiable que sobrescriba esa cabecera.
limiter = Limiter(
    key_func=get_remote_address,
    storage_uri="memory://",
    headers_enabled=True,
)


def responder_limite_excedido(_: Request, error: RateLimitExceeded) -> JSONResponse:
    """Mantiene el formato `detail` común a los errores HTTP de SignIA."""
    return JSONResponse(
        status_code=status.HTTP_429_TOO_MANY_REQUESTS,
        content={"detail": f"Límite de solicitudes excedido: {error.detail}"},
    )
