from sqlalchemy import func

from fastapi import FastAPI, UploadFile, File, HTTPException, Depends
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from sqlalchemy.orm import Session
from typing import List, Optional
import os
import uuid
import json
from datetime import datetime

from app.config import settings
from app.database import Base, engine, get_db, TeaBrick, TeaImage, DryingRoom, SprayLog
from app.schemas import (
    TeaBrickCreate, TeaBrickUpdate, TeaBrickResponse,
    ImageAnalysisResponse, BatchStatsResponse
)
from app.image_analyzer import GoldenFlowerAnalyzer
from app.humidifier import humidifier_controller

Base.metadata.create_all(bind=engine)

app = FastAPI(title="黑茶金花智能分析系统", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

os.makedirs(settings.UPLOAD_DIR, exist_ok=True)
app.mount("/uploads", StaticFiles(directory=settings.UPLOAD_DIR), name="uploads")

analyzer = GoldenFlowerAnalyzer()


@app.on_event("startup")
def init_drying_rooms():
    db = next(get_db())
    room_count = db.query(DryingRoom).count()
    if room_count == 0:
        default_rooms = [
            DryingRoom(name="烘房1号"),
            DryingRoom(name="烘房2号"),
        ]
        db.add_all(default_rooms)
        db.commit()
    db.close()


@app.get("/")
def root():
    return {
        "name": "黑茶金花智能分析系统",
        "version": "1.0.0",
        "status": "running"
    }


@app.post("/api/tea-bricks", response_model=TeaBrickResponse)
def create_tea_brick(brick: TeaBrickCreate, db: Session = Depends(get_db)):
    db_brick = TeaBrick(
        batch_number=brick.batch_number,
        brick_number=brick.brick_number,
        notes=brick.notes
    )
    db.add(db_brick)
    db.commit()
    db.refresh(db_brick)
    return db_brick


@app.get("/api/tea-bricks", response_model=List[TeaBrickResponse])
def list_tea_bricks(
    batch_number: Optional[str] = None,
    current_stage: Optional[str] = None,
    quality_level: Optional[str] = None,
    db: Session = Depends(get_db)
):
    query = db.query(TeaBrick)

    if batch_number:
        query = query.filter(TeaBrick.batch_number == batch_number)
    if current_stage:
        query = query.filter(TeaBrick.current_stage == current_stage)
    if quality_level:
        query = query.filter(TeaBrick.quality_level == quality_level)

    return query.order_by(TeaBrick.created_at.desc()).all()


@app.get("/api/tea-bricks/{brick_id}", response_model=TeaBrickResponse)
def get_tea_brick(brick_id: int, db: Session = Depends(get_db)):
    brick = db.query(TeaBrick).filter(TeaBrick.id == brick_id).first()
    if not brick:
        raise HTTPException(status_code=404, detail="茶砖未找到")
    return brick


@app.put("/api/tea-bricks/{brick_id}", response_model=TeaBrickResponse)
def update_tea_brick(
    brick_id: int,
    brick_update: TeaBrickUpdate,
    db: Session = Depends(get_db)
):
    db_brick = db.query(TeaBrick).filter(TeaBrick.id == brick_id).first()
    if not db_brick:
        raise HTTPException(status_code=404, detail="茶砖未找到")

    update_data = brick_update.dict(exclude_unset=True)
    for key, value in update_data.items():
        setattr(db_brick, key, value)

    db_brick.updated_at = datetime.utcnow()
    db.commit()
    db.refresh(db_brick)
    return db_brick


@app.delete("/api/tea-bricks/{brick_id}")
def delete_tea_brick(brick_id: int, db: Session = Depends(get_db)):
    db_brick = db.query(TeaBrick).filter(TeaBrick.id == brick_id).first()
    if not db_brick:
        raise HTTPException(status_code=404, detail="茶砖未找到")

    db_images = db.query(TeaImage).filter(TeaImage.brick_id == brick_id).all()
    for img in db_images:
        if os.path.exists(img.image_path):
            os.remove(img.image_path)
        db.delete(img)

    db.delete(db_brick)
    db.commit()
    return {"message": "茶砖已删除"}


@app.post("/api/tea-bricks/{brick_id}/analyze")
async def analyze_tea_brick_image(
    brick_id: int,
    file: UploadFile = File(...),
    db: Session = Depends(get_db)
):
    brick = db.query(TeaBrick).filter(TeaBrick.id == brick_id).first()
    if not brick:
        raise HTTPException(status_code=404, detail="茶砖未找到")

    ext = file.filename.split(".")[-1].lower()
    if ext not in settings.ALLOWED_EXTENSIONS:
        raise HTTPException(
            status_code=400,
            detail=f"不支持的文件格式，仅支持: {', '.join(settings.ALLOWED_EXTENSIONS)}"
        )

    max_size_bytes = settings.MAX_UPLOAD_SIZE_MB * 1024 * 1024
    contents = await file.read()

    if len(contents) > max_size_bytes:
        raise HTTPException(
            status_code=413,
            detail=f"文件大小超过限制，最大允许 {settings.MAX_UPLOAD_SIZE_MB}MB"
        )

    file_name = f"{brick_id}_{uuid.uuid4()}.{ext}"
    file_path = os.path.join(settings.UPLOAD_DIR, file_name)

    with open(file_path, "wb") as f:
        f.write(contents)

    try:
        analysis = analyzer.analyze_image(file_path)
    except Exception as e:
        os.remove(file_path)
        raise HTTPException(status_code=500, detail=f"图像分析失败: {str(e)}")

    report = analyzer.generate_analysis_report(analysis)

    db_image = TeaImage(
        brick_id=brick_id,
        image_path=file_path,
        flower_count=analysis['flower_count'],
        average_size=analysis['average_radius'],
        density=analysis['density'],
        quality_score=analysis['quality_score'],
        quality_level=analysis['quality_level'],
        analysis_details=report
    )
    db.add(db_image)

    brick.golden_flower_score = analysis['quality_score']
    brick.golden_flower_density = analysis['density']
    brick.quality_level = analysis['quality_level']
    if analysis['quality_score'] >= 60:
        brick.current_stage = "flowering_completed"
    brick.updated_at = datetime.utcnow()

    db.commit()
    db.refresh(db_image)
    db.refresh(brick)

    return {
        "id": db_image.id,
        "brick_id": brick_id,
        "flower_count": analysis['flower_count'],
        "average_size": analysis['average_radius'],
        "density": analysis['density'],
        "quality_score": analysis['quality_score'],
        "quality_level": analysis['quality_level'],
        "quality_level_text": analyzer._translate_level(analysis['quality_level']),
        "image_url": f"/uploads/{file_name}",
        "analysis_details": report,
        "analysis_time": analysis.get('analysis_time', 0)
    }


@app.get("/api/tea-bricks/{brick_id}/images", response_model=List[ImageAnalysisResponse])
def get_brick_images(brick_id: int, db: Session = Depends(get_db)):
    images = db.query(TeaImage).filter(
        TeaImage.brick_id == brick_id
    ).order_by(TeaImage.created_at.desc()).all()
    return images


@app.get("/api/batches")
def list_batches(db: Session = Depends(get_db)):
    batches = db.query(TeaBrick.batch_number).distinct().all()
    return {"batches": [b[0] for b in batches]}


@app.get("/api/batches/{batch_number}/stats", response_model=BatchStatsResponse)
def get_batch_stats(batch_number: str, db: Session = Depends(get_db)):
    bricks = db.query(TeaBrick).filter(TeaBrick.batch_number == batch_number).all()

    if not bricks:
        raise HTTPException(status_code=404, detail="批次未找到")

    stats = {
        "batch_number": batch_number,
        "total_bricks": len(bricks),
        "excellent_count": 0,
        "good_count": 0,
        "medium_count": 0,
        "poor_count": 0,
        "very_poor_count": 0,
        "pending_count": 0,
        "average_score": None
    }

    scores = []
    for brick in bricks:
        if brick.quality_level == "excellent":
            stats["excellent_count"] += 1
        elif brick.quality_level == "good":
            stats["good_count"] += 1
        elif brick.quality_level == "medium":
            stats["medium_count"] += 1
        elif brick.quality_level == "poor":
            stats["poor_count"] += 1
        elif brick.quality_level == "very_poor":
            stats["very_poor_count"] += 1
        else:
            stats["pending_count"] += 1

        if brick.golden_flower_score is not None:
            scores.append(brick.golden_flower_score)

    if scores:
        stats["average_score"] = sum(scores) / len(scores)

    return stats


@app.get("/api/dashboard/stats")
def get_dashboard_stats(db: Session = Depends(get_db)):
    total_bricks = db.query(TeaBrick).count()
    total_images = db.query(TeaImage).count()

    quality_counts = db.query(
        TeaBrick.quality_level,
        func.count(TeaBrick.id)
    ).group_by(TeaBrick.quality_level).all()

    stage_counts = db.query(
        TeaBrick.current_stage,
        func.count(TeaBrick.id)
    ).group_by(TeaBrick.current_stage).all()

    return {
        "total_bricks": total_bricks,
        "total_images": total_images,
        "quality_distribution": {
            level: count for level, count in quality_counts
        },
        "stage_distribution": {
            stage: count for stage, count in stage_counts
        }
    }


@app.get("/api/drying-rooms")
def list_drying_rooms(db: Session = Depends(get_db)):
    rooms = db.query(DryingRoom).all()
    return [
        {
            "id": room.id,
            "name": room.name,
            "current_humidity": room.current_humidity,
            "current_temperature": room.current_temperature,
            "humidifier_status": room.humidifier_status,
            "auto_spray_enabled": room.auto_spray_enabled,
            "last_spray_time": room.last_spray_time.isoformat() if room.last_spray_time else None,
        }
        for room in rooms
    ]


@app.get("/api/drying-rooms/{room_id}")
def get_drying_room(room_id: int, db: Session = Depends(get_db)):
    room = db.query(DryingRoom).filter(DryingRoom.id == room_id).first()
    if not room:
        raise HTTPException(status_code=404, detail="烘房不存在")
    return {
        "id": room.id,
        "name": room.name,
        "current_humidity": room.current_humidity,
        "current_temperature": room.current_temperature,
        "humidifier_status": room.humidifier_status,
        "auto_spray_enabled": room.auto_spray_enabled,
        "last_spray_time": room.last_spray_time.isoformat() if room.last_spray_time else None,
    }


@app.post("/api/drying-rooms/{room_id}/toggle-auto-spray")
async def toggle_auto_spray(room_id: int, db: Session = Depends(get_db)):
    room = db.query(DryingRoom).filter(DryingRoom.id == room_id).first()
    if not room:
        raise HTTPException(status_code=404, detail="烘房不存在")

    room.auto_spray_enabled = not room.auto_spray_enabled
    room.updated_at = datetime.utcnow()
    db.commit()
    db.refresh(room)

    return {
        "id": room.id,
        "name": room.name,
        "auto_spray_enabled": room.auto_spray_enabled,
        "message": "自动喷雾已开启" if room.auto_spray_enabled else "自动喷雾已关闭"
    }


@app.post("/api/drying-rooms/{room_id}/spray")
async def trigger_spray(
    room_id: int,
    duration: Optional[int] = None,
    db: Session = Depends(get_db)
):
    result = await humidifier_controller.trigger_spray(
        db, room_id,
        trigger_type="manual",
        reason="手动触发喷雾",
        duration=duration
    )

    if not result["success"]:
        raise HTTPException(status_code=400, detail=result["message"])

    return result


@app.post("/api/drying-rooms/{room_id}/stop-spray")
async def stop_spray(room_id: int, db: Session = Depends(get_db)):
    result = await humidifier_controller.stop_spray(db, room_id)

    if not result["success"]:
        raise HTTPException(status_code=400, detail=result["message"])

    return result


@app.post("/api/drying-rooms/{room_id}/environment")
def update_environment(
    room_id: int,
    humidity: float,
    temperature: float,
    db: Session = Depends(get_db)
):
    room = humidifier_controller.update_environment(db, room_id, humidity, temperature)
    if not room:
        raise HTTPException(status_code=404, detail="烘房不存在")

    auto_result = humidifier_controller.check_and_auto_spray(db, room)
    if auto_result and auto_result.get("should_spray"):
        import asyncio
        loop = asyncio.get_event_loop()
        if loop.is_running():
            asyncio.ensure_future(
                humidifier_controller.trigger_spray(
                    db, room_id,
                    trigger_type=auto_result["trigger_type"],
                    reason=auto_result["reason"]
                )
            )

    return {
        "id": room.id,
        "name": room.name,
        "current_humidity": room.current_humidity,
        "current_temperature": room.current_temperature,
        "humidifier_status": room.humidifier_status,
    }


@app.get("/api/drying-rooms/{room_id}/spray-logs")
def get_spray_logs(room_id: int, db: Session = Depends(get_db)):
    logs = db.query(SprayLog).filter(
        SprayLog.room_id == room_id
    ).order_by(SprayLog.created_at.desc()).limit(20).all()

    return [
        {
            "id": log.id,
            "trigger_type": log.trigger_type,
            "reason": log.reason,
            "duration_seconds": log.duration_seconds,
            "humidity_before": log.humidity_before,
            "temperature_before": log.temperature_before,
            "created_at": log.created_at.isoformat(),
        }
        for log in logs
    ]


@app.get("/api/dashboard/environment-status")
def get_environment_status(db: Session = Depends(get_db)):
    rooms = db.query(DryingRoom).all()

    slow_growth_count = db.query(TeaBrick).filter(
        TeaBrick.current_stage.in_(["drying", "flowering"]),
        TeaBrick.golden_flower_score.isnot(None),
        TeaBrick.golden_flower_score < settings.SLOW_GROWTH_SCORE_THRESHOLD
    ).count()

    return {
        "drying_rooms": [
            {
                "id": room.id,
                "name": room.name,
                "humidity": room.current_humidity,
                "temperature": room.current_temperature,
                "humidifier_status": room.humidifier_status,
                "auto_spray_enabled": room.auto_spray_enabled,
            }
            for room in rooms
        ],
        "slow_growth_count": slow_growth_count,
        "humidity_threshold": settings.MIN_HUMIDITY_THRESHOLD,
        "temperature_threshold": settings.MIN_TEMPERATURE,
    }


if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
