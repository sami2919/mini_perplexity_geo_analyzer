FROM python:3.11-slim

WORKDIR /app

# Install uv
RUN pip install --no-cache-dir uv

COPY pyproject.toml ./
# Copy lock file if present (uv will re-solve if absent)
COPY uv.lock* ./

# Install dependencies into the project venv
RUN uv sync --no-dev

COPY *.py ./

EXPOSE 8000

CMD ["uv", "run", "python", "main.py"]
