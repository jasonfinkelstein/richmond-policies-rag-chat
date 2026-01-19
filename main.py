# # RAG Agent (LangGraph + Supabase)
# Entry Point
from langchain_core.messages import HumanMessage
from app.agent import agent_executor

if __name__ == "__main__":
    print("\n" + "="*50)
    print("Richmond Policy Agent (GPT-4o-mini + LangGraph) Ready! Type 'exit' to quit.")
    print("="*50 + "\n")
    
    # Thread ID for this conversation - change this to start a new conversation
    config = {"configurable": {"thread_id": "default_session"}}
    
    while True:
        try:
            user_input = input("You: ")
            if user_input.lower() in ["exit", "quit", "q"]:
                print("Goodbye!")
                break
            
            if not user_input.strip():
                continue
                
            print("Bot: Thinking...", end="\r")
            
            # Invoke agent with thread config
            # The checkpointer automatically manages conversation history
            response = agent_executor.invoke(
                {"messages": [HumanMessage(content=user_input)]},
                config
            )
            
            # Extract response
            ai_message = response["messages"][-1]
            print(f"Bot: {ai_message.content}\n")
            
        except KeyboardInterrupt:
            print("\nGoodbye!")
            break
        except Exception as e:
            print(f"\nError: {e}\n")
