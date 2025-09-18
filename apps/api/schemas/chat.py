"""
AI Chat schemas for API requests and responses.
"""
from typing import List, Optional
from pydantic import BaseModel, Field

from .common import TimestampedSchema
from ..models.chat import MessageRole


class AIChatMessageSchema(TimestampedSchema):
    """AI chat message schema."""
    id: str
    chat_id: str
    role: MessageRole
    content: str


class AIChatSchema(TimestampedSchema):
    """AI chat session schema."""
    id: str
    project_id: Optional[str] = None
    title: str
    messages: List[AIChatMessageSchema] = []


class ChatMessageRequest(BaseModel):
    """Request schema for chat message."""
    role: MessageRole
    content: str = Field(..., min_length=1, max_length=5000)


class ChatRequest(BaseModel):
    """Request schema for AI chat."""
    chat_id: Optional[str] = None
    messages: List[ChatMessageRequest] = Field(..., min_length=1, max_length=50)


class ChatResponse(BaseModel):
    """Response schema for AI chat."""
    role: MessageRole
    content: str
