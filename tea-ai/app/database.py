from sqlalchemy import create_engine, Column, Integer, String, Float, DateTime, Text, Boolean
from sqlalchemy.ext.declarative import declarative_base
from sqlalchemy.orm import sessionmaker
from datetime import datetime

from app.config import settings

engine = create_engine(
    settings.DATABASE_URL,
    connect_args={"check_same_thread": False}
)

SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
Base = declarative_base()


class TeaBrick(Base):
    __tablename__ = "tea_bricks"

    id = Column(Integer, primary_key=True, index=True)
    batch_number = Column(String, index=True, nullable=False)
    brick_number = Column(String, index=True, nullable=False)
    drying_start_date = Column(DateTime, default=datetime.utcnow)
    current_stage = Column(String, default="drying")
    golden_flower_score = Column(Float, nullable=True)
    golden_flower_density = Column(Float, nullable=True)
    quality_level = Column(String, nullable=True)
    notes = Column(Text, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)


class TeaImage(Base):
    __tablename__ = "tea_images"

    id = Column(Integer, primary_key=True, index=True)
    brick_id = Column(Integer, nullable=False)
    image_path = Column(String, nullable=False)
    flower_count = Column(Integer, default=0)
    average_size = Column(Float, default=0)
    density = Column(Float, default=0)
    quality_score = Column(Float, default=0)
    quality_level = Column(String, default="pending")
    analysis_details = Column(Text, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)


class DryingRoom(Base):
    __tablename__ = "drying_rooms"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String, nullable=False, default="烘房1号")
    current_humidity = Column(Float, default=70.0)
    current_temperature = Column(Float, default=27.0)
    humidifier_status = Column(String, default="off")
    auto_spray_enabled = Column(Boolean, default=False)
    last_spray_time = Column(DateTime, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)


class SprayLog(Base):
    __tablename__ = "spray_logs"

    id = Column(Integer, primary_key=True, index=True)
    room_id = Column(Integer, nullable=False)
    trigger_type = Column(String, nullable=False)
    reason = Column(Text, nullable=True)
    duration_seconds = Column(Integer, default=300)
    humidity_before = Column(Float, nullable=True)
    temperature_before = Column(Float, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)


class EnvironmentLog(Base):
    __tablename__ = "environment_logs"

    id = Column(Integer, primary_key=True, index=True)
    room_id = Column(Integer, nullable=False)
    humidity = Column(Float, nullable=False)
    temperature = Column(Float, nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow)


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
