# Sonanno on Fly.io: the site and the server in one image, on one address.
# 1. the site, built to talk to the server on its own address (SONANNO_API=/)
FROM node:22-alpine AS site
WORKDIR /src
COPY tools ./tools
COPY src ./src
COPY app ./app
COPY assets ./assets
COPY favicon.svg share.jpg ./
RUN mkdir -p backend/app/templates && SONANNO_API=/ node tools/build.mjs && rm -f dist/_headers dist/_redirects

# 2. the Python server, which also serves the site
FROM python:3.12-slim
ENV PYTHONDONTWRITEBYTECODE=1 PYTHONUNBUFFERED=1 PIP_NO_CACHE_DIR=1 PORT=8080 STATIC_DIR=/srv/site
WORKDIR /srv
COPY backend/requirements.txt .
RUN pip install -r requirements.txt
COPY backend/alembic.ini .
COPY backend/migrations ./migrations
COPY backend/app ./app
COPY --from=site /src/backend/app/templates/shared.html ./app/templates/shared.html
COPY --from=site /src/dist ./site
RUN useradd --system --uid 10001 sonanno
USER sonanno
# migrations first; the app starts only if they succeed. The visitor's address comes from Fly-Client-IP (TRUST_PROXY=true)
CMD ["sh", "-c", "alembic upgrade head && exec uvicorn app.main:app_factory --factory --host 0.0.0.0 --port ${PORT} --workers ${WEB_WORKERS:-2} --no-server-header"]
