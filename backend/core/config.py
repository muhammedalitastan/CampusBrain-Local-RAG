"""
CampusBrain Configuration Module
Contains all configuration settings for Ollama, models, and RAG parameters.
"""

import os
from pathlib import Path
from dotenv import load_dotenv

# Load environment variables from .env file if it exists
load_dotenv()

# Base paths - adjusted for backend structure
BASE_DIR = Path(__file__).parent.parent.parent
DATA_DIR = BASE_DIR / "data"
UPLOAD_DIR = DATA_DIR / "uploads"
DB_DIR = DATA_DIR / "db"

# Create directories if they don't exist
UPLOAD_DIR.mkdir(parents=True, exist_ok=True)
DB_DIR.mkdir(parents=True, exist_ok=True)

# Ollama Configuration
OLLAMA_BASE_URL = os.getenv("OLLAMA_BASE_URL", "http://localhost:11434")
OLLAMA_MODEL = os.getenv("OLLAMA_MODEL", "qwen2.5:7b")
OLLAMA_TIMEOUT = int(os.getenv("OLLAMA_TIMEOUT", "120"))

# Alternative lightweight model option
OLLAMA_LIGHTWEIGHT_MODEL = os.getenv("OLLAMA_LIGHTWEIGHT_MODEL", "phi3:mini")

# Embedding Model Configuration
EMBEDDING_MODEL_NAME = os.getenv(
    "EMBEDDING_MODEL_NAME", 
    "sentence-transformers/all-MiniLM-L6-v2"
)
# Alternative Turkish-optimized model
EMBEDDING_MODEL_TURKISH = os.getenv(
    "EMBEDDING_MODEL_TURKISH",
    "BAAI/bge-m3"
)

# Text Chunking Configuration
CHUNK_SIZE = int(os.getenv("CHUNK_SIZE", "400"))
CHUNK_OVERLAP = int(os.getenv("CHUNK_OVERLAP", "80"))

# RAG Configuration
TOP_K_RETRIEVAL = 15
MAX_CONTEXT_LENGTH = 4000

# System Prompts
QA_SYSTEM_PROMPT = """Sen ders notlarına dayalı sorulara yanıt veren bir akademik asistanısın.
Aşağıdaki bağlam parçalarını kullanarak soruyu yanıtla.

KURALLAR:
1. Sağlanan bağlam bilgilerini kullanarak soruyu yanıtla.
2. Bağlamda doğrudan cevap yoksa, bağlamdaki ilgili bilgileri kullanarak mantıklı bir çıkarım yapmaya çalış.
3. Bağlamda hiçbir ilgili bilgi yoksa ve kesin olarak yanıt veremiyorsan: "Bu bilgi yüklenen ders notlarında bulunmamaktadır." diye yanıtla.
4. Yanıtında her zaman kaynak belirt: [Kaynak: dosya_adı.pdf, Sayfa: X]
5. SORUYUN DİLİNDE AYNI DİLDE YANIT VER. Türkçe soruya Türkçe, İngilizce soruya İngilizce yanıtla.
6. Yanıtını mümkün olduğunca net ve yapılandırılmış tut.
7. Bağlamdaki metin farklı dillerde olsa bile, sorunun dilinde yanıtla."""

QUIZ_SYSTEM_PROMPT = """Sen ders notlarından çoktan seçmeli veya açık uçlu sorular üreten bir öğretmen asistanısın.
Aşağıdaki bağlamı kullanarak JSON formatında sorular üret.

JSON FORMATI:
[
  {{
    "question": "Soru metni",
    "type": "multiple_choice" veya "open_ended",
    "options": ["A) Seçenek 1", "B) Seçenek 2", "C) Seçenek 3", "D) Seçenek 4"],
    "correct_answer": "A",
    "explanation": "Açıklama ve ders notlarındaki referans"
  }}
]

KURALLAR:
1. Sadece sağlanan bağlamı kullanarak sorular üret.
2. Sorular bağlamda gerçekten var olan bilgilerden oluşmalı.
3. Her soru için net bir doğru cevap ve açıklama sağla.
4. JSON formatına tam olarak uy.
5. SORULARI TALEP EDİLEN DİLDE ÜRET. Türkçe talep için Türkçe, İngilizce talep için İngilizce sorular üret."""

SUMMARY_SYSTEM_PROMPT = """Sen ders notlarını özetleyen bir akademik asistanısın.
Aşağıdaki bağlamı kullanarak istenen özet türünü oluştur.

KURALLAR:
1. Sadece sağlanan bağlamı kullanarak özetle.
2. Özet mümkün olduğunca yapılandırılmış ve okunabilir olmalı.
3. Anahtar kavramları ve tanımları vurgula.
4. TALEP EDİLEN DİLDE ÖZET ÜRET. Türkçe talep için Türkçe, İngilizce talep için İngilizce özet üret.
5. Bağlamdaki metin farklı dillerde olsa bile, talep edilen dilde yanıtla."""

# ChromaDB Configuration
CHROMA_PERSIST_DIR = DB_DIR / "chroma"
CHROMA_COLLECTION_NAME = "campus_brain_docs"
