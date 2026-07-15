from datetime import datetime, timedelta
import logging
from app.database.db import SessionLocal
from app.models.models import HCP, Interaction, FollowUp, User, ActivityLog
from app.services.llm import extract_entities_from_text, generate_discussion_summary

logger = logging.getLogger(__name__)

def log_interaction_tool(
    doctor_name: str,
    hospital: str,
    product_discussed: str,
    notes: str,
    duration_minutes: int = 30,
    priority: str = "Medium",
    follow_up_required: bool = False,
    follow_up_days: int = 0,
    user_id: int = 1
) -> dict:
    """Logs a new interaction between the sales representative and the doctor."""
    db = SessionLocal()
    try:
        # 1. Resolve or create Doctor (HCP)
        doctor = db.query(HCP).filter(HCP.name.ilike(doctor_name), HCP.hospital.ilike(hospital)).first()
        if not doctor:
            doctor = HCP(
                name=doctor_name,
                hospital=hospital,
                specialty="General Practice" # Default if not specified
            )
            db.add(doctor)
            db.flush() # Populate doctor.id
            logger.info(f"Created new HCP profile: {doctor.name} at {doctor.hospital}")
        
        # 2. Extract sentiment and generate summary using LLM if not already provided
        llm_data = generate_discussion_summary(notes)
        summary = llm_data.get("summary", notes[:200])
        sentiment = llm_data.get("sentiment", "Neutral")

        # Calculate follow-up date if requested
        follow_up_date = None
        if follow_up_required and follow_up_days > 0:
            follow_up_date = datetime.utcnow() + timedelta(days=follow_up_days)

        # 3. Create Interaction record
        interaction = Interaction(
            hcp_id=doctor.id,
            user_id=user_id,
            meeting_type="Meeting",
            duration_minutes=duration_minutes,
            discussion_notes=notes,
            products_discussed=product_discussed,
            summary=summary,
            sentiment=sentiment,
            priority=priority,
            follow_up_required=follow_up_required,
            follow_up_date=follow_up_date
        )
        db.add(interaction)
        db.flush()

        # 4. Create FollowUp record if required
        if follow_up_required and follow_up_date:
            follow_up = FollowUp(
                interaction_id=interaction.id,
                follow_up_date=follow_up_date,
                status="Pending",
                notes=f"Follow-up regarding discussion on {product_discussed}."
            )
            db.add(follow_up)
            
        # Log activity
        log = ActivityLog(
            user_id=user_id,
            action=f"Logged interaction (ID: {interaction.id}) for doctor {doctor.name}"
        )
        db.add(log)
        
        db.commit()
        return {
            "success": True,
            "interaction_id": interaction.id,
            "doctor": doctor.name,
            "hospital": doctor.hospital,
            "summary": summary,
            "sentiment": sentiment,
            "follow_up_date": follow_up_date.isoformat() if follow_up_date else None
        }
    except Exception as e:
        db.rollback()
        logger.error(f"Error in log_interaction_tool: {e}")
        return {"success": False, "error": str(e)}
    finally:
        db.close()

def edit_interaction_tool(interaction_id: int, updates: dict, user_id: int = 1) -> dict:
    """Modifies selected fields of an existing logged interaction."""
    db = SessionLocal()
    try:
        interaction = db.query(Interaction).filter(Interaction.id == interaction_id).first()
        if not interaction:
            return {"success": False, "error": "Interaction not found."}

        # Apply updates
        allowed_fields = [
            "meeting_type", "duration_minutes", "discussion_notes", 
            "products_discussed", "priority", "follow_up_required", "follow_up_date"
        ]
        for key, val in updates.items():
            if key in allowed_fields:
                if key == "follow_up_date" and isinstance(val, str):
                    val = datetime.fromisoformat(val.replace("Z", "+00:00"))
                setattr(interaction, key, val)

        # Regenerate summary if notes changed
        if "discussion_notes" in updates:
            llm_data = generate_discussion_summary(interaction.discussion_notes)
            interaction.summary = llm_data.get("summary", interaction.discussion_notes[:200])
            interaction.sentiment = llm_data.get("sentiment", "Neutral")

        # Synchronize follow-up table
        if interaction.follow_up_required and interaction.follow_up_date:
            followup = db.query(FollowUp).filter(FollowUp.interaction_id == interaction.id).first()
            if followup:
                followup.follow_up_date = interaction.follow_up_date
            else:
                followup = FollowUp(
                    interaction_id=interaction.id,
                    follow_up_date=interaction.follow_up_date,
                    status="Pending",
                    notes="Rescheduled follow-up."
                )
                db.add(followup)
        elif not interaction.follow_up_required:
            # Delete pending follow-ups if no longer required
            db.query(FollowUp).filter(FollowUp.interaction_id == interaction.id).delete()

        # Log activity
        log = ActivityLog(
            user_id=user_id,
            action=f"Edited interaction (ID: {interaction.id})"
        )
        db.add(log)
        
        db.commit()
        return {
            "success": True,
            "interaction_id": interaction.id,
            "summary": interaction.summary,
            "sentiment": interaction.sentiment
        }
    except Exception as e:
        db.rollback()
        logger.error(f"Error in edit_interaction_tool: {e}")
        return {"success": False, "error": str(e)}
    finally:
        db.close()

def search_hcp_tool(query: str) -> dict:
    """Searches for healthcare professionals and retrieves their profiles and interaction history."""
    db = SessionLocal()
    try:
        hcps = db.query(HCP).filter(
            (HCP.name.ilike(f"%{query}%")) | 
            (HCP.hospital.ilike(f"%{query}%")) |
            (HCP.specialty.ilike(f"%{query}%"))
        ).all()

        results = []
        for hcp in hcps:
            interactions = db.query(Interaction).filter(Interaction.hcp_id == hcp.id).order_by(Interaction.interaction_date.desc()).all()
            history = [{
                "id": inter.id,
                "date": inter.interaction_date.isoformat(),
                "notes": inter.discussion_notes,
                "summary": inter.summary,
                "sentiment": inter.sentiment,
                "products": inter.products_discussed
            } for inter in interactions]

            results.append({
                "id": hcp.id,
                "name": hcp.name,
                "hospital": hcp.hospital,
                "specialty": hcp.specialty,
                "email": hcp.email,
                "interaction_count": len(history),
                "history": history
            })
            
        return {"success": True, "results": results}
    except Exception as e:
        logger.error(f"Error in search_hcp_tool: {e}")
        return {"success": False, "error": str(e)}
    finally:
        db.close()

def generate_followup_tool(interaction_id: int, days_ahead: int = 14, notes: str = "", user_id: int = 1) -> dict:
    """Generates next meeting recommendations and schedules reminders."""
    db = SessionLocal()
    try:
        interaction = db.query(Interaction).filter(Interaction.id == interaction_id).first()
        if not interaction:
            return {"success": False, "error": "Interaction not found."}

        follow_up_date = datetime.utcnow() + timedelta(days=days_ahead)
        
        # Update interaction state
        interaction.follow_up_required = True
        interaction.follow_up_date = follow_up_date

        # Upsert follow-up record
        followup = db.query(FollowUp).filter(FollowUp.interaction_id == interaction.id).first()
        if followup:
            followup.follow_up_date = follow_up_date
            followup.notes = notes or f"Automated follow-up recommendation."
            followup.status = "Pending"
        else:
            followup = FollowUp(
                interaction_id=interaction.id,
                follow_up_date=follow_up_date,
                status="Pending",
                notes=notes or f"Automated follow-up recommendation."
            )
            db.add(followup)

        log = ActivityLog(
            user_id=user_id,
            action=f"Generated follow-up reminder for interaction ID: {interaction_id}"
        )
        db.add(log)
        
        db.commit()
        return {
            "success": True,
            "followup_id": followup.id,
            "follow_up_date": follow_up_date.isoformat(),
            "notes": followup.notes
        }
    except Exception as e:
        db.rollback()
        logger.error(f"Error in generate_followup_tool: {e}")
        return {"success": False, "error": str(e)}
    finally:
        db.close()

def meeting_summary_tool(notes: str) -> dict:
    """Generates a concise meeting summary and sentiment rating using the LLM."""
    try:
        result = generate_discussion_summary(notes)
        return {
            "success": True,
            "summary": result.get("summary", ""),
            "sentiment": result.get("sentiment", "Neutral")
        }
    except Exception as e:
        logger.error(f"Error in meeting_summary_tool: {e}")
        return {"success": False, "error": str(e)}
