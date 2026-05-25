from pydantic import BaseModel
from typing import Optional
from datetime import datetime


class TeaBrickCreate(BaseModel):
    batch_number: str
    brick_number: str
    notes: Optional[str] = None


class TeaBrickUpdate(BaseModel):
    current_stage: Optional[str] = None
    golden_flower_score: Optional[float] = None
    golden_flower_density: Optional[float] = None
    quality_level: Optional[str] = None
    notes: Optional[str] = None


class TeaBrickResponse(BaseModel):
    id: int
    batch_number: str
    brick_number: str
    drying_start_date: datetime
    current_stage: str
    golden_flower_score: Optional[float] = None
    golden_flower_density: Optional[float] = None
    quality_level: Optional[str] = None
    notes: Optional[str] = None
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True


class ImageAnalysisResponse(BaseModel):
    id: int
    brick_id: int
    flower_count: int
    average_size: float
    density: float
    quality_score: float
    quality_level: str
    analysis_details: Optional[str] = None
    created_at: datetime

    class Config:
        from_attributes = True


class BatchStatsResponse(BaseModel):
    batch_number: str
    total_bricks: int
    excellent_count: int
    good_count: int
    medium_count: int
    poor_count: int
    very_poor_count: int
    pending_count: int
    average_score: Optional[float] = None
