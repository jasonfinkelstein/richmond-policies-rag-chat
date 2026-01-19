import os
import logging
from typing import List, Optional

from langchain_community.document_loaders import TextLoader
from langchain_text_splitters import RecursiveCharacterTextSplitter
from langchain_core.documents import Document

from app.db import vector_store
from app.config import COLLECTION_NAME

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

class DocumentIngester:
    def __init__(self, source_dir: str = "files"):
        self.source_dir = source_dir
        self.text_splitter = RecursiveCharacterTextSplitter(
            chunk_size=1000,
            chunk_overlap=100,
        )

    def load_documents(self) -> List[Document]:
        """Loads text documents from the source directory."""
        if not os.path.exists(self.source_dir):
            logger.error(f"Source directory '{self.source_dir}' not found.")
            return []

        files = [f for f in os.listdir(self.source_dir) if f.endswith(".txt")]
        logger.info(f"Found {len(files)} text files in {self.source_dir}")

        documents = []
        for file_name in files:
            file_path = os.path.join(self.source_dir, file_name)
            try:
                loader = TextLoader(file_path, encoding="utf-8")
                docs = loader.load()
                
                # Add source metadata
                for doc in docs:
                    doc.metadata["source"] = file_name
                    
                documents.extend(docs)
            except Exception as e:
                logger.error(f"Failed to load {file_name}: {e}")

        logger.info(f"Successfully loaded {len(documents)} documents.")
        return documents

    def split_documents(self, documents: List[Document]) -> List[Document]:
        """Splits documents into chunks."""
        if not documents:
            return []
            
        chunks = self.text_splitter.split_documents(documents)
        logger.info(f"Created {len(chunks)} chunks from {len(documents)} documents.")
        return chunks

    def clear_existing_collection(self):
        """Clears the existing vector store collection."""
        try:
            logger.info(f"Attempting to clear collection '{COLLECTION_NAME}'...")
            if hasattr(vector_store, "delete_collection"):
                vector_store.delete_collection()
                logger.info("Collection cleared.")
        except Exception as e:
            # PGVector might raise if collection doesn't exist, which is acceptable on first run
            if "Collection not found" in str(e) or "does not exist" in str(e):
                logger.info(f"Collection '{COLLECTION_NAME}' did not exist, skipping clear.")
            else:
                logger.warning(f"Error while clearing collection: {e}")

    def ingest(self):
        """Main ingestion process."""
        documents = self.load_documents()
        if not documents:
            logger.warning("No documents to ingest.")
            return

        chunks = self.split_documents(documents)
        
        self.clear_existing_collection()
        
        logger.info("Uploading chunks to vector store...")
        try:
            vector_store.add_documents(chunks)
            logger.info("Ingestion complete.")
        except Exception as e:
            logger.error(f"Failed to upload to vector store: {e}")
            logger.error("Ensure the 'vector' extension is enabled in the database.")

if __name__ == "__main__":
    ingester = DocumentIngester()
    ingester.ingest()
