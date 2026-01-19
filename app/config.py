import os
from dotenv import load_dotenv

load_dotenv()

# Check keys
if not os.environ.get("OPENAI_API_KEY"):
    raise ValueError("OPENAI_API_KEY not found in .env")
if not os.environ.get("SUPABASE_URI"):
    raise ValueError("SUPABASE_URI not found in .env")

# Export constants
OPENAI_API_KEY = os.environ.get("OPENAI_API_KEY")
SUPABASE_URI = os.environ.get("SUPABASE_URI")
COLLECTION_NAME = "richmond_policies"
