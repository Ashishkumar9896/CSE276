"""
Pydantic v2 schemas for request/response validation.
"""
from __future__ import annotations

import re
from datetime import datetime

from pydantic import BaseModel, ConfigDict, Field, field_validator

# ---------------------------------------------------------------------------
# Helpers
# ---------------------------------------------------------------------------

_INDIAN_PHONE_RE = re.compile(r"^\+?[6-9]\d{9}$")


def _validate_indian_phone(v: str) -> str:
    cleaned = v.strip().replace(" ", "").replace("-", "")
    if not _INDIAN_PHONE_RE.match(cleaned):
        raise ValueError(
            "Please enter a valid 10-digit Indian mobile number (starting with 6-9)."
        )
    return cleaned


# ---------------------------------------------------------------------------
# Auth
# ---------------------------------------------------------------------------

class LoginRequest(BaseModel):
    username: str = Field(min_length=1, max_length=80)
    password: str = Field(min_length=1, max_length=128)


class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"


# ---------------------------------------------------------------------------
# Chat
# ---------------------------------------------------------------------------

class ChatRequest(BaseModel):
    message: str = Field(min_length=1, max_length=2000)
    session_token: str | None = Field(default=None, max_length=64)
    # Optional identity for follow-up; never required
    customer_name: str | None = Field(default=None, max_length=120)
    customer_phone: str | None = Field(default=None, max_length=30)
    consent_to_contact: bool = False

    @field_validator("customer_phone", mode="before")
    @classmethod
    def validate_phone(cls, v: str | None) -> str | None:
        if v is None or v == "":
            return None
        return _validate_indian_phone(v)


class SuggestedAction(BaseModel):
    label: str
    message: str


class ChatResponse(BaseModel):
    session_token: str
    reply: str
    intent: str
    handover: bool = False
    suggested_actions: list[SuggestedAction] = []


class MessageOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    sender: str
    body: str
    intent: str | None
    created_at: datetime


class ConversationOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    session_token: str
    status: str
    created_at: datetime
    messages: list[MessageOut] = []


# ---------------------------------------------------------------------------
# FAQ
# ---------------------------------------------------------------------------

class FAQCreate(BaseModel):
    faq_code: str = Field(min_length=1, max_length=20)
    category: str = Field(min_length=1, max_length=60)
    question: str = Field(min_length=5, max_length=500)
    answer: str = Field(min_length=5, max_length=3000)
    source_url: str | None = Field(default=None, max_length=500)
    source_type: str = Field(default="unverified", max_length=60)
    verification_status: str = Field(default="pending", max_length=30)
    is_published: bool = False
    internal_notes: str | None = Field(default=None, max_length=2000)


class FAQUpdate(BaseModel):
    category: str | None = Field(default=None, max_length=60)
    question: str | None = Field(default=None, max_length=500)
    answer: str | None = Field(default=None, max_length=3000)
    source_url: str | None = Field(default=None, max_length=500)
    source_type: str | None = Field(default=None, max_length=60)
    verification_status: str | None = Field(default=None, max_length=30)
    is_published: bool | None = None
    internal_notes: str | None = Field(default=None, max_length=2000)


class FAQOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    faq_code: str
    category: str
    question: str
    answer: str
    source_url: str | None
    source_type: str
    verification_status: str
    last_checked: datetime | None
    is_published: bool
    internal_notes: str | None
    created_at: datetime
    updated_at: datetime


class FAQPublicOut(BaseModel):
    """Only expose safe public fields."""
    model_config = ConfigDict(from_attributes=True)
    id: int
    faq_code: str
    category: str
    question: str
    answer: str
    verification_status: str


# ---------------------------------------------------------------------------
# Enquiry
# ---------------------------------------------------------------------------

class EnquiryCreate(BaseModel):
    name: str = Field(min_length=1, max_length=120)
    phone: str = Field(min_length=10, max_length=30)
    course_interest: str | None = Field(default=None, max_length=120)
    preferred_callback_time: str | None = Field(default=None, max_length=120)
    message: str | None = Field(default=None, max_length=2000)
    consent_to_contact: bool

    @field_validator("phone", mode="before")
    @classmethod
    def validate_phone(cls, v: str) -> str:
        return _validate_indian_phone(v)

    @field_validator("consent_to_contact")
    @classmethod
    def must_consent(cls, v: bool) -> bool:
        if not v:
            raise ValueError("You must consent to be contacted to submit an enquiry.")
        return v


class EnquiryOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    name: str
    phone: str
    course_interest: str | None
    preferred_callback_time: str | None
    message: str | None
    consent_to_contact: bool
    status: str
    created_at: datetime
    updated_at: datetime


class EnquiryAdminOut(EnquiryOut):
    admin_notes: str | None


class EnquiryUpdate(BaseModel):
    status: str | None = Field(default=None, max_length=30)
    admin_notes: str | None = Field(default=None, max_length=2000)


# ---------------------------------------------------------------------------
# Demo request
# ---------------------------------------------------------------------------

class DemoRequestCreate(BaseModel):
    name: str = Field(min_length=1, max_length=120)
    phone: str = Field(min_length=10, max_length=30)
    course_interest: str | None = Field(default=None, max_length=120)
    preferred_date: str | None = Field(default=None, max_length=30)
    preferred_time: str | None = Field(default=None, max_length=60)
    message: str | None = Field(default=None, max_length=2000)
    consent_to_contact: bool

    @field_validator("phone", mode="before")
    @classmethod
    def validate_phone(cls, v: str) -> str:
        return _validate_indian_phone(v)

    @field_validator("consent_to_contact")
    @classmethod
    def must_consent(cls, v: bool) -> bool:
        if not v:
            raise ValueError("You must consent to be contacted to submit a demo request.")
        return v


class DemoRequestOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    name: str
    phone: str
    course_interest: str | None
    preferred_date: str | None
    preferred_time: str | None
    message: str | None
    consent_to_contact: bool
    status: str
    created_at: datetime
    updated_at: datetime


class DemoRequestAdminOut(DemoRequestOut):
    admin_notes: str | None


class DemoRequestUpdate(BaseModel):
    status: str | None = Field(default=None, max_length=30)
    admin_notes: str | None = Field(default=None, max_length=2000)


# ---------------------------------------------------------------------------
# Complaint ticket
# ---------------------------------------------------------------------------

class ComplaintCreate(BaseModel):
    customer_name: str = Field(min_length=1, max_length=120)
    customer_phone: str | None = Field(default=None, max_length=30)
    category: str = Field(default="general", max_length=60)
    description: str = Field(min_length=10, max_length=3000)
    priority: str = Field(default="normal", max_length=20)

    @field_validator("customer_phone", mode="before")
    @classmethod
    def validate_phone(cls, v: str | None) -> str | None:
        if v is None or v == "":
            return None
        return _validate_indian_phone(v)


class ComplaintStatusLookup(BaseModel):
    ticket_ref: str = Field(min_length=1, max_length=20)
    lookup_token: str = Field(min_length=10, max_length=64)


class ComplaintPublicOut(BaseModel):
    """Public view — no other customers' data."""
    ticket_ref: str
    status: str
    created_at: datetime
    category: str


class ComplaintAdminOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    ticket_ref: str
    customer_name: str
    customer_phone: str | None
    category: str
    description: str
    priority: str
    status: str
    assigned_agent: str | None
    resolution_notes: str | None
    admin_notes: str | None
    created_at: datetime
    updated_at: datetime


class ComplaintUpdate(BaseModel):
    status: str | None = Field(default=None, max_length=30)
    assigned_agent: str | None = Field(default=None, max_length=120)
    resolution_notes: str | None = Field(default=None, max_length=3000)
    admin_notes: str | None = Field(default=None, max_length=2000)


# ---------------------------------------------------------------------------
# Human handover
# ---------------------------------------------------------------------------

class HandoverCreate(BaseModel):
    session_token: str | None = Field(default=None, max_length=64)
    customer_name: str | None = Field(default=None, max_length=120)
    customer_phone: str | None = Field(default=None, max_length=30)
    preferred_contact_method: str = Field(default="phone", max_length=30)

    @field_validator("customer_phone", mode="before")
    @classmethod
    def validate_phone(cls, v: str | None) -> str | None:
        if v is None or v == "":
            return None
        return _validate_indian_phone(v)


class HandoverOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    status: str
    created_at: datetime


class HandoverAdminOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    customer_name: str | None
    customer_phone: str | None
    preferred_contact_method: str
    conversation_summary: str | None
    last_intent: str | None
    status: str
    admin_notes: str | None
    created_at: datetime
    updated_at: datetime


class HandoverUpdate(BaseModel):
    status: str | None = Field(default=None, max_length=30)
    admin_notes: str | None = Field(default=None, max_length=2000)


# ---------------------------------------------------------------------------
# Feedback
# ---------------------------------------------------------------------------

class FeedbackCreate(BaseModel):
    session_token: str | None = Field(default=None, max_length=64)
    message_id: int | None = None
    rating: str = Field(pattern="^(helpful|not_helpful)$")
    comment: str | None = Field(default=None, max_length=2000)
    unanswered_question: str | None = Field(default=None, max_length=1000)


class FeedbackOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    rating: str
    created_at: datetime


# ---------------------------------------------------------------------------
# Admin dashboard
# ---------------------------------------------------------------------------

class DashboardStats(BaseModel):
    total_conversations: int
    open_enquiries: int
    open_complaints: int
    pending_demo_requests: int
    pending_handovers: int
    published_faqs: int
    helpful_feedback: int
    not_helpful_feedback: int


# ---------------------------------------------------------------------------
# Pagination
# ---------------------------------------------------------------------------

class PaginatedResponse(BaseModel):
    total: int
    page: int
    page_size: int
    items: list
