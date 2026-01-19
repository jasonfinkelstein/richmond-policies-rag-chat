from langchain_openai import OpenAIEmbeddings
from langchain_postgres import PGVector
from app.config import SUPABASE_URI, COLLECTION_NAME

print("Initializing Supabase Vector Store...")
vector_store = None

try:
    embeddings = OpenAIEmbeddings(model="text-embedding-3-small")
    
    vector_store = PGVector(
        embeddings=embeddings,
        collection_name=COLLECTION_NAME,
        connection=SUPABASE_URI,
        use_jsonb=True,
    )
    print("   ✅ Connected to Supabase Vector Store.")
except Exception as e:
    print(f"   ⚠️ Could not connect to Supabase: {e}")
    print("   ⚠️ Running in OFFLINE mode. Retrieval will fail.")
    
    # Create a dummy object that has .similarity_search_with_score to prevent import errors
    class DummyStore:
        def similarity_search_with_score(self, *args, **kwargs):
            return []
            
    vector_store = DummyStore()
