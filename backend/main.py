from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import Optional, List, Any
import uvicorn
import httpx
import os
import json
import asyncpg
from dotenv import load_dotenv
from contextlib import asynccontextmanager

load_dotenv()

LLM_SERVICE_URL = os.getenv("LLM_SERVICE_URL", "http://localhost:8001/generate")
FRONTEND_URL = os.getenv("FRONTEND_URL", "http://localhost:3000")
DATABASE_URL = os.getenv("DATABASE_URL")

# Module-level pool; set during lifespan startup
db_pool: Optional[asyncpg.Pool] = None


@asynccontextmanager
async def lifespan(app: FastAPI):
    global db_pool
    if DATABASE_URL:
        try:
            db_pool = await asyncpg.create_pool(DATABASE_URL, min_size=1, max_size=10)
            print("Postgres connection pool established")
        except Exception as e:
            print(f"Warning: could not connect to Postgres: {e}")
    else:
        print("DATABASE_URL not set — search logging and analytics disabled")
    yield
    if db_pool:
        await db_pool.close()


app = FastAPI(title="Mini Perplexity Backend", lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[FRONTEND_URL],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


class SearchRequest(BaseModel):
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


class SearchResponse(BaseModel):
    results: List[SourceResult]
    final_answer: str


@app.get("/")
async def root():
    return {"message": "Mini Perplexity Backend API"}


@app.post("/search", response_model=SearchResponse)
async def search(request: SearchRequest):
    try:
        async with httpx.AsyncClient() as client:
            response = await client.post(
                LLM_SERVICE_URL,
                json={"query": request.query, "k": request.k},
                timeout=120.0,
            )
        response.raise_for_status()
        data = response.json()
    except httpx.HTTPStatusError as e:
        print(f"LLM service returned error: {e}")
        raise HTTPException(status_code=503, detail="LLM service returned an error")
    except Exception as e:
        print(f"Error calling LLM service: {e}")
        raise HTTPException(status_code=503, detail="LLM service unavailable")

    results = [SourceResult(**r) for r in data.get("results", [])]
    final_answer = data.get("final_answer", "No answer generated.")

    if db_pool:
        try:
            async with db_pool.acquire() as conn:
                await conn.execute(
                    """
                    INSERT INTO searches (query, results, final_answer)
                    VALUES ($1, $2::jsonb, $3)
                    """,
                    request.query,
                    json.dumps([r.model_dump() for r in results]),
                    final_answer,
                )
        except Exception as e:
            print(f"Error logging search to DB: {e}")

    return SearchResponse(results=results, final_answer=final_answer)


@app.get("/visibility/{brand}")
async def brand_visibility(brand: str):
    if not db_pool:
        raise HTTPException(status_code=503, detail="Database not configured")

    async with db_pool.acquire() as conn:
        total = await conn.fetchval("SELECT COUNT(*) FROM searches")
        mentions = await conn.fetchval(
            "SELECT COUNT(*) FROM searches WHERE final_answer ILIKE $1",
            f"%{brand}%",
        )
        rows = await conn.fetch(
            """
            SELECT query, final_answer, created_at
            FROM searches
            WHERE final_answer ILIKE $1
            ORDER BY created_at DESC
            LIMIT 5
            """,
            f"%{brand}%",
        )

    mention_rate = round((mentions / total * 100) if total else 0.0, 1)
    return {
        "brand": brand,
        "mention_rate": mention_rate,
        "recent_mentions": [
            {
                "query": r["query"],
                "final_answer": r["final_answer"],
                "created_at": r["created_at"].isoformat(),
            }
            for r in rows
        ],
        "total_searches_analyzed": total,
    }


@app.get("/analytics")
async def analytics():
    if not db_pool:
        raise HTTPException(status_code=503, detail="Database not configured")

    async with db_pool.acquire() as conn:
        top_queries = await conn.fetch(
            """
            SELECT query, COUNT(*) AS count
            FROM searches
            GROUP BY query
            ORDER BY count DESC
            LIMIT 10
            """
        )
        avg_results = await conn.fetchval(
            "SELECT AVG(jsonb_array_length(results)) FROM searches"
        )
        searches_by_day = await conn.fetch(
            """
            SELECT DATE_TRUNC('day', created_at)::date AS date, COUNT(*) AS count
            FROM searches
            GROUP BY DATE_TRUNC('day', created_at)
            ORDER BY date ASC
            """
        )

    return {
        "top_queries": [
            {"query": r["query"], "count": r["count"]} for r in top_queries
        ],
        "avg_results_per_search": round(float(avg_results or 0), 2),
        "searches_by_day": [
            {"date": r["date"].isoformat(), "count": r["count"]}
            for r in searches_by_day
        ],
    }


def main():
    uvicorn.run(
        "main:app",
        host="0.0.0.0",
        port=8000,
        reload=True,
        reload_dirs=["."],
        reload_excludes=[".venv"],
        log_level="info",
    )


if __name__ == "__main__":
    main()
