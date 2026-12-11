# 🏗️ Backend Dockerfile — SignIA API
#
# Multi-stage build:
# 1. deps: Instala dependencias del sistema y el paquete local `signia-modelo`.
# 2. runtime: Imagen final ligera con solo lo necesario para ejecutar.
#
# Requisitos:
# - Python 3.12 (slim)
# - Paquete local `signia-modelo` instalado en editable desde ./model
# - Usuario no root para seguridad
# - Health check en /salud
# - Puerto 8000 (compatible con Render)

# ──────────────────────────────────────────────
# Etapa 1: Dependencias del sistema y cache pip
# ──────────────────────────────────────────────
FROM python:3.12-slim AS deps

WORKDIR /app

# Instalar dependencias del sistema necesarias para compilar paquetes Python
RUN apt-get update && apt-get install -y --no-install-recommends \
    gcc \
    libpq-dev \
    && rm -rf /var/lib/apt/lists/*

# Habilitar cache de pip para builds posteriores
ENV PIP_CACHE_DIR=/root/.cache/pip

# Copiar solo archivos de dependencias primero (para aprovechar cache de Docker)
COPY back/requirements.txt back/pyproject.toml ./
COPY model/ ./model/

# Instalar dependencias Python y el paquete local en editable
RUN pip install --no-cache-dir -r requirements.txt && \
    pip install --no-cache-dir -e ./model


# ──────────────────────────────────────────────
# Etapa 2: Imagen de runtime (ligera, sin build tools)
# ──────────────────────────────────────────────
FROM python:3.12-slim AS runtime

WORKDIR /app

# Crear usuario no root para seguridad
RUN useradd --create-home --shell /bin/bash appuser && \
    apt-get update && apt-get install -y --no-install-recommends \
    libpq5 \
    && rm -rf /var/lib/apt/lists/*

# Copiar paquetes instalados desde la etapa deps
COPY --from=deps /usr/local/lib/python3.12/site-packages /usr/local/lib/python3.12/site-packages
COPY --from=deps /usr/local/bin /usr/local/bin

# Copiar codigo de la aplicacion
COPY back/app ./app
COPY model/ ./model/

# Cambiar ownership al usuario no root
RUN chown -R appuser:appuser /app
USER appuser

# Variables de entorno
ENV PYTHONUNBUFFERED=1
ENV PYTHONDONTWRITEBYTECODE=1

# Puerto expuesto (Render espera 8000 por defecto para web services)
EXPOSE 8000

# Health check: verifica que /salud responde 200
HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
    CMD python -c "import urllib.request; urllib.request.urlopen('http://localhost:8000/salud', timeout=3).read()" || exit 1

# Comando de inicio: uvicorn con la factory de la app
CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8000"]
