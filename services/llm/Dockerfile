# vLLM requires CUDA; use the official vLLM image which bundles CUDA + Python.
# GPU access: add `--gpus all` when running, or use the deploy block in docker-compose.
FROM vllm/vllm-openai:latest

WORKDIR /app

# Install uv for dependency management
RUN pip install --no-cache-dir uv

COPY pyproject.toml ./
COPY uv.lock* ./

RUN uv sync --no-dev

COPY *.py ./

EXPOSE 8001

CMD ["uv", "run", "python", "main.py"]
