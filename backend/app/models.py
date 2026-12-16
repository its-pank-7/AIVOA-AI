from datetime import datetime, timezone
from sqlalchemy import DateTime, Integer, String, Text
from sqlalchemy.orm import Mapped, mapped_column
from .database import Base

class Investigation(Base):
    __tablename__ = "investigations"
    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    deviation_id: Mapped[str] = mapped_column(String(80), unique=True, index=True)
    title: Mapped[str] = mapped_column(String(240))
    product: Mapped[str] = mapped_column(String(160), default="")
    batch_number: Mapped[str] = mapped_column(String(100), default="")
    process_step: Mapped[str] = mapped_column(String(160), default="")
    event_date: Mapped[str] = mapped_column(String(40), default="")
    severity: Mapped[str] = mapped_column(String(40), default="Medium")
    description: Mapped[str] = mapped_column(Text, default="")
    immediate_actions: Mapped[str] = mapped_column(Text, default="")
    root_causes_json: Mapped[str] = mapped_column(Text, default="[]")
    evidence_gaps_json: Mapped[str] = mapped_column(Text, default="[]")
    capa_json: Mapped[str] = mapped_column(Text, default="[]")
    five_whys_json: Mapped[str] = mapped_column(Text, default="[]")
    status: Mapped[str] = mapped_column(String(40), default="Open")
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc))
