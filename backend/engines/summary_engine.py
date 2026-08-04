"""
CampusBrain Summary Engine Module
Handles document summarization.
"""

import os
from pathlib import Path
from typing import List, Dict, Any, Optional

from langchain_community.vectorstores import FAISS
from langchain_ollama import ChatOllama, OllamaEmbeddings
from langchain.prompts import ChatPromptTemplate
from langchain.schema import Document

from backend.core.config import (
    OLLAMA_BASE_URL,
    OLLAMA_MODEL,
    OLLAMA_TIMEOUT,
    TOP_K_RETRIEVAL,
    SUMMARY_SYSTEM_PROMPT,
    DB_DIR,
    MAX_CONTEXT_LENGTH
)


class SummaryEngine:
    """Handles document summarization from course materials."""
    
    def __init__(
        self,
        model_name: str = OLLAMA_MODEL,
        embedding_model_name: str = "nomic-embed-text"
    ):
        """
        Initialize the summary engine.
        
        Args:
            model_name: Ollama model name
            embedding_model_name: Ollama embedding model name
        """
        self.model_name = model_name
        self.embedding_model_name = embedding_model_name
        self.embeddings = self._initialize_embeddings()
        self.llm = self._initialize_llm()
        self.vector_store = self._load_vector_store()
        
    def _initialize_embeddings(self):
        """Initialize the Ollama embeddings model."""
        embeddings = OllamaEmbeddings(
            base_url=OLLAMA_BASE_URL,
            model=self.embedding_model_name
        )
        return embeddings
    
    def _initialize_llm(self):
        """Initialize the Ollama LLM."""
        llm = ChatOllama(
            base_url=OLLAMA_BASE_URL,
            model=self.model_name,
            temperature=0.4,
            timeout=OLLAMA_TIMEOUT
        )
        return llm
    
    def _load_vector_store(self) -> Optional[FAISS]:
        """Load the existing vector store."""
        faiss_path = DB_DIR / "faiss_index"
        try:
            vector_store = FAISS.load_local(str(faiss_path), self.embeddings, allow_dangerous_deserialization=True)
            return vector_store
        except Exception as e:
            print(f"Error loading vector store: {e}")
            return None
    
    def retrieve_relevant_chunks(
        self,
        topic: str,
        k: int = TOP_K_RETRIEVAL,
        filter_source: Optional[str] = None
    ) -> List[Dict[str, Any]]:
        """
        Retrieve relevant document chunks for a topic.
        
        Args:
            topic: The topic to summarize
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
                query=topic,
                k=k
            )
            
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
            
            return chunks
            
        except Exception as e:
            print(f"Error retrieving chunks: {e}")
            return []
    
    def format_context(self, chunks: List[Dict[str, Any]]) -> str:
        """
        Format retrieved chunks for summarization.
        
        Args:
            chunks: List of retrieved chunks
            
        Returns:
            Formatted context string
        """
        context_parts = []
        for chunk in chunks:
            metadata = chunk['metadata']
            source = metadata.get('source', 'Unknown')
            page = metadata.get('page', '?')
            
            formatted_chunk = f"[{source}, Sayfa: {page}]\n{chunk['content']}"
            context_parts.append(formatted_chunk)
        
        return "\n\n---\n\n".join(context_parts)
    
    def generate_executive_summary(
        self,
        topic: str = "",
        num_points: int = 10,
        filter_source: Optional[str] = None
    ) -> Dict[str, Any]:
        """
        Generate an executive summary with key points.
        
        Args:
            topic: Optional topic to focus on
            num_points: Number of key points to include
            filter_source: Optional source filename to filter by
            
        Returns:
            Dictionary with summary and metadata
        """
        if not self.vector_store:
            return {
                'success': False,
                'error': 'Vektör veritabanı bulunamadı. Lütfen önce belge yükleyin.',
                'summary': ''
            }
        
        # Retrieve relevant chunks
        query = topic if topic else "ana konular ve özet"
        chunks = self.retrieve_relevant_chunks(query, k=TOP_K_RETRIEVAL * 3, filter_source=filter_source)
        
        if not chunks:
            return {
                'success': False,
                'error': 'İlgili içerik bulunamadı.',
                'summary': ''
            }
        
        # Format context
        context = self.format_context(chunks)
        
        # Truncate context if too long
        if len(context) > MAX_CONTEXT_LENGTH:
            context = context[:MAX_CONTEXT_LENGTH] + "..."
        
        # Create prompt for executive summary (no template variables to avoid escaping issues)
        user_prompt = f"Aşağıdaki ders notlarından {num_points} maddelik bir yönetici özeti oluştur.\nHer madde önemli bir ana fikir veya kavramı içermeli.\n\nÖzet formatı:\n1. [Ana fikir/kavram]: Kısa açıklama\n2. [Ana fikir/kavram]: Kısa açıklama\n...\n\nBağlam:\n{context}"
        
        # Generate summary directly without template
        try:
            messages = [
                {"role": "system", "content": SUMMARY_SYSTEM_PROMPT},
                {"role": "user", "content": user_prompt}
            ]
            response = self.llm.invoke(messages)
            summary = response.content
            
            return {
                'success': True,
                'summary_type': 'executive_summary',
                'topic': topic if topic else 'Genel Özet',
                'num_points': num_points,
                'summary': summary,
                'chunks_used': len(chunks)
            }
            
        except Exception as e:
            print(f"Error generating summary: {e}")
            return {
                'success': False,
                'error': f'Özet oluşturulurken bir hata oluştu: {str(e)}',
                'summary': ''
            }
    
    def generate_key_concepts(
        self,
        topic: str = "",
        filter_source: Optional[str] = None
    ) -> Dict[str, Any]:
        """
        Generate a summary focused on key concepts and definitions.
        
        Args:
            topic: Optional topic to focus on
            filter_source: Optional source filename to filter by
            
        Returns:
            Dictionary with summary and metadata
        """
        if not self.vector_store:
            return {
                'success': False,
                'error': 'Vektör veritabanı bulunamadı. Lütfen önce belge yükleyin.',
                'summary': ''
            }
        
        # Retrieve relevant chunks
        query = topic if topic else "anahtar kavramlar tanımlar"
        chunks = self.retrieve_relevant_chunks(query, k=TOP_K_RETRIEVAL * 3, filter_source=filter_source)
        
        if not chunks:
            return {
                'success': False,
                'error': 'İlgili içerik bulunamadı.',
                'summary': ''
            }
        
        # Format context
        context = self.format_context(chunks)
        
        # Escape curly braces in context to avoid LangChain template variable issues
        context = context.replace('{', '{{').replace('}', '}}')
        
        # Truncate context if too long
        if len(context) > MAX_CONTEXT_LENGTH:
            context = context[:MAX_CONTEXT_LENGTH] + "..."
        
        # Create prompt for key concepts
        user_prompt = f"""Aşağıdaki ders notlarından anahtar kavramları ve tanımları çıkar.
Her kavram için net bir tanım sağla.

Format:
**Kavram Adı**: Tanım ve açıklama

Bağlam:
{context}"""
        
        prompt = ChatPromptTemplate.from_messages([
            ("system", SUMMARY_SYSTEM_PROMPT),
            ("human", user_prompt)
        ])
        
        # Generate summary
        try:
            chain = prompt | self.llm
            response = chain.invoke({})
            summary = response.content
            
            return {
                'success': True,
                'summary_type': 'key_concepts',
                'topic': topic if topic else 'Anahtar Kavramlar',
                'summary': summary,
                'chunks_used': len(chunks)
            }
            
        except Exception as e:
            print(f"Error generating summary: {e}")
            return {
                'success': False,
                'error': f'Özet oluşturulurken bir hata oluştu: {str(e)}',
                'summary': ''
            }
    
    def generate_exam_cheat_sheet(
        self,
        topic: str = "",
        filter_source: Optional[str] = None
    ) -> Dict[str, Any]:
        """
        Generate an exam cheat sheet with formulas, key points, and important notes.
        
        Args:
            topic: Optional topic to focus on
            filter_source: Optional source filename to filter by
            
        Returns:
            Dictionary with summary and metadata
        """
        if not self.vector_store:
            return {
                'success': False,
                'error': 'Vektör veritabanı bulunamadı. Lütfen önce belge yükleyin.',
                'summary': ''
            }
        
        # Retrieve relevant chunks
        query = topic if topic else "sınav önemli noktalar formüller"
        chunks = self.retrieve_relevant_chunks(query, k=TOP_K_RETRIEVAL * 4, filter_source=filter_source)
        
        if not chunks:
            return {
                'success': False,
                'error': 'İlgili içerik bulunamadı.',
                'summary': ''
            }
        
        # Format context
        context = self.format_context(chunks)
        
        # Escape curly braces in context to avoid LangChain template variable issues
        context = context.replace('{', '{{').replace('}', '}}')
        
        # Truncate context if too long
        if len(context) > MAX_CONTEXT_LENGTH:
            context = context[:MAX_CONTEXT_LENGTH] + "..."
        
        # Create prompt for exam cheat sheet
        user_prompt = f"""Aşağıdaki ders notlarından sınav için bir kopya kağıdı (cheat sheet) oluştur.
Şunları içermeli:
- Önemli formüller (varsa)
- Anahtar noktalar
- Sık karıştırılan kavramler
- Önemli tarihler veya rakamlar (varsa)

Format:
📚 **KONU BAŞLIĞI**
- Önemli nokta 1
- Önemli nokta 2

🔢 **FORMÜLLER**
- Formül: Açıklama

⚠️ **DİKKAT EDİLECEKLER**
- Önemli not

Bağlam:
{context}"""
        
        prompt = ChatPromptTemplate.from_messages([
            ("system", SUMMARY_SYSTEM_PROMPT),
            ("human", user_prompt)
        ])
        
        # Generate summary
        try:
            chain = prompt | self.llm
            response = chain.invoke({})
            summary = response.content
            
            return {
                'success': True,
                'summary_type': 'exam_cheat_sheet',
                'topic': topic if topic else 'Sınav Kopya Kağıdı',
                'summary': summary,
                'chunks_used': len(chunks)
            }
            
        except Exception as e:
            print(f"Error generating summary: {e}")
            return {
                'success': False,
                'error': f'Özet oluşturulurken bir hata oluştu: {str(e)}',
                'summary': ''
            }
    
    def generate_custom_summary(
        self,
        topic: str,
        summary_instructions: str,
        filter_source: Optional[str] = None
    ) -> Dict[str, Any]:
        """
        Generate a custom summary with specific instructions.
        
        Args:
            topic: The topic to summarize
            summary_instructions: Custom instructions for the summary
            filter_source: Optional source filename to filter by
            
        Returns:
            Dictionary with summary and metadata
        """
        if not self.vector_store:
            return {
                'success': False,
                'error': 'Vektör veritabanı bulunamadı. Lütfen önce belge yükleyin.',
                'summary': ''
            }
        
        # Retrieve relevant chunks
        chunks = self.retrieve_relevant_chunks(topic, k=TOP_K_RETRIEVAL * 3, filter_source=filter_source)
        
        if not chunks:
            return {
                'success': False,
                'error': 'İlgili içerik bulunamadı.',
                'summary': ''
            }
        
        # Format context
        context = self.format_context(chunks)
        
        # Escape curly braces in context to avoid LangChain template variable issues
        context = context.replace('{', '{{').replace('}', '}}')
        
        # Truncate context if too long
        if len(context) > MAX_CONTEXT_LENGTH:
            context = context[:MAX_CONTEXT_LENGTH] + "..."
        
        # Create prompt with custom instructions
        user_prompt = f"""Konu: {topic}

Özel Talimatlar:
{summary_instructions}

Bağlam:
{context}"""
        
        prompt = ChatPromptTemplate.from_messages([
            ("system", SUMMARY_SYSTEM_PROMPT),
            ("human", user_prompt)
        ])
        
        # Generate summary
        try:
            chain = prompt | self.llm
            response = chain.invoke({})
            summary = response.content
            
            return {
                'success': True,
                'summary_type': 'custom',
                'topic': topic,
                'summary': summary,
                'chunks_used': len(chunks)
            }
            
        except Exception as e:
            print(f"Error generating summary: {e}")
            return {
                'success': False,
                'error': f'Özet oluşturulurken bir hata oluştu: {str(e)}',
                'summary': ''
            }


def test_summary_engine():
    """Test the summary engine."""
    print("Testing Summary Engine...")
    
    engine = SummaryEngine()
    
    if not engine.vector_store:
        print("No vector store found. Please ingest documents first.")
        return
    
    # Test executive summary
    result = engine.generate_executive_summary(num_points=5)
    
    print(f"\nExecutive Summary Test:")
    print(f"Success: {result['success']}")
    
    if result['success']:
        print(f"\nSummary:\n{result['summary']}")
    else:
        print(f"Error: {result.get('error', 'Unknown error')}")


if __name__ == "__main__":
    test_summary_engine()
