-- Mini Perplexity GEO Research Tool — Postgres Schema
-- Applied automatically by Docker on first run (docker-entrypoint-initdb.d)

CREATE TABLE IF NOT EXISTS searches (
    id          BIGSERIAL PRIMARY KEY,
    query       TEXT        NOT NULL,
    results     JSONB       NOT NULL DEFAULT '[]',
    final_answer TEXT       NOT NULL,
    created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- sources is a denormalised view of each individual result for a search,
-- useful for per-source citation analytics without jsonb queries.
CREATE TABLE IF NOT EXISTS sources (
    id               BIGSERIAL PRIMARY KEY,
    search_id        BIGINT      NOT NULL REFERENCES searches(id) ON DELETE CASCADE,
    url              TEXT,
    title            TEXT,
    similarity_score FLOAT       NOT NULL,
    cited            BOOLEAN     NOT NULL DEFAULT FALSE,
    created_at       TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_searches_created_at  ON searches(created_at);
CREATE INDEX IF NOT EXISTS idx_searches_query       ON searches USING gin (to_tsvector('english', query));
CREATE INDEX IF NOT EXISTS idx_sources_search_id    ON sources(search_id);
CREATE INDEX IF NOT EXISTS idx_sources_cited        ON sources(cited);
