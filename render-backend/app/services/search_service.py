import os
import logging
import numpy as np
from typing import List, Dict, Any
from sklearn.feature_extraction.text import TfidfVectorizer

logger = logging.getLogger("SmartERP-Search")

class EnterpriseSearchService:
    def __init__(self):
        self.documents = []  # List of dicts: {"id", "type", "title", "content", "record_id"}
        self.embedding_model = None
        self.use_fallback = False
        self.faiss_index = None
        self.tfidf_vectorizer = TfidfVectorizer(stop_words='english')
        self.tfidf_matrix = None
        self._initialize_models()

    def _initialize_models(self):
        try:
            from sentence_transformers import SentenceTransformer
            import faiss
            logger.info("Initializing SentenceTransformer (all-MiniLM-L6-v2) for semantic search...")
            self.embedding_model = SentenceTransformer("all-MiniLM-L6-v2")
            self.use_fallback = False
            logger.info("SentenceTransformer and FAISS search service successfully initialized.")
        except Exception as e:
            logger.warning(f"Failed to initialize local SentenceTransformer/FAISS ({e}). Bypassing to local TF-IDF vectorizer fallback.")
            self.use_fallback = True

    def index_document(self, doc_id: int, doc_type: str, title: str, content: str, record_id: int):
        doc = {
            "id": doc_id,
            "type": doc_type,
            "title": title,
            "content": content,
            "record_id": record_id
        }
        self.documents.append(doc)
        self._rebuild_indices()

    def index_multiple_documents(self, docs: List[Dict[str, Any]]):
        self.documents.extend(docs)
        self._rebuild_indices()

    def _rebuild_indices(self):
        if not self.documents:
            return

        texts = [f"{d['title']}: {d['content']}" for d in self.documents]

        if not self.use_fallback:
            try:
                import faiss
                embeddings = self.embedding_model.encode(texts, convert_to_numpy=True)
                # Recreate flat index
                self.faiss_index = faiss.IndexFlatL2(384)
                self.faiss_index.add(embeddings.astype('float32'))
            except Exception as e:
                logger.error(f"Error rebuilding FAISS index: {e}. Switching to TF-IDF.")
                self.use_fallback = True

        if self.use_fallback:
            try:
                self.tfidf_matrix = self.tfidf_vectorizer.fit_transform(texts)
            except Exception as e:
                logger.error(f"Error rebuilding TF-IDF index: {e}")

    def search(self, query: str, limit: int = 5) -> List[Dict[str, Any]]:
        if not self.documents or not query:
            return []

        # 1. Hybrid Keyword Matching First
        keyword_results = []
        query_lower = query.lower()
        for doc in self.documents:
            score = 0.0
            if query_lower in doc["title"].lower():
                score += 1.0
            if query_lower in doc["content"].lower():
                score += 0.5
            if score > 0:
                keyword_results.append((doc, score))

        # Sort keyword matches
        keyword_results.sort(key=lambda x: x[1], reverse=True)

        # 2. Semantic Search
        semantic_results = []
        if not self.use_fallback and self.faiss_index and self.embedding_model:
            try:
                query_vec = self.embedding_model.encode([query], convert_to_numpy=True).astype('float32')
                distances, indices = self.faiss_index.search(query_vec, min(limit, len(self.documents)))
                for dist, idx in zip(distances[0], indices[0]):
                    if idx != -1 and idx < len(self.documents):
                        # Convert L2 distance to confidence score (higher is better)
                        confidence = float(1 / (1 + dist))
                        semantic_results.append((self.documents[idx], confidence))
            except Exception as e:
                logger.error(f"Error in FAISS search: {e}")

        # TF-IDF search fallback
        if (self.use_fallback or not semantic_results) and self.tfidf_matrix is not None:
            try:
                query_vec = self.tfidf_vectorizer.transform([query])
                from sklearn.metrics.pairwise import cosine_similarity
                similarities = cosine_similarity(query_vec, self.tfidf_matrix).flatten()
                top_indices = np.argsort(similarities)[::-1][:limit]
                for idx in top_indices:
                    sim = float(similarities[idx])
                    if sim > 0:
                        semantic_results.append((self.documents[idx], sim))
            except Exception as e:
                logger.error(f"Error in TF-IDF search: {e}")

        # Combine results (Hybrid approach)
        combined = {}
        for doc, score in keyword_results:
            combined[doc["id"]] = {"doc": doc, "score": score * 1.2}  # Boost exact keyword matches
        
        for doc, score in semantic_results:
            doc_id = doc["id"]
            if doc_id in combined:
                combined[doc_id]["score"] += score
            else:
                combined[doc_id] = {"doc": doc, "score": score}

        sorted_results = sorted(combined.values(), key=lambda x: x["score"], reverse=True)
        return [item["doc"] for item in sorted_results[:limit]]

# Global service instance
search_service = EnterpriseSearchService()
