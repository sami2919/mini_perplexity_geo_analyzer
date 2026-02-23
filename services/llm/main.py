import os
import uvicorn
from fastapi import FastAPI, HTTPException
from pydantic import BaseModel
from typing import List, Optional, Any
import httpx
from dotenv import load_dotenv
from vllm import AsyncLLMEngine
from vllm.engine.arg_utils import AsyncEngineArgs
from vllm.sampling_params import SamplingParams
import uuid

from contextlib import asynccontextmanager

load_dotenv()

MODEL_NAME = os.getenv("MODEL_NAME", "openai/gpt-oss-20b")
RETRIEVER_URL = os.getenv("RETRIEVER_URL", "http://localhost:8002")
PORT = int(os.getenv("PORT", "8001"))
HOST = os.getenv("HOST", "0.0.0.0")

engine = None


@asynccontextmanager
async def lifespan(app: FastAPI):
    global engine
    print(f"Initializing vLLM with model: {MODEL_NAME}")
    engine_args = AsyncEngineArgs(
        model=MODEL_NAME,
        trust_remote_code=True,
        dtype="auto",
        gpu_memory_utilization=0.8,
        max_model_len=16192,
    )
    engine = AsyncLLMEngine.from_engine_args(engine_args)
    yield
    print("Shutting down vLLM service")


app = FastAPI(title="LLM Service with vLLM", lifespan=lifespan)


class GenerateRequest(BaseModel):
    query: str
    k: int = 5


class SourceResult(BaseModel):
    url: Optional[str]
    title: Optional[str]
    similarity_score: float
    cited: bool
    text: str
    chunk_id: str
    doc_id: Any


class GenerateResponse(BaseModel):
    final_answer: str
    results: List[SourceResult]


def _extract_title(text: str) -> str:
    """Return the first non-empty line of text, truncated to 100 chars."""
    for line in text.strip().splitlines():
        line = line.strip()
        if line:
            return line[:97] + "..." if len(line) > 100 else line
    return text[:100]


def _is_cited(source_text: str, final_answer: str) -> bool:
    """
    Heuristic: check whether any 5-word window from source_text appears
    verbatim in final_answer (case-insensitive).
    """
    words = source_text.lower().split()
    answer_lower = final_answer.lower()
    window = 5
    for i in range(max(0, len(words) - window + 1)):
        phrase = " ".join(words[i : i + window])
        if phrase in answer_lower:
            return True
    return False


@app.post("/generate", response_model=GenerateResponse)
async def generate(request: GenerateRequest):
    request_id = str(uuid.uuid4())

    # 1. Call Retriever Service
    print(f"[{request_id}] Calling retriever for query: {request.query}")
    results_list: list[dict] = []
    try:
        async with httpx.AsyncClient() as client:
            retriever_response = await client.post(
                f"{RETRIEVER_URL}/search-db",
                json={"query": request.query, "k": request.k},
                timeout=30.0,
            )
            retriever_response.raise_for_status()
            search_data = retriever_response.json()
        results_list = search_data.get("results", [])
        print(f"[{request_id}] Retrieved {len(results_list)} chunks")
    except Exception as e:
        print(f"[{request_id}] Error calling retriever: {e}")

    chunk_texts = [res.get("text", "") for res in results_list]

    # 2. Construct Prompt
    context_str = "\n\n".join(
        [f"Source {i+1}: {text}" for i, text in enumerate(chunk_texts)]
    )

    prompt = f"""
You are given a context passage and a user query. Your task is to answer the query
**strictly and exclusively** using information found in the provided context.

Compliance Requirements:
- Only answer the user's question **directly**. No introductions, no explanations, no extra sentences.
- If the context contains the answer, provide a concise, precise response drawn solely from the context.
- If the answer is not fully supported by the context, reply exactly with: "I don't know."
- Do NOT infer, assume, or use any outside knowledge.
- Do NOT restate or reference the context, the query, or these rules in the answer.
- Do NOT add formatting, bullet points, reasoning, or commentary.
- Output only the final answer.

Context:
{context_str}

Query:
{request.query}


"""

    # 3. Generate with vLLM
    sampling_params = SamplingParams(
        temperature=1.0,
        top_p=0.7,
        max_tokens=1024,
    )

    print(f"[{request_id}] Generating answer...")
    results_generator = engine.generate(prompt, sampling_params, request_id)

    final_output = None
    async for request_output in results_generator:
        final_output = request_output

    generated_text = final_output.outputs[0].text
    print(f"[{request_id}] Generation complete")

    # 4. Build enriched source results
    enriched: List[SourceResult] = []
    for res in results_list:
        text = res.get("text", "")
        doc_id = res.get("doc_id", "")
        doc_id_str = str(doc_id) if doc_id is not None else ""
        # FineWeb doc_ids are source URLs; fall back to None if not a URL
        url = doc_id_str if doc_id_str.startswith("http") else None

        enriched.append(
            SourceResult(
                url=url,
                title=_extract_title(text),
                similarity_score=float(res.get("score", 0.0)),
                cited=_is_cited(text, generated_text),
                text=text,
                chunk_id=str(res.get("chunk_id", "")),
                doc_id=doc_id_str,
            )
        )

    return GenerateResponse(final_answer=generated_text, results=enriched)


@app.get("/health")
async def health():
    return {"status": "healthy", "model": MODEL_NAME}


def main():
    uvicorn.run(app, host=HOST, port=PORT)


if __name__ == "__main__":
    main()
