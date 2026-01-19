from langchain_core.tools import tool
from app.db import vector_store
from app.memory import pool
from datetime import datetime
from langchain_core.runnables import RunnableConfig

@tool
def search_policies(query: str) -> str:
    """
    Search the Richmond policy database for relevant information.
    Use this tool when answering questions about policies, rules, or guidelines.
    Returns the text content of relevant policy documents.
    """
    try:
        # Perform similarity search
        docs = vector_store.similarity_search_with_score(query, k=5)
        
        results = []
        for doc, score in docs:
            
            source = doc.metadata.get("source", "unknown")
            results.append(f"[Source: {source}]\n{doc.page_content}")
            
        if not results:
            return "No relevant policy documents found."
            
        return "\n\n---\n\n".join(results)
        
    except Exception as e:
        return f"Error searching policy database: {str(e)}"

@tool
def update_chat_title(title: str, config: RunnableConfig) -> str:
    """
    Update the title of the current chat thread.
    Use this once you have enough context to give the chat a concise, descriptive title (2-5 words). 
    This should be used during your first response to the user, and not again.
    The tool will automatically detect the correct thread ID from the context.
    """
    if not pool:
        return "Error: No database connection."
        
    # Extract thread_id from config
    thread_id = config.get("configurable", {}).get("thread_id")
    if not thread_id:
        return "Error: Could not determine thread_id from context."
        
    try:
        with pool.connection() as conn:
            with conn.cursor() as cursor:
                cursor.execute(
                    'UPDATE chat_threads SET title = %s, updated_at = %s WHERE id = %s',
                    (title, datetime.utcnow().isoformat(), thread_id)
                )
                conn.commit()
        return f"Successfully updated chat title to: '{title}'"
    except Exception as e:
        return f"Error updating chat title: {str(e)}"
