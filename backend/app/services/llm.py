import os
import json
import logging
from langchain_groq import ChatGroq
from app.config.config import settings

logger = logging.getLogger(__name__)

# Initialize LLM
llm = None
try:
    if settings.GROQ_API_KEY and settings.GROQ_API_KEY != "gsk_your_api_key_placeholder":
        llm = ChatGroq(
            groq_api_key=settings.GROQ_API_KEY,
            model_name="gemma2-9b-it",
            temperature=0.1
        )
except Exception as e:
    logger.error(f"Failed to initialize Groq LLM client: {e}")

def get_llm():
    if llm is None:
        raise ValueError("Groq API client is not configured. Please set a valid GROQ_API_KEY in .env.")
    return llm

def mock_entity_extraction(text: str) -> dict:
    """Fallback rule-based extraction in case Groq is not configured."""
    text_lower = text.lower()
    
    # Simple extraction rules
    doctor = "Dr. Sharma"
    if "amit" in text_lower:
        doctor = "Dr. Amit"
    elif "verma" in text_lower:
        doctor = "Dr. Verma"
    elif "gupta" in text_lower:
        doctor = "Dr. Gupta"

    hospital = "Apollo Hospital"
    if "max" in text_lower:
        hospital = "Max Healthcare"
    elif "fortis" in text_lower:
        hospital = "Fortis Hospital"
    elif "medanta" in text_lower:
        hospital = "Medanta Medicity"

    product = "OncoBoost"
    if "cardio" in text_lower or "cardiaprotect" in text_lower:
        product = "CardiaProtect"
    elif "diabe" in text_lower or "diabestay" in text_lower:
        product = "DiabeStay"
        
    sentiment = "Neutral"
    if any(word in text_lower for word in ["loved", "great", "excellent", "impressed", "positive", "good"]):
        sentiment = "Positive"
    elif any(word in text_lower for word in ["bad", "unhappy", "concerned", "refused", "negative", "poor"]):
        sentiment = "Negative"

    follow_up = False
    if any(word in text_lower for word in ["followup", "follow-up", "reminder", "schedule", "meet again", "next week"]):
        follow_up = True

    return {
        "doctor_name": doctor,
        "hospital": hospital,
        "product_discussed": product,
        "sentiment": sentiment,
        "follow_up_required": follow_up,
        "follow_up_days": 7 if follow_up else 0,
        "discussion_summary": f"Discussion regarding {product} efficacy and availability. Inferred sentiment: {sentiment}.",
        "notes": text
    }

def extract_entities_from_text(text: str) -> dict:
    """Extracts entities from free text using Gemma2-9b-it on Groq with fallback."""
    if llm is None:
        logger.warning("Using mock extraction (Groq not configured)")
        return mock_entity_extraction(text)
        
    system_prompt = (
        "You are an AI assistant for a Healthcare CRM. Analyze the input note logged by a sales rep and extract:\n"
        "1. Doctor Name (doctor_name)\n"
        "2. Hospital Name (hospital)\n"
        "3. Product Discussed (product_discussed)\n"
        "4. Discussion Summary (discussion_summary - a 1-sentence recap)\n"
        "5. Sentiment (sentiment - either Positive, Neutral, or Negative)\n"
        "6. Follow-up Required (follow_up_required - boolean)\n"
        "7. Follow-up Days (follow_up_days - integer, e.g. 7 if they mentioned next week, 14 for 2 weeks, default 0 if no follow-up requested)\n"
        "8. Notes (notes - the original notes cleaned up)\n\n"
        "Respond ONLY with a valid JSON object matching these keys. Do not include markdown code block formatting or any explanation."
    )
    
    try:
        response = llm.invoke([
            ("system", system_prompt),
            ("human", text)
        ])
        content = response.content.strip()
        # Clean up code blocks if the LLM wrapped it anyway
        if content.startswith("```"):
            content = content.split("\n", 1)[1]
            if content.endswith("```"):
                content = content.rsplit("\n", 1)[0]
            content = content.strip()
        if content.startswith("json"):
            content = content.split("json", 1)[1].strip()
            
        data = json.loads(content)
        return data
    except Exception as e:
        logger.error(f"Error in Groq extraction: {e}")
        return mock_entity_extraction(text)

def generate_discussion_summary(text: str) -> dict:
    """Generates a concise meeting summary and sentiment."""
    if llm is None:
        return {
            "summary": "Meeting completed. Discussion centered on therapeutic efficacy and safety parameters.",
            "sentiment": "Neutral"
        }
        
    system_prompt = (
        "You are a clinical AI editor. Summarize the following meeting notes into a concise, professional summary "
        "suitable for a CRM record. Also, infer the sentiment as Positive, Neutral, or Negative. "
        "Return a JSON with keys 'summary' and 'sentiment'. Do not wrap in markdown."
    )
    try:
        response = llm.invoke([
            ("system", system_prompt),
            ("human", text)
        ])
        content = response.content.strip()
        if content.startswith("```"):
            content = content.split("\n", 1)[1]
            if content.endswith("```"):
                content = content.rsplit("\n", 1)[0]
            content = content.strip()
        if content.startswith("json"):
            content = content.split("json", 1)[1].strip()
            
        return json.loads(content)
    except Exception as e:
        logger.error(f"Error in Groq summarization: {e}")
        return {
            "summary": text[:200] + "...",
            "sentiment": "Neutral"
        }
