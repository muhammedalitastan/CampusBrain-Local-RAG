"""
CampusBrain Quiz Engine Module
Handles quiz generation from course materials.
"""

import os
import re
import json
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
    QUIZ_SYSTEM_PROMPT,
    DB_DIR,
    MAX_CONTEXT_LENGTH
)


class QuizEngine:
    """Handles quiz generation from course materials."""
    
    def __init__(
        self,
        model_name: str = OLLAMA_MODEL,
        embedding_model_name: str = "nomic-embed-text"
    ):
        """
        Initialize the quiz engine.
        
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
            temperature=0.5,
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
            topic: The topic to generate questions about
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
        Format retrieved chunks for quiz generation.
        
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
    
    def generate_quiz(
        self,
        topic: str,
        num_questions: int = 5,
        question_type: str = "multiple_choice",
        filter_source: Optional[str] = None
    ) -> Dict[str, Any]:
        """
        Generate a quiz from course materials.
        
        Args:
            topic: The topic to generate questions about
            num_questions: Number of questions to generate
            question_type: Type of questions ('multiple_choice' or 'open_ended')
            filter_source: Optional source filename to filter by
            
        Returns:
            Dictionary with quiz questions and metadata
        """
        if not self.vector_store:
            return {
                'success': False,
                'error': 'Vektör veritabanı bulunamadı. Lütfen önce belge yükleyin.',
                'questions': []
            }
        
        # Retrieve relevant chunks
        chunks = self.retrieve_relevant_chunks(topic, k=TOP_K_RETRIEVAL * 2, filter_source=filter_source)
        
        if not chunks:
            return {
                'success': False,
                'error': 'Bu konu hakkında ilgili içerik bulunamadı.',
                'questions': []
            }
        
        # Format context
        context = self.format_context(chunks)
        
        # Truncate context if too long
        if len(context) > MAX_CONTEXT_LENGTH:
            context = context[:MAX_CONTEXT_LENGTH] + "..."
        
        # Create prompt (no template variables to avoid escaping issues)
        user_prompt = f"Konu: {topic}\nSoru Sayısı: {num_questions}\nSoru Tipi: {question_type}\n\nBağlam:\n{context}\n\nYukarıdaki bağlamı kullanarak {num_questions} adet {question_type} sorusu üret.\nSorular JSON formatında olmalı."
        
        # Generate quiz directly without template
        try:
            messages = [
                {"role": "system", "content": QUIZ_SYSTEM_PROMPT},
                {"role": "user", "content": user_prompt}
            ]
            response = self.llm.invoke(messages)
            response_text = response.content
            print(f"Quiz response: {response_text}")
            
            # Extract JSON from response
            questions = self._extract_json_questions(response_text)
            print(f"Extracted questions: {questions}")
            
            if not questions:
                # Fallback: try to parse the entire response as JSON
                try:
                    questions = json.loads(response_text)
                    if not isinstance(questions, list):
                        questions = [questions]
                except Exception as e:
                    print(f"JSON parsing failed: {e}")
                    return {
                        'success': False,
                        'error': 'Sorular JSON formatında oluşturulamadı.',
                        'raw_response': response_text,
                        'questions': []
                    }
            
            # Ensure we have the requested number of questions
            questions = questions[:num_questions]
            
            # Add metadata to each question
            for i, q in enumerate(questions):
                q['id'] = i + 1
                if 'type' not in q:
                    q['type'] = question_type
            
            return {
                'success': True,
                'topic': topic,
                'question_type': question_type,
                'num_questions': len(questions),
                'questions': questions,
                'chunks_used': len(chunks)
            }
            
        except Exception as e:
            print(f"Error generating quiz: {e}")
            return {
                'success': False,
                'error': f'Sınav oluşturulurken bir hata oluştu: {str(e)}',
                'questions': []
            }
    
    def _extract_json_questions(self, text: str) -> List[Dict[str, Any]]:
        """
        Extract JSON array from text response.
        
        Args:
            text: Response text from LLM
            
        Returns:
            List of question dictionaries
        """
        # Try to find JSON array in the text
        json_pattern = r'\[\s*\{.*?\}\s*\]'
        matches = re.findall(json_pattern, text, re.DOTALL)
        
        for match in matches:
            try:
                questions = json.loads(match)
                if isinstance(questions, list):
                    return questions
            except:
                continue
        
        # Try to find single JSON object
        json_pattern_single = r'\{.*\}'
        matches = re.findall(json_pattern_single, text, re.DOTALL)
        
        for match in matches:
            try:
                question = json.loads(match)
                if isinstance(question, dict):
                    return [question]
            except:
                continue
        
        return []
    
    def grade_quiz(
        self,
        questions: List[Dict[str, Any]],
        user_answers: List[str]
    ) -> Dict[str, Any]:
        """
        Grade a quiz submission.

        Args:
            questions: List of question dictionaries
            user_answers: List of user answers

        Returns:
            Dictionary with grading results
        """
        if len(questions) != len(user_answers):
            return {
                'success': False,
                'error': 'Soru sayısı ile cevap sayısı eşleşmiyor.',
                'results': []
            }

        results = []
        correct_count = 0

        for i, (question, user_answer) in enumerate(zip(questions, user_answers)):
            correct_answer = question.get('correct_answer', '').strip().upper()
            user_answer_clean = user_answer.strip().upper()

            # Debug logging
            print(f"Question {i+1}:")
            print(f"  Correct answer: '{correct_answer}'")
            print(f"  User answer: '{user_answer_clean}'")

            # For multiple choice questions, check if user selected the correct option
            if question.get('type') == 'multiple_choice' and 'options' in question:
                # Extract the option letter from correct_answer (e.g., "A", "B", "C", "D")
                correct_option = correct_answer[0] if correct_answer else ''
                user_option = user_answer_clean[0] if user_answer_clean else ''

                # Also check if the full option text matches
                options = question.get('options', [])
                correct_option_text = None
                for opt in options:
                    if opt.strip().upper().startswith(correct_option):
                        correct_option_text = opt.strip()
                        break

                print(f"  Correct option: '{correct_option}'")
                print(f"  User option: '{user_option}'")
                print(f"  Correct option text: '{correct_option_text}'")

                # Check by letter first
                is_correct = correct_option == user_option

                # If letter match fails, try to match by option text
                if not is_correct and correct_option_text:
                    is_correct = user_answer_clean == correct_option_text.upper()

                print(f"  Is correct: {is_correct}")
            else:
                # For open-ended questions, use more flexible comparison
                is_correct = self._compare_answers(correct_answer, user_answer_clean)
                print(f"  Is correct (open-ended): {is_correct}")

            if is_correct:
                correct_count += 1

            results.append({
                'question_id': question.get('id', i + 1),
                'question': question.get('question', ''),
                'user_answer': user_answer,
                'correct_answer': question.get('correct_answer', ''),
                'is_correct': is_correct,
                'explanation': question.get('explanation', '')
            })

        score = (correct_count / len(questions)) * 100 if questions else 0

        return {
            'success': True,
            'total_questions': len(questions),
            'correct_answers': correct_count,
            'score': score,
            'results': results
        }

    def _compare_answers(self, correct: str, user: str) -> bool:
        """
        Compare answers with flexible matching.

        Args:
            correct: Correct answer
            user: User's answer

        Returns:
            True if answers match, False otherwise
        """
        # Remove punctuation and extra whitespace
        import string
        correct_clean = correct.translate(str.maketrans('', '', string.punctuation)).strip()
        user_clean = user.translate(str.maketrans('', '', string.punctuation)).strip()

        # Check exact match first
        if correct_clean == user_clean:
            return True

        # Check if user's answer contains the correct answer (for longer answers)
        if len(user_clean) > len(correct_clean):
            return correct_clean in user_clean

        # Check if correct answer contains user's answer (for shorter answers)
        if len(correct_clean) > len(user_clean):
            return user_clean in correct_clean

        return False


def test_quiz_engine():
    """Test the quiz engine."""
    print("Testing Quiz Engine...")
    
    engine = QuizEngine()
    
    if not engine.vector_store:
        print("No vector store found. Please ingest documents first.")
        return
    
    # Test quiz generation
    test_topic = "ana kavramlar"
    result = engine.generate_quiz(test_topic, num_questions=3, question_type="multiple_choice")
    
    print(f"\nTest Topic: {test_topic}")
    print(f"Success: {result['success']}")
    
    if result['success']:
        print(f"Generated {result['num_questions']} questions:")
        for q in result['questions']:
            print(f"\nQ{q['id']}: {q['question']}")
            if 'options' in q:
                for opt in q['options']:
                    print(f"  {opt}")
            print(f"  Correct: {q['correct_answer']}")
    else:
        print(f"Error: {result.get('error', 'Unknown error')}")


if __name__ == "__main__":
    test_quiz_engine()
