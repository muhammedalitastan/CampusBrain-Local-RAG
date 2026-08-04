"""
CampusBrain Document Ingestion Module
Handles PDF parsing, text chunking, and embedding creation for RAG.
"""

import os
from pathlib import Path
from typing import List, Dict, Any
import hashlib
import pickle

from langchain.text_splitter import RecursiveCharacterTextSplitter
from langchain.schema import Document
from langchain_community.vectorstores import FAISS
from langchain_ollama import OllamaEmbeddings
from pypdf import PdfReader
import fitz  # PyMuPDF
import pdfplumber

from backend.core.config import (
    UPLOAD_DIR,
    DB_DIR,
    CHUNK_SIZE,
    CHUNK_OVERLAP,
    OLLAMA_BASE_URL
)


class DocumentIngestion:
    """Handles document ingestion, chunking, and embedding creation."""
    
    def __init__(self, embedding_model_name: str = "nomic-embed-text"):
        """
        Initialize the document ingestion pipeline.
        
        Args:
            embedding_model_name: Name of the Ollama embedding model to use
        """
        self.embedding_model_name = embedding_model_name
        self.embeddings = self._initialize_embeddings()
        self.text_splitter = RecursiveCharacterTextSplitter(
            chunk_size=CHUNK_SIZE,
            chunk_overlap=CHUNK_OVERLAP,
            length_function=len,
            separators=["\n\n", "\n", ". ", " ", ""]
        )
        
    def _initialize_embeddings(self):
        """Initialize the Ollama embeddings model."""
        print(f"Loading embedding model: {self.embedding_model_name} (Ollama)")
        embeddings = OllamaEmbeddings(
            base_url=OLLAMA_BASE_URL,
            model=self.embedding_model_name
        )
        return embeddings
    
    def extract_text_from_pdf_pypdf(self, pdf_path: Path) -> List[Dict[str, Any]]:
        """
        Extract text from PDF using pypdf.
        
        Args:
            pdf_path: Path to the PDF file
            
        Returns:
            List of dictionaries containing text and metadata
        """
        pages_text = []
        try:
            reader = PdfReader(str(pdf_path))
            for page_num, page in enumerate(reader.pages, start=1):
                text = page.extract_text()
                if text.strip():
                    pages_text.append({
                        'text': text,
                        'page': page_num,
                        'source': pdf_path.name
                    })
        except Exception as e:
            print(f"Error extracting text with pypdf from {pdf_path}: {e}")
        return pages_text
    
    def extract_text_from_pdf_fitz(self, pdf_path: Path) -> List[Dict[str, Any]]:
        """
        Extract text from PDF using PyMuPDF (fitz).
        
        Args:
            pdf_path: Path to the PDF file
            
        Returns:
            List of dictionaries containing text and metadata
        """
        pages_text = []
        try:
            doc = fitz.open(str(pdf_path))
            for page_num in range(len(doc)):
                page = doc[page_num]
                text = page.get_text()
                if text.strip():
                    pages_text.append({
                        'text': text,
                        'page': page_num + 1,
                        'source': pdf_path.name
                    })
            doc.close()
        except Exception as e:
            print(f"Error extracting text with fitz from {pdf_path}: {e}")
        return pages_text
    
    def extract_text_from_pdf_pdfplumber(self, pdf_path: Path) -> List[Dict[str, Any]]:
        """
        Extract text from PDF using pdfplumber.
        
        Args:
            pdf_path: Path to the PDF file
            
        Returns:
            List of dictionaries containing text and metadata
        """
        pages_text = []
        try:
            with pdfplumber.open(str(pdf_path)) as pdf:
                for page_num, page in enumerate(pdf.pages, start=1):
                    text = page.extract_text()
                    if text and text.strip():
                        pages_text.append({
                            'text': text,
                            'page': page_num,
                            'source': pdf_path.name
                        })
        except Exception as e:
            print(f"Error extracting text with pdfplumber from {pdf_path}: {e}")
        return pages_text
    
    def extract_text_from_pdf(self, pdf_path: Path, method: str = "fitz") -> List[Dict[str, Any]]:
        """
        Extract text from PDF using specified method.
        
        Args:
            pdf_path: Path to the PDF file
            method: Extraction method ('pypdf', 'fitz', or 'pdfplumber')
            
        Returns:
            List of dictionaries containing text and metadata
        """
        if method == "pypdf":
            return self.extract_text_from_pdf_pypdf(pdf_path)
        elif method == "pdfplumber":
            return self.extract_text_from_pdf_pdfplumber(pdf_path)
        else:  # default to fitz (PyMuPDF)
            return self.extract_text_from_pdf_fitz(pdf_path)
    
    def extract_text_from_txt(self, txt_path: Path) -> List[Dict[str, Any]]:
        """
        Extract text from TXT file.
        
        Args:
            txt_path: Path to the TXT file
            
        Returns:
            List of dictionaries containing text and metadata
        """
        try:
            with open(txt_path, 'r', encoding='utf-8') as f:
                text = f.read()
            return [{
                'text': text,
                'page': 1,
                'source': txt_path.name
            }]
        except UnicodeDecodeError:
            # Try with different encoding
            try:
                with open(txt_path, 'r', encoding='latin-1') as f:
                    text = f.read()
                return [{
                    'text': text,
                    'page': 1,
                    'source': txt_path.name
                }]
            except Exception as e:
                print(f"Error reading TXT file {txt_path}: {e}")
                return []
        except Exception as e:
            print(f"Error reading TXT file {txt_path}: {e}")
            return []
    
    def process_document(self, file_path: Path) -> List[Document]:
        """
        Process a document file and return chunked documents.
        
        Args:
            file_path: Path to the document file
            
        Returns:
            List of chunked Document objects
        """
        file_ext = file_path.suffix.lower()
        
        if file_ext == '.pdf':
            pages_text = self.extract_text_from_pdf(file_path)
        elif file_ext == '.txt':
            pages_text = self.extract_text_from_txt(file_path)
        else:
            print(f"Unsupported file type: {file_ext}")
            return []
        
        if not pages_text:
            print(f"No text extracted from {file_path}")
            return []
        
        # Combine all pages into a single text for chunking
        full_text = "\n\n".join([page['text'] for page in pages_text])
        
        # Create Document object
        doc = Document(
            page_content=full_text,
            metadata={
                'source': file_path.name,
                'total_pages': len(pages_text)
            }
        )
        
        # Split into chunks
        chunks = self.text_splitter.split_documents([doc])
        
        # Add page information to chunk metadata
        for i, chunk in enumerate(chunks):
            chunk.metadata['chunk_id'] = i
            # Estimate which page this chunk belongs to based on character position
            char_position = chunk.metadata.get('loc', 0)
            estimated_page = min(len(pages_text), max(1, char_position // (len(full_text) // len(pages_text)) + 1))
            chunk.metadata['page'] = estimated_page
        
        print(f"Processed {file_path.name}: {len(chunks)} chunks created")
        return chunks
    
    def create_vector_store(self, documents: List[Document]) -> FAISS:
        """
        Create or update the vector store with documents.
        
        Args:
            documents: List of Document objects to add
            
        Returns:
            FAISS vector store instance
        """
        if not documents:
            print("No documents to add to vector store")
            return None
        
        # Create or load existing vector store
        DB_DIR.mkdir(parents=True, exist_ok=True)
        faiss_path = DB_DIR / "faiss_index"
        
        try:
            # Try to load existing vector store
            vector_store = FAISS.load_local(str(faiss_path), self.embeddings, allow_dangerous_deserialization=True)
            # Add new documents
            vector_store.add_documents(documents)
            print(f"Added {len(documents)} documents to existing vector store")
        except:
            # Create new vector store
            vector_store = FAISS.from_documents(
                documents=documents,
                embedding=self.embeddings
            )
            print(f"Created new vector store with {len(documents)} documents")
        
        # Save vector store
        vector_store.save_local(str(faiss_path))
        print(f"Saved vector store to {faiss_path}")
        
        return vector_store
    
    def load_vector_store(self) -> FAISS:
        """
        Load existing vector store.
        
        Returns:
            FAISS vector store instance or None if not found
        """
        faiss_path = DB_DIR / "faiss_index"
        if not faiss_path.exists():
            print("No existing vector store found")
            return None
        
        try:
            vector_store = FAISS.load_local(str(faiss_path), self.embeddings, allow_dangerous_deserialization=True)
            print("Loaded existing vector store")
            return vector_store
        except Exception as e:
            print(f"Error loading vector store: {e}")
            return None
    
    def get_document_sources(self) -> List[str]:
        """
        Get list of unique document sources in the vector store.
        
        Returns:
            List of unique source filenames
        """
        vector_store = self.load_vector_store()
        if not vector_store:
            return []
        
        try:
            # Get all documents and extract unique sources
            sources = set()
            # FAISS stores documents in docstore
            if hasattr(vector_store, 'docstore') and vector_store.docstore:
                for doc_id in vector_store.docstore._dict:
                    doc = vector_store.docstore._dict[doc_id]
                    if hasattr(doc, 'metadata') and 'source' in doc.metadata:
                        sources.add(doc.metadata['source'])
            return sorted(list(sources))
        except Exception as e:
            print(f"Error getting document sources: {e}")
            return []
    
    def delete_vector_store(self):
        """Delete the entire vector store."""
        import shutil
        faiss_path = DB_DIR / "faiss_index"
        if faiss_path.exists():
            shutil.rmtree(faiss_path)
            print("Vector store deleted")
        else:
            print("No vector store to delete")

    def delete_document(self, document_name: str):
        """
        Delete a specific document from the vector store.

        Args:
            document_name: Name of the document to delete
        """
        vector_store = self.load_vector_store()
        if not vector_store:
            print("No vector store found")
            return False

        try:
            # Filter out documents with the specified source
            if hasattr(vector_store, 'docstore') and vector_store.docstore:
                doc_ids_to_delete = []
                for doc_id in vector_store.docstore._dict:
                    doc = vector_store.docstore._dict[doc_id]
                    if hasattr(doc, 'metadata') and 'source' in doc.metadata:
                        if doc.metadata['source'] == document_name:
                            doc_ids_to_delete.append(doc_id)

                if doc_ids_to_delete:
                    # Delete documents from docstore
                    for doc_id in doc_ids_to_delete:
                        del vector_store.docstore._dict[doc_id]

                    # Rebuild index without deleted documents
                    remaining_docs = []
                    for doc_id in vector_store.docstore._dict:
                        doc = vector_store.docstore._dict[doc_id]
                        remaining_docs.append(doc)

                    if remaining_docs:
                        # Create new vector store with remaining documents
                        new_vector_store = FAISS.from_documents(
                            documents=remaining_docs,
                            embedding=self.embeddings
                        )
                        # Save new vector store
                        faiss_path = DB_DIR / "faiss_index"
                        new_vector_store.save_local(str(faiss_path))
                        print(f"Deleted document {document_name} and rebuilt vector store")
                    else:
                        # No documents left, delete entire vector store
                        self.delete_vector_store()
                        print(f"Deleted document {document_name} and removed empty vector store")
                    return True
                else:
                    print(f"Document {document_name} not found in vector store")
                    return False
        except Exception as e:
            print(f"Error deleting document {document_name}: {e}")
            return False


def ingest_uploaded_files(uploaded_files) -> Dict[str, Any]:
    """
    Ingest uploaded files into the vector store.
    
    Args:
        uploaded_files: List of uploaded file objects from Streamlit
        
    Returns:
        Dictionary with ingestion results
    """
    ingestion = DocumentIngestion()
    results = {
        'success': 0,
        'failed': 0,
        'total_chunks': 0,
        'errors': []
    }
    
    for uploaded_file in uploaded_files:
        try:
            # Handle both UploadFile objects and file paths (strings)
            if isinstance(uploaded_file, str):
                # File path provided (already saved)
                file_path = Path(uploaded_file)
                file_name = file_path.name
            else:
                # UploadFile object provided (needs to be saved)
                file_path = UPLOAD_DIR / uploaded_file.name
                with open(file_path, 'wb') as f:
                    f.write(uploaded_file.getbuffer())
                file_name = uploaded_file.name
            
            # Process document
            chunks = ingestion.process_document(file_path)
            
            if chunks:
                # Add to vector store
                ingestion.create_vector_store(chunks)
                results['success'] += 1
                results['total_chunks'] += len(chunks)
            else:
                results['failed'] += 1
                results['errors'].append(f"No text extracted from {file_name}")
                
        except Exception as e:
            file_name = uploaded_file.name if not isinstance(uploaded_file, str) else Path(uploaded_file).name
            results['failed'] += 1
            results['errors'].append(f"{file_name}: {str(e)}")
            print(f"Error processing {file_name}: {e}")
    
    return results


if __name__ == "__main__":
    # Test ingestion
    ingestion = DocumentIngestion()
    
    # Test with a sample PDF if available
    test_files = list(UPLOAD_DIR.glob("*.pdf"))
    if test_files:
        print(f"Testing with {test_files[0]}")
        chunks = ingestion.process_document(test_files[0])
        print(f"Created {len(chunks)} chunks")
        
        if chunks:
            vector_store = ingestion.create_vector_store(chunks)
            print(f"Vector store created at {CHROMA_PERSIST_DIR}")
    else:
        print("No PDF files found in upload directory for testing")
