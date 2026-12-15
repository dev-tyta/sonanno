FROM python:3.12-slim

ENV PYTHONDONTWRITEBYTECODE=1 PYTHONUNBUFFERED=1 PIP_NO_CACHE_DIR=1

WORKDIR /srv
COPY requirements.txt .
RUN pip install -r requirements.txt

COPY alembic.ini .
COPY migrations ./migrations
COPY app ./app

# not root
RUN useradd --system --uid 10001 sonanno
USER sonanno

# Railway sets PORT. Migrations run first; the app starts only if they succeed.
# --proxy-headers is left off on purpose: the app reads X-Forwarded-For itself when TRUST_PROXY=true.
CMD ["sh", "-c", "alembic upgrade head && exec uvicorn app.main:app_factory --factory --host 0.0.0.0 --port ${PORT:-8000} --no-server-header"]
