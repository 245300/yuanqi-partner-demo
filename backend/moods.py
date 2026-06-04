"""
moods.py — 心情记录模块

蓝图：moods_bp, url_prefix=/api/partnerships/<pid>/mood
"""

from datetime import datetime, date
from flask import Blueprint, request
from bson.objectid import ObjectId

from backend.config import get_db
from backend.helpers import ok, fail, require_auth, current_user_id

moods_bp = Blueprint("moods", __name__, url_prefix="/api/partnerships/<pid>/mood")


@moods_bp.route("", methods=["GET"])
@require_auth
def get_mood(pid):
    """获取当前用户今日心情"""
    db = get_db()
    user_id = current_user_id()
    today = date.today().isoformat()

    record = db.mood_records.find_one({
        "partnership_id": ObjectId(pid),
        "user_id": user_id,
        "record_date": today,
    })
    return ok({"mood": record["mood_id"] if record else "bright"})


@moods_bp.route("", methods=["PUT"])
@require_auth
def set_mood(pid):
    """设置今日心情

    请求体: { "mood": "bright" }
    """
    data = request.get_json()
    if not data or not data.get("mood"):
        return fail("请选择心情")

    mood_id = data["mood"]
    valid_moods = {"bright", "calm", "tired", "low", "good"}
    if mood_id not in valid_moods:
        return fail("无效的心情值")

    db = get_db()
    user_id = current_user_id()
    today = date.today().isoformat()

    db.mood_records.update_one(
        {"partnership_id": ObjectId(pid), "user_id": user_id, "record_date": today},
        {"$set": {
            "mood_id": mood_id,
            "created_at": datetime.utcnow(),
        }},
        upsert=True,
    )

    # 更新 daily_checkin 的心情标记
    db.daily_checkins.update_one(
        {"partnership_id": ObjectId(pid), "user_id": user_id, "checkin_date": today},
        {"$set": {"mood_recorded": True, "updated_at": datetime.utcnow()}},
        upsert=True,
    )

    return ok({"mood": mood_id})
