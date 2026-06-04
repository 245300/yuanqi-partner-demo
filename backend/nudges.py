"""
nudges.py — 元气提醒模块

蓝图：nudges_bp, url_prefix=/api/partnerships/<pid>/nudge
"""

from datetime import datetime
from flask import Blueprint
from bson.objectid import ObjectId

from backend.config import get_db
from backend.helpers import ok, fail, require_auth, current_user_id

nudges_bp = Blueprint("nudges", __name__, url_prefix="/api/partnerships/<pid>/nudge")


@nudges_bp.route("", methods=["GET"])
@require_auth
def get_nudge(pid):
    """获取今日是否已发送提醒"""
    db = get_db()
    user_id = current_user_id()
    today_start = datetime.utcnow().replace(hour=0, minute=0, second=0, microsecond=0)

    nudge = db.nudges.find_one({
        "partnership_id": ObjectId(pid),
        "sender_id": user_id,
        "created_at": {"$gte": today_start},
    })
    return ok({"sent": nudge is not None})


@nudges_bp.route("", methods=["POST"])
@require_auth
def toggle_nudge(pid):
    """切换提醒发送/取消"""
    db = get_db()
    user_id = current_user_id()
    today_start = datetime.utcnow().replace(hour=0, minute=0, second=0, microsecond=0)

    existing = db.nudges.find_one({
        "partnership_id": ObjectId(pid),
        "sender_id": user_id,
        "created_at": {"$gte": today_start},
    })

    if existing:
        db.nudges.delete_one({"_id": existing["_id"]})
        return ok({"sent": False})
    else:
        db.nudges.insert_one({
            "partnership_id": ObjectId(pid),
            "sender_id": user_id,
            "status": "sent",
            "created_at": datetime.utcnow(),
        })
        return ok({"sent": True})
