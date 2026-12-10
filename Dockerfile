# CACLens Python image: metrics API, refresh pipeline (dlt + dbt + alerts) and Dagster.
# Built by docker-compose.yml; see the README "Running with Docker" section.
FROM python:3.12-slim

COPY --from=ghcr.io/astral-sh/uv:0.12.21 /uv /uvx /bin/

ENV UV_LINK_MODE=copy \
    UV_COMPILE_BYTECODE=1 \
    UV_PYTHON_DOWNLOADS=never \
    UV_PROJECT_ENVIRONMENT=/opt/venv \
    PATH="/opt/venv/bin:$PATH" \
    PYTHONUNBUFFERED=1 \
    DBT_SEND_ANONYMOUS_USAGE_STATS=false

WORKDIR /app

# Dependencies first so code changes reuse this layer; the venv lives outside /app.
COPY pyproject.toml uv.lock README.md ./
RUN uv sync --locked --no-dev --no-install-project

COPY . .
RUN uv sync --locked --no-dev \
    && useradd --create-home --uid 10001 caclens \
    && mkdir -p /app/data/dagster /app/target /app/logs \
    && chown -R caclens /app/data /app/target /app/logs

USER caclens

# The data volume is mounted at /app/data (warehouse, serving snapshots, dlt state).
ENV WAREHOUSE_URL=/app/data/caclens.duckdb \
    CACLENS_SERVING_DIR=/app/data/serving \
    DAGSTER_HOME=/app/data/dagster

EXPOSE 8000
CMD ["caclens", "serve", "--host", "0.0.0.0", "--port", "8000"]
