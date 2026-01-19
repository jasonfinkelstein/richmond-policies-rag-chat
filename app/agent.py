from langchain_openai import ChatOpenAI
from langchain.agents import create_agent
from app.tools import search_policies, update_chat_title
from app.memory import checkpointer

llm = ChatOpenAI(
    model="gpt-4o-mini", 
    temperature=0,
    timeout=20,
    max_retries=2
)

tools = [search_policies, update_chat_title]

agent_executor = create_agent(
    model=llm,
    tools=tools,
    system_prompt="""You are a helpful assistant for University of Richmond policy questions. 
Use the 'search_policies' tool to find information. Be concise and direct.

Important: In a new chat, you MUST ALWAYS use the 'update_chat_title' tool to set a concise, descriptive title (2-5 words) BEFORE or DURING your first response. Do not wait for a second message. You do NOT need to provide a thread ID.""",
    checkpointer=checkpointer
)
