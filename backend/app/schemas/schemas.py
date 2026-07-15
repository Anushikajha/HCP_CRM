from pydantic import BaseModel, Field, EmailStr
from datetime import datetime
from typing import List, Optional, Any, Dict

# User Schemas
class UserBase(BaseModel):
    username: str
    name: str
    email: EmailStr

class UserCreate(UserBase):
    pass

class User(UserBase):
    id: int
    created_at: datetime

    class Config:
        from_attributes = True

# HCP Schemas
class HCPBase(BaseModel):
    name: str
    hospital: str
    specialty: str
    email: Optional[EmailStr] = None

class HCPCreate(HCPBase):
    pass

class HCP(HCPBase):
    id: int
    created_at: datetime

    class Config:
        from_attributes = True

class InteractionHistoryItem(BaseModel):
    id: int
    meeting_type: str
    interaction_date: datetime
    duration_minutes: int
    discussion_notes: str
    products_discussed: Optional[str] = None
    summary: Optional[str] = None
    sentiment: Optional[str] = "Neutral"
    priority: str = "Medium"
    follow_up_required: bool = False
    follow_up_date: Optional[datetime] = None

    class Config:
        from_attributes = True

class HCPWithHistory(HCP):
    interactions: List[InteractionHistoryItem] = []

# Follow-Up Schemas
class FollowUpBase(BaseModel):
    follow_up_date: datetime
    status: str = "Pending"
    notes: Optional[str] = None

class FollowUpCreate(FollowUpBase):
    pass

class FollowUp(FollowUpBase):
    id: int
    interaction_id: int
    created_at: datetime

    class Config:
        from_attributes = True

# Interaction Schemas
class InteractionBase(BaseModel):
    hcp_id: Optional[int] = None
    user_id: int
    meeting_type: str
    interaction_date: datetime = Field(default_factory=datetime.utcnow)
    duration_minutes: int = 30
    discussion_notes: str
    products_discussed: Optional[str] = None
    priority: str = "Medium"
    follow_up_required: bool = False
    follow_up_date: Optional[datetime] = None

class InteractionCreate(InteractionBase):
    doctor_name: Optional[str] = None
    hospital: Optional[str] = None
    specialty: Optional[str] = "General Practice"

class InteractionUpdate(BaseModel):
    meeting_type: Optional[str] = None
    interaction_date: Optional[datetime] = None
    duration_minutes: Optional[int] = None
    discussion_notes: Optional[str] = None
    products_discussed: Optional[str] = None
    priority: Optional[str] = None
    follow_up_required: Optional[bool] = None
    follow_up_date: Optional[datetime] = None
    user_id: Optional[int] = None

    class Config:
        from_attributes = True

class Interaction(InteractionBase):
    id: int
    summary: Optional[str] = None
    sentiment: Optional[str] = "Neutral"
    followups: List[FollowUp] = []
    hcp: HCP
    representative: User

    class Config:
        from_attributes = True

# Conversational Chat Requests
class ChatRequest(BaseModel):
    message: str
    thread_id: Optional[str] = "default"
    user_id: int = 1  # Default representation user

class ChatResponse(BaseModel):
    response: str
    extracted_data: Optional[Dict[str, Any]] = None
    action_performed: Optional[str] = None

# Summarize Requests
class SummaryRequest(BaseModel):
    discussion_notes: str

class SummaryResponse(BaseModel):
    summary: str
    sentiment: str

# Follow-up Recommendation Requests
class FollowupRequest(BaseModel):
    discussion_notes: str
    hcp_id: int

class FollowupResponse(BaseModel):
    recommended_date: datetime
    notes: str
