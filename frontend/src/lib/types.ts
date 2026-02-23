export interface SourceResult {
  url: string | null;
  title: string | null;
  similarity_score: number;
  cited: boolean;
  text: string;
  chunk_id: string;
  doc_id: string;
}

export interface SearchResponse {
  results: SourceResult[];
  final_answer: string;
}

export interface RecentMention {
  query: string;
  final_answer: string;
  created_at: string;
}

export interface VisibilityResponse {
  brand: string;
  mention_rate: number;
  recent_mentions: RecentMention[];
  total_searches_analyzed: number;
}

export interface TopQuery {
  query: string;
  count: number;
}

export interface SearchesByDay {
  date: string;
  count: number;
}

export interface AnalyticsResponse {
  top_queries: TopQuery[];
  avg_results_per_search: number;
  searches_by_day: SearchesByDay[];
}
