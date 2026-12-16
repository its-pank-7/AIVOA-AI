from pydantic import BaseModel, Field
from typing import Any

class AnalyzeRequest(BaseModel):
    source_text: str = Field(min_length=20, max_length=30000)
    method: str = "5 Whys"

class InvestigationIn(BaseModel):
    deviation_id: str
    title: str
    product: str = ""
    batch_number: str = ""
    process_step: str = ""
    event_date: str = ""
    severity: str = "Medium"
    description: str = ""
    immediate_actions: str = ""
    root_causes: list[dict[str, Any]] = []
    evidence_gaps: list[str] = []
    capa: list[dict[str, Any]] = []
    five_whys: list[str] = []
    status: str = "Open"

class InvestigationOut(InvestigationIn):
    id: int
    created_at: str
