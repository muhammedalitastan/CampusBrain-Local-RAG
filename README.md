# CampusBrain - Offline Local Study Assistant

🧠 **CampusBrain** is a privacy-focused, offline study assistant built with Next.js, FastAPI, Ollama, and Qwen2.5 that allows students to upload their course PDFs, lecture slides, and past exam documents to interact with them using local LLMs and vector embeddings.

## Features

- 💬 **Q&A Mode**: Interactive chat with source citations from your uploaded documents
- 📝 **Quiz Generator**: Automated multiple-choice and open-ended quiz generation with instant scoring
- 📌 **Smart Summarizer**: Key points extraction, concept definitions, and exam cheat sheets
- 🔒 **100% Offline**: All processing happens locally on your machine
- 🌐 **Multilingual Support**: Optimized for Turkish and English with Qwen2.5 models
- 📚 **Multi-Document Selection**: Select multiple documents for filtering and querying
- 🎨 **Modern UI**: Built with Next.js and Tailwind CSS for a beautiful user experience

## Tech Stack

### Backend
- **LLM Engine**: Ollama (default: `qwen2.5:7b` or `phi3:mini`)
- **Embedding Model**: `nomic-embed-text` (Ollama)
- **Vector Store**: FAISS (persisted locally)
- **PDF Processing**: pypdf
- **RAG Framework**: LangChain
- **API Framework**: FastAPI
- **Python Version**: 3.10+

### Frontend
- **Framework**: Next.js 14 with App Router
- **Styling**: Tailwind CSS
- **Icons**: Lucide React
- **State Management**: React Context API
- **Language**: TypeScript

## Project Structure

```
CampusBrain/
├── backend/                 # Backend modules
│   ├── core/                # Core configuration
│   │   ├── __init__.py
│   │   └── config.py        # Ollama URLs, Model names, Chunk sizes
│   ├── engines/             # RAG engines
│   │   ├── __init__.py
│   │   ├── rag_engine.py    # RAG chains and query handling
│   │   ├── quiz_engine.py   # Quiz generation
│   │   └── summary_engine.py # Document summarization
│   └── utils/               # Utility functions
│       ├── __init__.py
│       └── ingestion.py    # PDF parsing and embedding creation
├── backend-api/             # FastAPI backend
│   └── main.py              # API endpoints
├── frontend-react/          # Next.js frontend
│   ├── app/                 # Next.js app directory
│   │   ├── page.tsx         # Home page
│   │   ├── chat/            # Chat page
│   │   ├── quiz/            # Quiz page
│   │   ├── summary/         # Summary page
│   │   └── documents/       # Documents page
│   ├── components/          # Reusable components
│   │   └── Navigation.tsx   # Navigation bar
│   ├── lib/                 # Utilities
│   │   ├── api.ts           # API client
│   │   └── context.tsx      # App context
│   └── package.json         # Frontend dependencies
├── data/                    # Storage directory
│   ├── uploads/             # Uploaded documents
│   └── db/                  # Local vector database
├── requirements.txt         # Python dependencies
├── .env.example             # Environment variables template
├── .gitignore               # Git ignore file
└── README.md                # This file
```

## Installation

### Prerequisites

1. **Python 3.10 or higher** installed
2. **Node.js 18+ and npm** installed
3. **Ollama** installed and running

### Step 1: Install Ollama

Download and install Ollama from [https://ollama.com](https://ollama.com)

For Windows:
```bash
# Download the installer from https://ollama.com/download/windows
# Or use winget:
winget install Ollama.Ollama
```

For Linux:
```bash
curl -fsSL https://ollama.com/install.sh | sh
```

For macOS:
```bash
brew install ollama
```

### Step 2: Start Ollama

Start the Ollama service:

```bash
ollama serve
```

### Step 3: Pull the Recommended Model

Pull the Qwen2.5 model for strong multilingual support (especially Turkish):

```bash
ollama pull qwen2.5:7b
```

Pull the embedding model:

```bash
ollama pull nomic-embed-text
```

For a lighter alternative:
```bash
ollama pull phi3:mini
```

### Step 4: Clone and Setup the Backend

```bash
# Navigate to the project directory
cd CampusBrain

# Create a virtual environment (recommended)
python -m venv venv

# Activate the virtual environment
# On Windows:
venv\Scripts\activate
# On Linux/macOS:
source venv/bin/activate

# Install Python dependencies
pip install -r requirements.txt
```

### Step 5: Setup the Frontend

```bash
# Navigate to frontend directory
cd frontend-react

# Install Node.js dependencies
npm install
```

### Step 6: Configure Environment (Optional)

Copy the example environment file and customize if needed:

```bash
cp .env.example .env
```

### Step 7: Run the Application

**Terminal 1 - Backend:**
```bash
# Activate virtual environment (if not already activated)
venv\Scripts\activate  # Windows
# or
source venv/bin/activate  # Linux/macOS

# Start the FastAPI backend
cd backend-api
python main.py
```

**Terminal 2 - Frontend:**
```bash
# Navigate to frontend directory
cd frontend-react

# Start the Next.js development server
npm run dev
```

The application will open in your browser at `http://localhost:3000`

## Usage

### 1. Upload Documents

1. Navigate to the "Belgeler" page
2. Click "Dosya Seç" to select one or more PDF files
3. Click "Yükle" to upload and process the documents
4. Wait for processing to complete (this may take a few minutes for large files)

### 2. Q&A Chat

1. Navigate to the "Sohbet" page
2. Select documents from the left sidebar (optional)
3. Type your question in the chat input
4. View the answer with source citations

### 3. Quiz Generator

1. Navigate to the "Sınav" page
2. Select documents from the left sidebar (optional)
3. Enter a topic (optional)
4. Select the number of questions
5. Choose question type: "Çoktan Seçmeli" or "Açık Uçlu"
6. Click "Sınav Oluştur"
7. Answer the questions and submit
8. View your score with detailed explanations

### 4. Smart Summarizer

1. Navigate to the "Özet" page
2. Select documents from the left sidebar (optional)
3. Select a summary type:
   - **Yönetici Özeti**: Quick executive summary
   - **Anahtar Kavramlar**: Key concepts with definitions
   - **Sınav Kopya Kağıdı**: Exam cheat sheet with formulas and important notes
   - **Özel Özet**: Custom summary with your own instructions
4. Optionally specify a topic to focus on
5. Click "Özet Oluştur"

## Configuration

### Environment Variables (Optional)

Create a `.env` file in the project root to customize settings:

```env
# Ollama Configuration
OLLAMA_BASE_URL=http://localhost:11434
OLLAMA_MODEL=qwen2.5:7b
OLLAMA_TIMEOUT=120

# Text Chunking
CHUNK_SIZE=500
CHUNK_OVERLAP=100

# RAG Configuration
TOP_K_RETRIEVAL=10
MAX_CONTEXT_LENGTH=4000
```

### Model Selection

You can change the model in `backend/core/config.py`:
- **qwen2.5:7b**: Best for Turkish and multilingual support (recommended)
- **phi3:mini**: Lightweight model for faster inference

## Troubleshooting

### Ollama Connection Issues

**Problem**: Backend fails to connect to Ollama

**Solution**:
1. Make sure Ollama is running: `ollama serve`
2. Check if Ollama is accessible: `curl http://localhost:11434/api/tags`
3. Verify the Ollama URL in the configuration

### Model Not Available

**Problem**: "Model mevcut değil!"

**Solution**:
```bash
ollama pull qwen2.5:7b
ollama pull nomic-embed-text
```

### PDF Processing Issues

**Problem**: "No text extracted from PDF"

**Solution**:
1. Ensure the PDF is not scanned images (OCR not supported)
2. Check if the PDF is password-protected
3. Try with a different PDF file

### Memory Issues

**Problem**: Application runs slowly or crashes

**Solution**:
1. Use the lightweight model: `phi3:mini`
2. Reduce `CHUNK_SIZE` in config.py
3. Process documents in smaller batches

### Vector Store Issues

**Problem**: "Vektör veritabanı bulunamadı"

**Solution**:
1. Upload and process documents first
2. If issues persist, delete the `data/db` directory and re-upload documents

## Advanced Usage

### Custom System Prompts

You can customize the system prompts in `backend/core/config.py` to change how the LLM behaves:
- `QA_SYSTEM_PROMPT`: For chat responses
- `QUIZ_SYSTEM_PROMPT`: For quiz generation
- `SUMMARY_SYSTEM_PROMPT`: For summarization

### Adjusting Retrieval Parameters

Modify `backend/core/config.py`:
- `CHUNK_SIZE`: Size of text chunks for embedding (default: 500)
- `CHUNK_OVERLAP`: Overlap between chunks (default: 100)
- `TOP_K_RETRIEVAL`: Number of chunks to retrieve (default: 10)

## Performance Tips

1. **First Run**: The first time you upload documents, embedding models will be downloaded
2. **Large Documents**: Processing large PDFs (>100 pages) may take several minutes
3. **RAM Usage**: Ensure you have at least 8GB RAM for smooth operation with qwen2.5:7b
4. **CPU Usage**: Embedding generation is CPU-intensive; expect high CPU usage during document ingestion

## Privacy & Security

- **100% Offline**: All processing happens locally on your machine
- **No Cloud APIs**: No data is sent to external services
- **Local Storage**: All documents and embeddings are stored locally in the `data/` directory
- **No Telemetry**: No usage data or analytics are collected
- **API Security**: Rate limiting (60 requests/minute) and optional API key authentication
- **File Validation**: Filename sanitization and PDF-only upload restrictions
- **CORS Protection**: Restricted to localhost by default, configurable for production

## License

This project is provided as-is for educational purposes.

## Contributing

Feel free to submit issues, fork the repository, and create pull requests for any improvements.

## Support

For issues or questions:
1. Check the Troubleshooting section
2. Review the Ollama documentation: https://ollama.com/docs
3. Check Next.js documentation: https://nextjs.org/docs

---

**Happy Studying! 📚**
