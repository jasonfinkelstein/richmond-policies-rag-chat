import psycopg
from psycopg_pool import ConnectionPool
from langgraph.checkpoint.postgres import PostgresSaver
from app.config import SUPABASE_URI

print("Initializing Memory (PostgresSaver)...")

# Initialize checkpointer
checkpointer = None
pool = None

try:
    # First, setup tables using a direct connection with autocommit
    # This is required because 'CREATE INDEX CONCURRENTLY' cannot run in a transaction
    with psycopg.connect(conninfo=SUPABASE_URI, autocommit=True) as conn:
        temp_checkpointer = PostgresSaver(conn)
        temp_checkpointer.setup()
        print("   ✅ Checkpointer tables initialized.")
    
    # Now create the connection pool for actual usage
    pool = ConnectionPool(conninfo=SUPABASE_URI, min_size=1, max_size=10)
    checkpointer = PostgresSaver(pool)
    print("   ✅ Memory checkpointer ready.")
    
except Exception as e:
    print(f"   ⚠️ Could not initialize memory: {e}")
    print("   ⚠️ Running without persistent memory.")
    
    # Create a dummy checkpointer that does nothing
    checkpointer = None
