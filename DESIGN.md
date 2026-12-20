# CiteLens: Design Document

> This document captures the original design exploration and target architecture for CiteLens (formerly described as the RAG-based Assistant). For the implemented architecture, repository layout, and setup instructions, see [README.md](README.md).

## Architecture Overview

### High-Level Components

```
+----------------+      +------------------+      +-----------------+
|   Frontend     | ---> |   API Gateway    | ---> |   Backend Services|
+----------------+      +------------------+      +-----------------+
         |                   |                   |
         |                   |                   |
         v                   v                   v
+----------------+      +------------------+      +-----------------+
|   UI Layer     |      |  Auth Service    |      |  Document Service |
+----------------+      +------------------+      +-----------------+
                                                |
                                                v
                                          +----------+
                                          | Vector DB  |
                                          +----------+
                                                |
                                                v
                                          +----------+
                                          |   LLM      |
                                          +----------+
```

### Detailed Component Design

#### 1. API Gateway / Routes

**Core Endpoints:**

| Method | Endpoint | Description |
|--------|----------|-------------|
| `POST /auth/login` | User authentication |
| `POST /auth/register` | User registration |
| `POST /auth/api-keys` | Generate API key |
| `GET /documents` | List user's documents |
| `POST /documents/upload` | Upload new document |
| `DELETE /documents/{id}` | Delete document |
| `POST /queries` | Submit a query (streaming) |
| `GET /queries/{id}` | Query status (non-streaming) |
| `GET /evals` | List evaluation results |
| `POST /evals` | Run evaluation suite |

#### 2. Document Service

**Responsibilities:**
- Handle file uploads and validation
- Extract text from various document formats
- Chunk text into embeddings-ready segments
- Store metadata in database
- Trigger indexing in vector store

**Key Functions:**
```python
def upload_document(file, user_id) -> Document:
    # Validate file type/size
    # Extract text
    # Create chunks
    # Store metadata
    # Index in vector DB
    return Document

def delete_document(document_id, user_id):
    # Remove from vector store
    # Delete metadata from DB
    # Delete physical file
```

#### 3. Query Service

**Flow:**
1. Receive user query
2. Retrieve embedding for query (using same model as document chunks)
3. Search vector store for top-k similar chunks
4. Build prompt with retrieved context + user query
5. Send to LLM with streaming enabled
6. Stream response back to client

**Key Functions:**
```python
async def process_query(query, user_id, stream=True):
    # 1. Embed query
    query_embedding = embed_text(query)
    
    # 2. Retrieve chunks
    chunks = retrieve_similar(query_embedding, k=5)
    
    # 3. Build prompt
    prompt = build_prompt(chunks, query)
    
    # 4. Generate response
    if stream:
        return stream_llm_response(prompt)
    else:
        return generate_llm_response(prompt)
```

#### 4. Authentication Service

**Features:**
- JWT-based authentication
- API key management
- Rate limiting per user/IP
- Session management

**Implementation:**
- Use OAuth2 password flow with credentials
- Store hashed passwords
- Issue short-lived access tokens + refresh tokens
- API key whitelisting for programmatic access

#### 5. Evaluation Service

**Metrics Calculated:**
- **Precision@k**: Of top-k retrieved chunks, how many are relevant
- **Recall@k**: Of relevant chunks in collection, how many are in top-k
- **MRR (Mean Reciprocal Rank)**: For first relevant result position
- **Answer Relevance**: Does the answer directly address the question?
- **Context Precision**: Is the provided context precise for answering?
- **Context Recall**: Is all necessary context provided?
- **Faithfulness**: Are answers grounded in the context?
- **Hallucination Rate**: Percentage of potentially hallucinated content

**Evaluation Pipeline:**
1. Collect a test set of queries with ground-truth answers
2. Run the RAG system on each query
3. Compare generated answers against ground truth
4. Calculate metrics
5. Report trends over time

## Data Models

### Document Model
```python
class Document:
    id: str
    user_id: str
    filename: str
    storage_path: str
    file_type: str
    size: int
    created_at: datetime
    chunks: List[Chunk]
```

### Chunk Model
```python
class Chunk:
    id: str
    document_id: str
    content: str
    embedding: List[float]  # Stored in vector DB
    metadata: dict  # {page_num, section, ...}
```

### Query Model
```python
class Query:
    id: str
    user_id: str
    question: str
    answer: str
    sources: List[Source]  # Retrieved chunks
    latency: float
    created_at: datetime
    eval_score: Optional[float]  # Composite score
```

### User Model
```python
class User:
    id: str
    email: str
    hashed_password: str
    api_keys: List[APIKey]
    created_at: datetime
    quota_used: int
    quota_limit: int
```

## Streaming Design

### Server-Sent Events (SSE) vs WebSockets

**Chosen: SSE (Server-Sent Events)**
- Simpler implementation
- Built on HTTP, easier to debug
- Automatic reconnection
- Works with existing proxy infrastructure

**SSE Message Format:**
```json
{
  "type": "token",
  "content": "Hello",
  "done": false
}
{
  "type": "token",
  "content": " world",
  "done": false
}
{
  "type": "done",
  "content": "",
  "done": true
}
```

### Frontend Streaming Handler
```javascript
const response = await fetch('/api/queries', {
  method: 'POST',
  body: JSON.stringify({ query: userInput }),
  headers: { 'Content-Type': 'application/json' }
});

const reader = response.body.getReader();
const decoder = new TextDecoder();

while (true) {
  const { value, done } = await reader.read();
  if (done) break;
  const chunk = decoder.decode(value);
  // Update UI with new tokens
  updateAnswer(chunk);
}
```

## Security Considerations

1. **Input Validation**: All inputs validated and sanitized
2. **File Type Restrictions**: Only allow safe document types
3. **Path Traversal Protection**: Sanitize all file paths
4. **API Key Rotation**: Support for key rotation and revocation
5. **Query Rate Limiting**: Prevent infinite loops / abuse
6. **Data Isolation**: Users can only access their own documents
7. **Embedding Model Safety**: Avoid embedding disallowed content

## Observability

### Logging
- Request IDs for traceability
- Query latency metrics
- Error tracking with stack traces
- Document upload/storage events

### Metrics
- Queries per minute per user
- Average response latency
- Cache hit/miss rates
- Token usage per user
- Error rates by endpoint

### Tracing
- End-to-end request tracing
- Vector search duration
- LLM API call timing
- Chunk retrieval pipeline timing