# Richmond Policy RAG Chat

A Retrieval-Augmented Generation (RAG) chatbot designed to answer questions about University of Richmond policies. This application uses an AI agent to search through policy documents, maintain conversation history, and provide accurate, sourced answers.

## Features

*   **RAG Architecture**: Retrieves relevant policy chunks from a vector database to ground AI responses.
*   **AI Agent**: Powered by **LangChain** and **LangGraph**, utilizing OpenAI's `gpt-4o-mini` model.
*   **Persistent Memory**: Chat history and state are persisted in **Supabase** (PostgreSQL) using LangGraph checkpoints.
*   **Document Ingestion**: Automated script to ingest, split, and embed text files into the vector store.
*   ** Modern Frontend**: Responsive web interface built with **React**, **Vite**, and **Tailwind CSS**.
*   **Chat Management**: Auto-generated chat titles and history tracking.

## Tech Stack

*   **Backend**: Python, Flask
*   **AI Framework**: LangChain, LangGraph
*   **Database**: Supabase (PostgreSQL with `pgvector`)
*   **Frontend**: React, TypeScript, Vite, Tailwind CSS
*   **LLM**: OpenAI GPT-4o-mini

## Prerequisites

*   **Python** 3.9+
*   **Node.js** 18+ & **npm**
*   **Supabase Account**: A project with a PostgreSQL database.
*   **OpenAI API Key**: A valid API key with access to GPT models.

## Installation

### 1. Clone the Repository

```bash
git clone <repository-url>
cd richmond-policy-rag-chat
```

### 2. Backend Setup

It is recommended to use a virtual environment.

```bash
# Create virtual environment
python -m venv venv

# Activate virtual environment
# On macOS/Linux:
source venv/bin/activate
# On Windows:
venv\Scripts\activate

# Install dependencies
pip install -r requirements.txt
```

### 3. Environment Configuration

Create a `.env` file in the root directory:

```bash
touch .env
```

Add the following variables to `.env`:

```env
OPENAI_API_KEY=sk-...
SUPABASE_URI=postgresql://postgres:[PASSWORD]@[HOST]:[PORT]/postgres

# Optional: LangSmith Tracing
LANGCHAIN_TRACING_V2=true
LANGCHAIN_API_KEY=lsv2_...
LANGCHAIN_PROJECT=richmond-policy-rag
```

*   **SUPABASE_URI**: Your Supabase connection string (pooler connection recommended). Ensure the `vector` extension is enabled in your Supabase database.
*   **LangSmith**: (Optional) Add these variables to enable tracing and monitoring of your AI agent.

### 4. Frontend Setup

Navigate to the frontend directory and install dependencies:

```bash
cd frontend
npm install
```

## Usage

### 1. Ingest Documents

Place your policy text files (`.txt`) in the `files/` directory. Then run the ingestion script to process and upload them to Supabase:

```bash
python ingest.py
```

This will:
1. Load text files from `files/`.
2. Split them into chunks.
3. Generate embeddings.
4. Store them in the `richmond_policies` collection in Supabase.

### 2. Start the Backend Server

Start the Flask API server:

```bash
python web_server.py
```

The server will start at `http://localhost:5001`.

### 3. Start the Frontend Application

In a new terminal, run the React development server:

```bash
cd frontend
npm run dev
```

The application will typically be available at `http://localhost:5173`.

## Project Structure

```
richmond-policy-rag-chat/
├── app/                 # Backend application logic
│   ├── agent.py         # LangGraph agent configuration
│   ├── config.py        # Environment variables and constants
│   ├── db.py            # Database connection setup
│   ├── memory.py        # Checkpointer and connection pool
│   └── tools.py         # RAG and utility tools
├── files/               # Source text files for ingestion
├── frontend/            # React frontend application
├── ingest.py            # Script for document ingestion
├── main.py              # CLI entry point (optional)
├── web_server.py        # Flask API server
├── requirements.txt     # Python dependencies
└── .env                 # Environment secrets
```

## Database Schema

The application automatically initializes the following tables in Supabase:
*   `chat_threads`: Stores thread metadata (id, title, timestamps).
*   `checkpoints`, `checkpoint_blobs`, `checkpoint_writes`: LangGraph persistence tables.
*   `langchain_pg_collection`, `langchain_pg_embedding`: Vector storage (managed by LangChain).
