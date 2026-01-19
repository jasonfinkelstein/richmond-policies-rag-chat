from flask import Flask, request, jsonify
from flask_cors import CORS
from langchain_core.messages import HumanMessage
import uuid
from datetime import datetime
from app.agent import agent_executor, llm
from app.memory import checkpointer, pool
import psycopg
import logging

# Configure logging
logging.basicConfig(level=logging.INFO, format='%(asctime)s - %(name)s - %(levelname)s - %(message)s')
logger = logging.getLogger(__name__)

app = Flask(__name__)
CORS(app)

# Initialize threads table in Supabase Postgres
def init_threads_table():
    """Initialize threads table in Supabase Postgres"""
    if not pool:
        logging.warning("No database connection - thread storage disabled")
        return
    
    try:
        with pool.connection() as conn:
            with conn.cursor() as cursor:
                cursor.execute('''
                    CREATE TABLE IF NOT EXISTS chat_threads (
                        id TEXT PRIMARY KEY,
                        title TEXT NOT NULL,
                        created_at TIMESTAMP NOT NULL,
                        updated_at TIMESTAMP NOT NULL
                    )
                ''')
                conn.commit()
        logging.info("Thread storage table initialized in Supabase")
    except Exception as e:
        logging.error(f"Could not initialize threads table: {e}")

# Initialize on startup
init_threads_table()

def get_thread(thread_id):
    """Get a single thread from Supabase"""
    if not pool:
        return None
    
    try:
        with pool.connection() as conn:
            with conn.cursor() as cursor:
                cursor.execute(
                    'SELECT id, title, created_at, updated_at FROM chat_threads WHERE id = %s',
                    (thread_id,)
                )
                row = cursor.fetchone()
                if row:
                    return {
                        'id': row[0],
                        'title': row[1],
                        'created_at': row[2].isoformat(),
                        'updated_at': row[3].isoformat()
                    }
    except Exception as e:
        print(f"Error fetching thread: {e}")
    return None

def save_thread(thread_id, title, created_at, updated_at):
    """Save or update a thread in Supabase"""
    if not pool:
        return False
    
    try:
        with pool.connection() as conn:
            with conn.cursor() as cursor:
                cursor.execute('''
                    INSERT INTO chat_threads (id, title, created_at, updated_at)
                    VALUES (%s, %s, %s, %s)
                    ON CONFLICT (id) DO UPDATE SET
                        title = EXCLUDED.title,
                        updated_at = EXCLUDED.updated_at
                ''', (thread_id, title, created_at, updated_at))
                conn.commit()
        return True
    except Exception as e:
        print(f"Error saving thread: {e}")
        return False

@app.route('/api/threads', methods=['GET'])
def get_threads():
    """List all chat threads from Supabase"""
    if not pool:
        return jsonify([])
    
    try:
        with pool.connection() as conn:
            with conn.cursor() as cursor:
                cursor.execute(
                    'SELECT id, title, created_at, updated_at FROM chat_threads ORDER BY updated_at DESC'
                )
                rows = cursor.fetchall()
                
                threads = []
                for row in rows:
                    threads.append({
                        'id': row[0],
                        'title': row[1],
                        'created_at': row[2].isoformat(),
                        'updated_at': row[3].isoformat()
                    })
                
                return jsonify(threads)
    except Exception as e:
        print(f"Error fetching threads: {e}")
        return jsonify([])

@app.route('/api/threads', methods=['POST'])
def create_thread():
    """Create a new chat thread"""
    thread_id = str(uuid.uuid4())
    now = datetime.utcnow().isoformat()
    
    if pool:
        save_thread(thread_id, 'New Chat', now, now)
    
    return jsonify({
        'id': thread_id,
        'title': 'New Chat',
        'created_at': now,
        'updated_at': now
    })

@app.route('/api/threads/<thread_id>', methods=['DELETE'])
def delete_thread(thread_id):
    """Delete a chat thread and its messages"""
    if not pool:
        return jsonify({'error': 'No database connection'}), 500
    
    try:
        with pool.connection() as conn:
            with conn.cursor() as cursor:
                # 1. Delete thread metadata
                cursor.execute('DELETE FROM chat_threads WHERE id = %s', (thread_id,))
                
                # 2. Delete LangGraph checkpoints if tables exist
                # We use internal LangGraph table names (default ones)
                try:
                    cursor.execute('DELETE FROM checkpoints WHERE thread_id = %s', (thread_id,))
                    cursor.execute('DELETE FROM checkpoint_blobs WHERE thread_id = %s', (thread_id,))
                    cursor.execute('DELETE FROM checkpoint_writes WHERE thread_id = %s', (thread_id,))
                except Exception as e:
                    # Ignore if tables don't exist or deletion fails
                    print(f"PostgresSaver cleanup skipped: {e}")
                
                conn.commit()
        
        return jsonify({'success': True})
    except Exception as e:
        print(f"Error deleting thread: {e}")
        return jsonify({'error': str(e)}), 500

@app.route('/api/threads/<thread_id>/messages', methods=['GET'])
def get_messages(thread_id):
    """Get all messages for a thread from PostgresSaver checkpoints"""
    try:
        if not checkpointer:
            return jsonify([])
        
        config = {"configurable": {"thread_id": thread_id}}
        
        # Get checkpoint state from Supabase (via PostgresSaver)
        checkpoint = checkpointer.get(config)
        if not checkpoint or 'channel_values' not in checkpoint:
            return jsonify([])
        
        messages = checkpoint['channel_values'].get('messages', [])
        
        # Convert to JSON-serializable format
        formatted = []
        for msg in messages:
            # Only include human and ai messages to avoid showing tool outputs or system prompts
            if msg.type not in ['human', 'ai']:
                continue
            
            # Skip messages with no content (e.g. AI messages that only contain tool calls)
            if not msg.content or not msg.content.strip():
                continue
                
            formatted.append({
                'role': 'user' if msg.type == 'human' else 'assistant',
                'content': msg.content,
                'timestamp': datetime.utcnow().isoformat()
            })
        
        return jsonify(formatted)
    except Exception as e:
        print(f"Error fetching messages: {e}")
        return jsonify([])

@app.route('/api/chat', methods=['POST'])
def chat():
    """Send a message to a thread"""
    data = request.json
    thread_id = data.get('thread_id')
    message = data.get('message')
    
    if not thread_id or not message:
        return jsonify({'error': 'Missing thread_id or message'}), 400
    
    try:
        # Increased recursion_limit to 20 for reliability with multiple tool calls
        config = {
            "configurable": {"thread_id": thread_id},
            "recursion_limit": 20
        }
        
        # Invoke agent - messages are automatically saved by PostgresSaver
        response = agent_executor.invoke(
            {"messages": [HumanMessage(content=message)]},
            config
        )
        
        # Extract AI response
        ai_message = response["messages"][-1]
        
        # Update thread metadata's updated_at timestamp
        thread = get_thread(thread_id)
        if thread:
            save_thread(thread_id, thread['title'], thread['created_at'], datetime.utcnow().isoformat())
        
        return jsonify({
            'role': 'assistant',
            'content': ai_message.content,
            'timestamp': datetime.utcnow().isoformat()
        })
    except Exception as e:
        print(f"Error in chat: {e}")
        import traceback
        traceback.print_exc()
        return jsonify({'error': str(e)}), 500

@app.route('/api/search', methods=['GET'])
def search():
    """Search chat history"""
    query = request.args.get('q', '').lower()
    
    if not query or not pool:
        return jsonify([])
    
    try:
        with pool.connection() as conn:
            with conn.cursor() as cursor:
                cursor.execute('''
                    SELECT id, title, created_at, updated_at FROM chat_threads 
                    WHERE LOWER(title) LIKE %s
                    ORDER BY updated_at DESC
                ''', (f'%{query}%',))
                rows = cursor.fetchall()
                
                results = []
                for row in rows:
                    results.append({
                        'id': row[0],
                        'title': row[1],
                        'created_at': row[2].isoformat(),
                        'updated_at': row[3].isoformat()
                    })
                
                return jsonify(results)
    except Exception as e:
        print(f"Error searching: {e}")
        return jsonify([])

if __name__ == '__main__':
    logger.info("Starting Richmond Policy Chat API Server...")
    logger.info("API running at: http://localhost:5001")
    if pool:
        logger.info("Message history: Supabase Postgres (via PostgresSaver)")
        logger.info("Thread metadata: Supabase Postgres")
    else:
        logger.warning("Running in offline mode - no persistence")
    logger.info("Frontend should connect to this URL")
    app.run(debug=True, host='0.0.0.0', port=5001)
