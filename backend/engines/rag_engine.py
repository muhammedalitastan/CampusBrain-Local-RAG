"""
CampusBrain RAG Engine Module
Implements Retrieval-Augmented Generation for Q&A.
"""

import os
from pathlib import Path
from typing import List, Dict, Any, Optional

from langchain_community.vectorstores import FAISS
from langchain_ollama import ChatOllama, OllamaEmbeddings
from langchain.prompts import ChatPromptTemplate
from langchain.schema import Document, HumanMessage, AIMessage

from backend.core.config import (
    OLLAMA_BASE_URL,
    OLLAMA_MODEL,
    OLLAMA_TIMEOUT,
    TOP_K_RETRIEVAL,
    QA_SYSTEM_PROMPT,
    DB_DIR,
    MAX_CONTEXT_LENGTH
)


class RAGEngine:
    """Handles RAG operations with Ollama and local vector store."""
    
    def __init__(
        self,
        model_name: str = OLLAMA_MODEL,
        embedding_model_name: str = "nomic-embed-text"
    ):
        """
        Initialize the RAG engine.
        
        Args:
            model_name: Ollama model name
            embedding_model_name: Ollama embedding model name
        """
        self.model_name = model_name
        self.embedding_model_name = embedding_model_name
        self.embeddings = self._initialize_embeddings()
        self.llm = self._initialize_llm()
        self.vector_store = self._load_vector_store()
        self.conversation_history = []
        
    def _initialize_embeddings(self):
        """Initialize the Ollama embeddings model."""
        print(f"Loading embedding model: {self.embedding_model_name} (Ollama)")
        embeddings = OllamaEmbeddings(
            base_url=OLLAMA_BASE_URL,
            model=self.embedding_model_name
        )
        return embeddings
    
    def _initialize_llm(self):
        """Initialize the Ollama LLM."""
        print(f"Connecting to Ollama at {OLLAMA_BASE_URL} with model {self.model_name}")
        llm = ChatOllama(
            base_url=OLLAMA_BASE_URL,
            model=self.model_name,
            temperature=0.1,
            timeout=OLLAMA_TIMEOUT
        )
        return llm
    
    def _load_vector_store(self) -> Optional[FAISS]:
        """Load the existing vector store."""
        faiss_path = DB_DIR / "faiss_index"
        try:
            vector_store = FAISS.load_local(str(faiss_path), self.embeddings, allow_dangerous_deserialization=True)
            print("Vector store loaded successfully")
            return vector_store
        except Exception as e:
            print(f"Error loading vector store: {e}")
            return None
    
    def check_ollama_connection(self) -> bool:
        """
        Check if Ollama is running and accessible.
        
        Returns:
            True if Ollama is accessible, False otherwise
        """
        try:
            import requests
            response = requests.get(f"{OLLAMA_BASE_URL}/api/tags", timeout=5)
            return response.status_code == 200
        except Exception as e:
            print(f"Ollama connection check failed: {e}")
            return False
    
    def check_model_available(self) -> bool:
        """
        Check if the specified model is available in Ollama.
        
        Returns:
            True if model is available, False otherwise
        """
        try:
            import requests
            response = requests.get(f"{OLLAMA_BASE_URL}/api/tags", timeout=5)
            if response.status_code == 200:
                models = response.json().get('models', [])
                model_names = [m.get('name', '') for m in models]
                return any(self.model_name in name for name in model_names)
        except Exception as e:
            print(f"Model availability check failed: {e}")
        return False
    
    def retrieve_relevant_chunks(
        self,
        query: str,
        k: int = TOP_K_RETRIEVAL,
        filter_source: Optional[str] = None
    ) -> List[Dict[str, Any]]:
        """
        Retrieve relevant document chunks for a query.

        Args:
            query: The search query
            k: Number of chunks to retrieve
            filter_source: Optional source filename to filter by

        Returns:
            List of retrieved chunks with metadata
        """
        if not self.vector_store:
            print("Vector store not available")
            return []

        try:
            # Perform similarity search (FAISS doesn't support metadata filtering)
            results = self.vector_store.similarity_search_with_score(
                query=query,
                k=k
            )

            print(f"Retrieved {len(results)} chunks for query: {query[:50]}...")

            # Format results and filter by source if specified
            chunks = []
            for doc, score in results:
                if filter_source and doc.metadata.get('source') != filter_source:
                    continue
                chunks.append({
                    'content': doc.page_content,
                    'metadata': doc.metadata,
                    'score': float(score)  # Convert numpy float to Python float
                })

            # Print top chunks for debugging
            if chunks:
                print(f"Top 3 chunks:")
                for i, chunk in enumerate(chunks[:3]):
                    print(f"  {i+1}. Score: {chunk['score']:.4f}, Source: {chunk['metadata'].get('source')}, Content: {chunk['content'][:100]}...")

            return chunks

        except Exception as e:
            print(f"Error retrieving chunks: {e}")
            return []
    
    def format_context_with_sources(self, chunks: List[Dict[str, Any]]) -> str:
        """
        Format retrieved chunks with source citations.
        
        Args:
            chunks: List of retrieved chunks
            
        Returns:
            Formatted context string with citations
        """
        context_parts = []
        for i, chunk in enumerate(chunks, 1):
            metadata = chunk['metadata']
            source = metadata.get('source', 'Unknown')
            page = metadata.get('page', '?')
            
            formatted_chunk = f"[Kaynak: {source}, Sayfa: {page}]\n{chunk['content']}"
            context_parts.append(formatted_chunk)
        
        return "\n\n---\n\n".join(context_parts)
    
    def query(
        self,
        question: str,
        k: int = TOP_K_RETRIEVAL,
        filter_source: Optional[str] = None,
        include_sources: bool = True
    ) -> Dict[str, Any]:
        """
        Process a query using RAG.
        
        Args:
            question: The user's question
            k: Number of chunks to retrieve
            filter_source: Optional source filename to filter by
            include_sources: Whether to include source citations in response
            
        Returns:
            Dictionary with answer and sources
        """
        if not self.vector_store:
            return {
                'answer': 'Vektör veritabanı bulunamadı. Lütfen önce belge yükleyin.',
                'sources': []
            }
        
        # Retrieve relevant chunks
        chunks = self.retrieve_relevant_chunks(question, k=k, filter_source=filter_source)
        
        if not chunks:
            return {
                'answer': 'Bu bilgi yüklenen ders notlarında bulunmamaktadır.',
                'sources': []
            }
        
        # Format context with sources
        context = self.format_context_with_sources(chunks)
        
        # Escape curly braces to avoid LangChain template variable issues
        context = context.replace('{', '{{').replace('}', '}}')
        
        # Truncate context if too long
        if len(context) > MAX_CONTEXT_LENGTH:
            context = context[:MAX_CONTEXT_LENGTH] + "..."
        
        # Create prompt
        prompt = ChatPromptTemplate.from_messages([
            ("system", QA_SYSTEM_PROMPT),
            ("human", "Bağlam:\n{context}\n\nSoru: {question}")
        ])
        
        # Create chain
        chain = prompt | self.llm
        
        # Generate response
        try:
            response = chain.invoke({
                'context': context,
                'question': question
            })
            answer = response.content
            
            # Add to conversation history
            self.conversation_history.append(HumanMessage(content=question))
            self.conversation_history.append(AIMessage(content=answer))
            
            # Prepare sources for display
            sources = []
            if include_sources:
                for chunk in chunks:
                    sources.append({
                        'content': chunk['content'][:300] + '...' if len(chunk['content']) > 300 else chunk['content'],
                        'source': chunk['metadata'].get('source', 'Unknown'),
                        'page': chunk['metadata'].get('page', '?'),
                        'score': chunk['score']
                    })
            
            return {
                'answer': answer,
                'sources': sources,
                'chunks_used': len(chunks)
            }
            
        except Exception as e:
            print(f"Error generating response: {e}")
            return {
                'answer': f'Cevap oluşturulurken bir hata oluştu: {str(e)}',
                'sources': []
            }
    
    def query_with_history(
        self,
        question: str,
        k: int = TOP_K_RETRIEVAL,
        filter_source: Optional[str] = None
    ) -> Dict[str, Any]:
        """
        Process a query with conversation history.
        
        Args:
            question: The user's question
            k: Number of chunks to retrieve
            filter_source: Optional source filename to filter by
            
        Returns:
            Dictionary with answer and sources
        """
        if not self.vector_store:
            return {
                'answer': 'Vektör veritabanı bulunamadı. Lütfen önce belge yükleyin.',
                'sources': []
            }
        
        # Retrieve relevant chunks
        chunks = self.retrieve_relevant_chunks(question, k=k, filter_source=filter_source)
        
        if not chunks:
            return {
                'answer': 'Bu bilgi yüklenen ders notlarında bulunmamaktadır.',
                'sources': []
            }
        
        # Format context with sources
        context = self.format_context_with_sources(chunks)
        
        # Escape curly braces to avoid LangChain template variable issues
        context = context.replace('{', '{{').replace('}', '}}')
        
        # Truncate context if too long
        if len(context) > MAX_CONTEXT_LENGTH:
            context = context[:MAX_CONTEXT_LENGTH] + "..."
        
        # Create prompt with history
        prompt = ChatPromptTemplate.from_messages([
            ("system", QA_SYSTEM_PROMPT),
            MessagesPlaceholder(variable_name="history"),
            ("human", "Bağlam:\n{context}\n\nSoru: {question}")
        ])
        
        # Create chain
        chain = prompt | self.llm
        
        # Generate response
        try:
            response = chain.invoke({
                'history': self.conversation_history,
                'context': context,
                'question': question
            })
            answer = response.content
            
            # Add to conversation history
            self.conversation_history.append(HumanMessage(content=question))
            self.conversation_history.append(AIMessage(content=answer))
            
            # Prepare sources for display
            sources = []
            for chunk in chunks:
                sources.append({
                    'content': chunk['content'][:300] + '...' if len(chunk['content']) > 300 else chunk['content'],
                    'source': chunk['metadata'].get('source', 'Unknown'),
                    'page': chunk['metadata'].get('page', '?'),
                    'score': chunk['score']
                })
            
            return {
                'answer': answer,
                'sources': sources,
                'chunks_used': len(chunks)
            }
            
        except Exception as e:
            print(f"Error generating response: {e}")
            return {
                'answer': f'Cevap oluşturulurken bir hata oluştu: {str(e)}',
                'sources': []
            }
    
    def clear_history(self):
        """Clear conversation history."""
        self.conversation_history = []
    
    def get_conversation_history(self) -> List[Dict[str, str]]:
        """
        Get conversation history.
        
        Returns:
            List of conversation messages
        """
        history = []
        for msg in self.conversation_history:
            if isinstance(msg, HumanMessage):
                history.append({'role': 'user', 'content': msg.content})
            elif isinstance(msg, AIMessage):
                history.append({'role': 'assistant', 'content': msg.content})
        return history


def test_rag_engine():
    """Test the RAG engine."""
    print("Testing RAG Engine...")
    
    # Check Ollama connection
    engine = RAGEngine()
    
    if not engine.check_ollama_connection():
        print("ERROR: Ollama is not running. Please start Ollama first.")
        return
    
    if not engine.check_model_available():
        print(f"ERROR: Model {OLLAMA_MODEL} is not available in Ollama.")
        print(f"Please run: ollama pull {OLLAMA_MODEL}")
        return
    
    print("Ollama connection successful!")
    
    # Test query if vector store exists
    if engine.vector_store:
        test_query = "Bu belgelerde ana konular nelerdir?"
        result = engine.query(test_query)
        print(f"\nTest Query: {test_query}")
        print(f"Answer: {result['answer']}")
        print(f"Sources used: {result['chunks_used']}")
    else:
        print("No vector store found. Please ingest documents first.")


if __name__ == "__main__":
    test_rag_engine()
