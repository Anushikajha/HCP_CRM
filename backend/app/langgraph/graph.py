from typing import TypedDict, Annotated, List, Dict, Any, Union, Optional
from langgraph.graph import StateGraph, END
from langchain_core.messages import BaseMessage, HumanMessage, AIMessage
from app.services.llm import extract_entities_from_text, generate_discussion_summary
from app.tools.tools import (
    log_interaction_tool,
    edit_interaction_tool,
    search_hcp_tool,
    generate_followup_tool,
    meeting_summary_tool
)

class AgentState(TypedDict):
    messages: List[BaseMessage]
    extracted_data: Dict[str, Any]
    action_performed: Optional[str]
    response: str
    user_id: int

def agent_node(state: AgentState) -> Dict[str, Any]:
    """Analyzes conversation state to determine intent, extract entities, and route to tools."""
    messages = state["messages"]
    last_message = messages[-1].content if messages else ""
    
    # Extract entities from the user's latest utterance
    extracted = extract_entities_from_text(last_message)
    
    # Basic intent classification based on keywords & LLM extracted indicators
    text_lower = last_message.lower()
    
    intent = "chat"
    if "search" in text_lower or "find" in text_lower or "lookup" in text_lower:
        intent = "search"
    elif "edit" in text_lower or "update" in text_lower or "change" in text_lower or "modify" in text_lower:
        intent = "edit"
    elif "schedule" in text_lower or "followup" in text_lower or "follow-up" in text_lower or "reminder" in text_lower:
        intent = "followup"
    elif "summarize" in text_lower or "summary" in text_lower:
        intent = "summarize"
    elif extracted.get("doctor_name") and extracted.get("hospital"):
        # If doctor name and hospital are present, assume logging interaction
        intent = "log"
        
    return {
        "extracted_data": extracted,
        "action_performed": intent,
        "messages": messages
    }

def tool_execution_node(state: AgentState) -> Dict[str, Any]:
    """Executes the relevant tool based on intent classification and graph state."""
    intent = state.get("action_performed")
    extracted = state.get("extracted_data", {})
    user_id = state.get("user_id", 1)
    
    response_text = ""
    action_done = None
    
    if intent == "log":
        doc_name = extracted.get("doctor_name", "Dr. Unknown")
        hosp = extracted.get("hospital", "General Hospital")
        prod = extracted.get("product_discussed", "Not Specified")
        notes = extracted.get("notes", "")
        follow_req = extracted.get("follow_up_required", False)
        follow_days = extracted.get("follow_up_days", 0)
        
        res = log_interaction_tool(
            doctor_name=doc_name,
            hospital=hosp,
            product_discussed=prod,
            notes=notes,
            follow_up_required=follow_req,
            follow_up_days=follow_days,
            user_id=user_id
        )
        if res.get("success"):
            action_done = "log_interaction"
            response_text = (
                f"📝 **Logged Interaction** successfully!\n\n"
                f"- **Doctor:** {res['doctor']}\n"
                f"- **Hospital:** {res['hospital']}\n"
                f"- **Product discussed:** {prod}\n"
                f"- **Sentiment:** {res['sentiment']}\n"
                f"- **Follow-up Date:** {res['follow_up_date'][:10] if res['follow_up_date'] else 'None'}\n\n"
                f"**LLM Generated Summary:**\n{res['summary']}"
            )
        else:
            response_text = f"❌ Failed to log interaction: {res.get('error')}"
            
    elif intent == "search":
        # Extract name to search
        query = extracted.get("doctor_name") or extracted.get("hospital") or extracted.get("product_discussed") or "Dr."
        res = search_hcp_tool(query)
        if res.get("success") and res.get("results"):
            action_done = "search_hcp"
            hcp_list = res["results"]
            response_text = f"🔍 **Search Results for '{query}':**\n\n"
            for h in hcp_list:
                response_text += (
                    f"🩺 **{h['name']}** ({h['specialty']})\n"
                    f"  - Hospital: {h['hospital']}\n"
                    f"  - Total Interactions: {h['interaction_count']}\n"
                )
                if h["history"]:
                    last_int = h["history"][0]
                    response_text += f"  - Last Meeting: {last_int['date'][:10]} | Summary: {last_int['summary']}\n"
                response_text += "\n"
        else:
            response_text = f"🔍 No records found matching '{query}'."
            
    elif intent == "edit":
        # Check if we can identify an interaction to edit. 
        # Typically requires an interaction ID. If not found, look up the last interaction.
        interaction_id = extracted.get("interaction_id")
        if not interaction_id:
            # Fallback: search history for the doctor
            doc_name = extracted.get("doctor_name", "")
            search_res = search_hcp_tool(doc_name)
            if search_res.get("success") and search_res.get("results"):
                history = search_res["results"][0]["history"]
                if history:
                    interaction_id = history[0]["id"]
                    
        if interaction_id:
            updates = {
                "discussion_notes": extracted.get("notes"),
                "products_discussed": extracted.get("product_discussed"),
                "follow_up_required": extracted.get("follow_up_required"),
            }
            # Clean empty updates
            updates = {k: v for k, v in updates.items() if v is not None}
            res = edit_interaction_tool(interaction_id, updates, user_id)
            if res.get("success"):
                action_done = "edit_interaction"
                response_text = (
                    f"✏️ **Updated Interaction ID {interaction_id}**!\n\n"
                    f"**New Summary:**\n{res['summary']}\n"
                    f"**New Inferred Sentiment:** {res['sentiment']}"
                )
            else:
                response_text = f"❌ Failed to edit interaction: {res.get('error')}"
        else:
            response_text = "✏️ Please specify which interaction or doctor's record you would like to edit (e.g., 'edit the note for Dr. Sharma')."

    elif intent == "followup":
        # Search for a doctor
        doc_name = extracted.get("doctor_name", "")
        hcp_id = None
        search_res = search_hcp_tool(doc_name)
        if search_res.get("success") and search_res.get("results"):
            hcp_id = search_res["results"][0]["id"]
            history = search_res["results"][0]["history"]
            if history:
                int_id = history[0]["id"]
                days = extracted.get("follow_up_days") or 14
                notes = extracted.get("notes") or "Routine clinical review follow-up."
                res = generate_followup_tool(int_id, days, notes, user_id)
                if res.get("success"):
                    action_done = "generate_followup"
                    response_text = (
                        f"📅 **Follow-up Scheduled!**\n\n"
                        f"- **Doctor:** {search_res['results'][0]['name']}\n"
                        f"- **Date:** {res['follow_up_date'][:10]}\n"
                        f"- **Reminder Task:** {res['notes']}"
                    )
                else:
                    response_text = f"❌ Failed to schedule follow-up: {res.get('error')}"
            else:
                response_text = f"📅 Cannot schedule follow-up. No previous interactions found for Dr. {doc_name}."
        else:
            response_text = f"📅 Doctor '{doc_name}' not found. Please log an interaction first to schedule reminders."

    elif intent == "summarize":
        notes = extracted.get("notes", "")
        if notes:
            res = meeting_summary_tool(notes)
            if res.get("success"):
                action_done = "meeting_summary"
                response_text = (
                    f"📊 **AI Meeting Summary:**\n\n"
                    f"{res['summary']}\n\n"
                    f"- **Inferred Sentiment:** {res['sentiment']}"
                )
            else:
                response_text = f"❌ Failed to summarize notes: {res.get('error')}"
        else:
            response_text = "📊 Please provide the notes you want me to summarize."

    else:
        # Fallback chat response explaining options
        action_done = "conversational_reply"
        response_text = (
            "👋 Hello! I am your AI CRM Assistant. You can log meetings, search files, edit records, or schedule reminders.\n\n"
            "**Try saying:**\n"
            "1. *'Met Dr. Amit at Apollo, discussed CardioProtect, he was impressed.'*\n"
            "2. *'Find interaction details for Dr. Amit.'*\n"
            "3. *'Schedule follow-up for Dr. Amit in 14 days.'*\n"
            "4. *'Summarize this: Dr. Amit requested pricing brochures and safety data sheets.'*"
        )
        
    return {
        "response": response_text,
        "action_performed": action_done
    }

# Build LangGraph workflow
builder = StateGraph(AgentState)
builder.add_node("agent", agent_node)
builder.add_node("tools", tool_execution_node)

builder.set_entry_point("agent")
builder.add_conditional_edges(
    "agent",
    lambda state: "tools",
    {"tools": "tools"}
)
builder.add_edge("tools", END)

# In-memory memory saver checkpointer for state preservation. 
# In production, PostgresSaver or MongoSaver should be used instead.
from langgraph.checkpoint.memory import MemorySaver
memory_checkpointer = MemorySaver()

# Compile graph
langgraph_agent = builder.compile(checkpointer=memory_checkpointer)
