"""
settings.py — 用户偏好设置模块

蓝图：settings_bp, url_prefix=/api/settings
"""

from flask import Blueprint, request
from bson.objectid import ObjectId

from backend.config import get_db
from backend.helpers import ok, fail, require_auth, current_user_id

settings_bp = Blueprint("settings", __name__, url_prefix="/api/settings")


@settings_bp.route("", methods=["GET"])
@require_auth
def get_settings():
    """获取当前用户设置"""
    db = get_db()
    settings = db.settings.find_one({"user_id": current_user_id()})
    if not settings:
        return ok({
            "dailyReminder": True,
            "partnerHelp": True,
            "themeFollow": True,
        })
    return ok({
        "dailyReminder": bool(settings.get("daily_reminder", True)),
        "partnerHelp": bool(settings.get("partner_help", True)),
        "themeFollow": bool(settings.get("theme_follow", True)),
    })


@settings_bp.route("", methods=["PUT"])
@require_auth
def update_settings():
    """更新设置

    请求体: { "dailyReminder": false }
    """
    data = request.get_json()
    if not data:
        return fail("请提供设置项")

    db = get_db()
    user_id = current_user_id()

    update = {}
    valid_keys = {"dailyReminder", "partnerHelp", "themeFollow"}
    mongo_map = {
        "dailyReminder": "daily_reminder",
        "partnerHelp": "partner_help",
        "themeFollow": "theme_follow",
    }

    for key, value in data.items():
        if key in valid_keys and isinstance(value, bool):
            update[mongo_map[key]] = value

    if not update:
        return fail("没有有效的设置项")

    db.settings.update_one(
        {"user_id": user_id},
        {"$set": update},
        upsert=True,
    )

    return ok({"updated": list(data.keys())})
