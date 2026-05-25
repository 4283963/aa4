import time
import asyncio
from datetime import datetime
from typing import Optional, Dict, Any
from sqlalchemy.orm import Session

from app.database import DryingRoom, SprayLog, EnvironmentLog
from app.config import settings


class HumidifierController:
    def __init__(self):
        self._running = False
        self._active_tasks: Dict[int, asyncio.Task] = {}

    async def trigger_spray(
        self,
        db: Session,
        room_id: int,
        trigger_type: str = "manual",
        reason: Optional[str] = None,
        duration: Optional[int] = None
    ) -> Dict[str, Any]:
        if duration is None:
            duration = settings.HUMIDIFIER_DURATION_SECONDS

        room = db.query(DryingRoom).filter(DryingRoom.id == room_id).first()
        if not room:
            return {"success": False, "message": "烘房不存在"}

        if room.humidifier_status == "on":
            return {"success": False, "message": "加湿器已在工作中"}

        room.humidifier_status = "on"
        room.last_spray_time = datetime.utcnow()
        room.updated_at = datetime.utcnow()

        spray_log = SprayLog(
            room_id=room_id,
            trigger_type=trigger_type,
            reason=reason,
            duration_seconds=duration,
            humidity_before=room.current_humidity,
            temperature_before=room.current_temperature
        )
        db.add(spray_log)
        db.commit()

        if room_id in self._active_tasks:
            self._active_tasks[room_id].cancel()

        task = asyncio.create_task(self._auto_stop_humidifier(db, room_id, duration))
        self._active_tasks[room_id] = task

        return {
            "success": True,
            "message": "喷雾已启动",
            "duration": duration,
            "room_id": room_id
        }

    async def _auto_stop_humidifier(self, db: Session, room_id: int, duration: int):
        try:
            await asyncio.sleep(duration)
            room = db.query(DryingRoom).filter(DryingRoom.id == room_id).first()
            if room and room.humidifier_status == "on":
                room.humidifier_status = "off"
                room.updated_at = datetime.utcnow()
                db.commit()
        except asyncio.CancelledError:
            pass

    async def stop_spray(self, db: Session, room_id: int) -> Dict[str, Any]:
        room = db.query(DryingRoom).filter(DryingRoom.id == room_id).first()
        if not room:
            return {"success": False, "message": "烘房不存在"}

        room.humidifier_status = "off"
        room.updated_at = datetime.utcnow()

        if room_id in self._active_tasks:
            self._active_tasks[room_id].cancel()
            del self._active_tasks[room_id]

        db.commit()
        return {"success": True, "message": "喷雾已停止"}

    def check_and_auto_spray(self, db: Session, room: DryingRoom) -> Optional[Dict[str, Any]]:
        if not room.auto_spray_enabled:
            return None

        if room.humidifier_status == "on":
            return None

        low_humidity = room.current_humidity < settings.MIN_HUMIDITY_THRESHOLD
        low_temperature = room.current_temperature < settings.MIN_TEMPERATURE

        slow_growth = self._check_slow_growth(db, room)

        if low_humidity and slow_growth:
            reason_parts = []
            if low_humidity:
                reason_parts.append(f"湿度过低({room.current_humidity:.1f}%)")
            if slow_growth:
                reason_parts.append("金花生长缓慢")

            reason = "自动喷雾: " + "，".join(reason_parts)

            return {
                "should_spray": True,
                "reason": reason,
                "trigger_type": "auto",
                "room_id": room.id
            }

        return None

    def _check_slow_growth(self, db: Session, room: DryingRoom) -> bool:
        from app.database import TeaBrick

        recent_bricks = db.query(TeaBrick).filter(
            TeaBrick.current_stage.in_(["drying", "flowering"]),
            TeaBrick.golden_flower_score.isnot(None),
            TeaBrick.golden_flower_score < settings.SLOW_GROWTH_SCORE_THRESHOLD
        ).limit(5).all()

        return len(recent_bricks) > 0

    def update_environment(
        self,
        db: Session,
        room_id: int,
        humidity: float,
        temperature: float
    ) -> DryingRoom:
        room = db.query(DryingRoom).filter(DryingRoom.id == room_id).first()
        if not room:
            return None

        room.current_humidity = humidity
        room.current_temperature = temperature
        room.updated_at = datetime.utcnow()

        env_log = EnvironmentLog(
            room_id=room_id,
            humidity=humidity,
            temperature=temperature
        )
        db.add(env_log)
        db.commit()
        db.refresh(room)

        return room


humidifier_controller = HumidifierController()
