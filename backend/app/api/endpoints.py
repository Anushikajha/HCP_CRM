from fastapi import APIRouter, Depends, HTTPException, status, Body
from sqlalchemy.orm import Session
from typing import List, Optional
from datetime import datetime
from app.database.db import get_db
from app.models.models import HCP, Interaction, FollowUp, User, ActivityLog
from app.schemas import schemas
from app.langgraph.graph import langgraph_agent
from app.services.llm import generate_discussion_summary
from langchain_core.messages import HumanMessage, AIMessage

router = APIRouter(prefix="/api")

@router.get("/hcp", response_model=List[schemas.HCPWithHistory])
def get_hcps(search: Optional[str] = None, db: Session = Depends(get_db)):
    """Fetch all healthcare professionals with optional search filtering."""
    query = db.query(HCP)
    if search:
        query = query.filter(
            (HCP.name.ilike(f"%{search}%")) | 
            (HCP.hospital.ilike(f"%{search}%")) | 
            (HCP.specialty.ilike(f"%{search}%"))
        )
    return query.all()

@router.post("/interaction", response_model=schemas.Interaction)
def create_interaction(payload: schemas.InteractionCreate, db: Session = Depends(get_db)):
    """Logs a structured interaction form submission."""
    # Resolve or create HCP (Doctor)
    if payload.hcp_id:
        hcp = db.query(HCP).filter(HCP.id == payload.hcp_id).first()
    elif payload.doctor_name and payload.hospital:
        hcp = db.query(HCP).filter(HCP.name.ilike(payload.doctor_name), HCP.hospital.ilike(payload.hospital)).first()
        if not hcp:
            hcp = HCP(
                name=payload.doctor_name,
                hospital=payload.hospital,
                specialty=payload.specialty or "General Practice"
            )
            db.add(hcp)
            db.flush()
    else:
        raise HTTPException(
            status_code=400, 
            detail="Either hcp_id or both doctor_name and hospital must be provided."
        )

    if not hcp:
        raise HTTPException(status_code=404, detail="HCP (Doctor) profile not found.")

    # Verify Representative User exists
    user = db.query(User).filter(User.id == payload.user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="Sales representative user not found.")

    # Generate summary & sentiment automatically using LLM based on discussion notes
    llm_data = generate_discussion_summary(payload.discussion_notes)
    summary = llm_data.get("summary", payload.discussion_notes[:200])
    sentiment = llm_data.get("sentiment", "Neutral")

    interaction = Interaction(
        hcp_id=hcp.id,
        user_id=payload.user_id,
        meeting_type=payload.meeting_type,
        interaction_date=payload.interaction_date,
        duration_minutes=payload.duration_minutes,
        discussion_notes=payload.discussion_notes,
        products_discussed=payload.products_discussed,
        summary=summary,
        sentiment=sentiment,
        priority=payload.priority,
        follow_up_required=payload.follow_up_required,
        follow_up_date=payload.follow_up_date
    )
    db.add(interaction)
    db.flush()

    # Create scheduling reminder if needed
    if payload.follow_up_required and payload.follow_up_date:
        followup = FollowUp(
            interaction_id=interaction.id,
            follow_up_date=payload.follow_up_date,
            status="Pending",
            notes=f"Follow-up scheduled from structured form. Products: {payload.products_discussed}"
        )
        db.add(followup)

    # Activity log
    log = ActivityLog(
        user_id=payload.user_id,
        action=f"Created structured interaction (ID: {interaction.id}) for Dr. {hcp.name}"
    )
    db.add(log)
    
    db.commit()
    db.refresh(interaction)
    return interaction

@router.put("/interaction/{interaction_id}", response_model=schemas.Interaction)
def update_interaction(interaction_id: int, payload: dict = Body(...), db: Session = Depends(get_db)):
    """Updates an existing interaction by ID."""
    interaction = db.query(Interaction).filter(Interaction.id == interaction_id).first()
    if not interaction:
        raise HTTPException(status_code=404, detail="Interaction record not found.")

    # Update only provided fields
    for key, value in payload.items():
        if value is not None:
            setattr(interaction, key, value)

    # Regenerate summary automatically if discussion notes were changed
    if payload.get("discussion_notes") is not None:
        llm_data = generate_discussion_summary(interaction.discussion_notes)
        interaction.summary = llm_data.get("summary", interaction.discussion_notes[:200])
        interaction.sentiment = llm_data.get("sentiment", "Neutral")

    # Update followups
    if interaction.follow_up_required and interaction.follow_up_date:
        followup = db.query(FollowUp).filter(FollowUp.interaction_id == interaction.id).first()
        if followup:
            followup.follow_up_date = interaction.follow_up_date
            followup.status = "Pending"
        else:
            followup = FollowUp(
                interaction_id=interaction.id,
                follow_up_date=interaction.follow_up_date,
                status="Pending",
                notes="Follow-up scheduled from manual update."
            )
            db.add(followup)
    else:
        db.query(FollowUp).filter(FollowUp.interaction_id == interaction.id).delete()

    log = ActivityLog(
        user_id=payload.get("user_id") or interaction.user_id,
        action=f"Manually updated interaction (ID: {interaction.id})"
    )
    db.add(log)

    db.commit()
    db.refresh(interaction)
    return interaction

@router.delete("/interaction/{interaction_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_interaction(interaction_id: int, user_id: int = 1, db: Session = Depends(get_db)):
    """Deletes an interaction record by ID."""
    interaction = db.query(Interaction).filter(Interaction.id == interaction_id).first()
    if not interaction:
        raise HTTPException(status_code=404, detail="Interaction record not found.")
        
    db.delete(interaction)
    log = ActivityLog(
        user_id=user_id,
        action=f"Deleted interaction (ID: {interaction_id})"
    )
    db.add(log)
    db.commit()
    return None

@router.post("/chat", response_model=schemas.ChatResponse)
def run_chat_agent(payload: schemas.ChatRequest, db: Session = Depends(get_db)):
    """Conversational endpoint executing LangGraph state workflow."""
    # Structure inputs for LangGraph state graph
    inputs = {
        "messages": [HumanMessage(content=payload.message)],
        "extracted_data": {},
        "action_performed": None,
        "response": "",
        "user_id": payload.user_id
    }
    
    # Configure conversation checkpoint thread session
    config = {"configurable": {"thread_id": payload.thread_id}}
    
    try:
        # Run state graph
        result = langgraph_agent.invoke(inputs, config)
        
        return schemas.ChatResponse(
            response=result.get("response", "I'm sorry, I couldn't process that request."),
            extracted_data=result.get("extracted_data"),
            action_performed=result.get("action_performed")
        )
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"AI Agent error: {str(e)}")

@router.post("/summary", response_model=schemas.SummaryResponse)
def get_interaction_summary(payload: schemas.SummaryRequest):
    """Exposes direct summary extraction using Groq LLM."""
    result = generate_discussion_summary(payload.discussion_notes)
    return schemas.SummaryResponse(
        summary=result.get("summary", ""),
        sentiment=result.get("sentiment", "Neutral")
    )

@router.post("/followup", response_model=schemas.FollowupResponse)
def get_followup_recommendation(payload: schemas.FollowupRequest, db: Session = Depends(get_db)):
    """Exposes follow-up schedules."""
    # Find hcp name
    hcp = db.query(HCP).filter(HCP.id == payload.hcp_id).first()
    hcp_name = hcp.name if hcp else "Doctor"
    
    # Generate mock follow-up in 14 days
    rec_date = datetime.utcnow() + timedelta(days=14)
    notes = f"Follow-up check-in with Dr. {hcp_name} to address notes: {payload.discussion_notes[:50]}..."
    
    return schemas.FollowupResponse(
        recommended_date=rec_date,
        notes=notes
    )

from datetime import timedelta
