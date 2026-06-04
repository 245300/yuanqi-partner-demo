"""
achievements.py — 成就/徽章系统

成就列表:
  first_week     — 崭新开始: 连续打卡 7 天
  moonwalker     — 月下漫步者: 连续打卡 30 天
  double_trouble — 双人成行: 两人同日完成所有任务 7 天
  early_bird     — 早鸟先锋: 累计 10 次早起打卡
  cheerleader    — 元气啦啦队: 累计发送 50 次提醒
  bond           — 心有灵犀: 累计 30 天打卡
"""

from datetime import datetime
from flask import Blueprint, request
from bson.objectid import ObjectId

from backend.config import get_db
from backend.helpers import ok, fail, require_auth, current_user_id

achievements_bp = Blueprint("achievements", __name__, url_prefix="/api/partnerships/<pid>/achievements")

ACHIEVEMENT_DEFS = [
    {"achievement_id": "first_week",     "name": "崭新开始",   "description": "连续打卡 7 天",    "icon": "star",    "condition_type": "streak_days",  "condition_value": 7,   "sort_order": 1},
    {"achievement_id": "moonwalker",     "name": "月下漫步者", "description": "连续打卡 30 天",   "icon": "moon",    "condition_type": "streak_days",  "condition_value": 30,  "sort_order": 2},
    {"achievement_id": "bond",           "name": "心有灵犀",   "description": "累计 30 天打卡",   "icon": "heart",   "condition_type": "total_days",   "condition_value": 30,  "sort_order": 3},
    {"achievement_id": "early_bird",     "name": "早鸟先锋",   "description": "累计 10 次早起打卡","icon": "sun",    "condition_type": "task_completions", "condition_value": 10, "sort_order": 4},
    {"achievement_id": "cheerleader",    "name": "元气啦啦队", "description": "累计发送 50 次提醒","icon": "bell",   "condition_type": "nudges_sent",  "condition_value": 50,  "sort_order": 5},
    {"achievement_id": "double_trouble", "name": "双人成行",   "description": "两人同日完成 7 天", "icon": "users",  "condition_type": "both_done",    "condition_value": 7,   "sort_order": 6},
]


def ensure_achievement_defs(db):
    """确保成就定义存在"""
    for adef in ACHIEVEMENT_DEFS:
        db.achievement_definitions.update_one(
            {"achievement_id": adef["achievement_id"]},
            {"$setOnInsert": adef},
            upsert=True,
        )


def get_definition_map(db):
    """获取成就定义 map"""
    defs = db.achievement_definitions.find()
    return {d["achievement_id"]: d for d in defs}


def check_and_award(db, partnership_id, user_id, partner_id=None):
    """检查并授予新成就"""
    defs = get_definition_map(db)
    earned_ids = set(
        a["achievement_id"] for a in db.achievements.find({
            "partnership_id": partnership_id,
            "user_id": user_id,
        })
    )

    newly_earned = []

    streak_doc = db.streaks.find_one({"partnership_id": partnership_id, "user_id": user_id})
    current_streak = streak_doc.get("current_streak", 0) if streak_doc else 0

    # 累计打卡天数
    total_checkins = db.daily_checkins.count_documents({
        "partnership_id": partnership_id,
        "user_id": user_id,
    })

    # 早起打卡次数（task_id == "wake" 完成次数）
    early_count = 0
    wake_tpl = db.task_templates.find_one({"task_id": "wake"})
    if wake_tpl:
        early_count = db.task_records.count_documents({
            "partnership_id": partnership_id,
            "task_template_id": wake_tpl["_id"],
            "completed_by": user_id,
            "done": True,
        })

    # 发送提醒次数
    nudge_count = db.nudges.count_documents({"partnership_id": partnership_id, "sender_id": user_id})

    for adef in defs.values():
        aid = adef["achievement_id"]
        if aid in earned_ids:
            continue

        earned = False
        val = adef["condition_value"]

        if adef["condition_type"] == "streak_days" and current_streak >= val:
            earned = True
        elif adef["condition_type"] == "total_days" and total_checkins >= val:
            earned = True
        elif adef["condition_type"] == "task_completions" and early_count >= val:
            earned = True
        elif adef["condition_type"] == "nudges_sent" and nudge_count >= val:
            earned = True

        if earned:
            db.achievements.insert_one({
                "partnership_id": partnership_id,
                "user_id": user_id,
                "achievement_id": aid,
                "earned_at": datetime.utcnow(),
            })
            newly_earned.append(aid)

    return newly_earned


@achievements_bp.route("", methods=["GET"])
@require_auth
def get_achievements(pid):
    """获取已获得的成就列表"""
    db = get_db()
    user_id = current_user_id()
    earned = list(db.achievements.find({
        "partnership_id": ObjectId(pid),
        "user_id": user_id,
    }).sort("earned_at", -1))
    return ok([_fmt_achievement(a) for a in earned])


@achievements_bp.route("/definitions", methods=["GET"])
@require_auth
def get_achievement_definitions(pid):
    """获取所有成就定义（含是否已获得）"""
    db = get_db()
    ensure_achievement_defs(db)
    user_id = current_user_id()
    defs = list(db.achievement_definitions.find().sort("sort_order", 1))
    earned_ids = set(
        a["achievement_id"] for a in db.achievements.find({
            "partnership_id": ObjectId(pid),
            "user_id": user_id,
        })
    )
    return ok([{
        "id": d["achievement_id"],
        "name": d["name"],
        "description": d["description"],
        "icon": d.get("icon", ""),
        "earned": d["achievement_id"] in earned_ids,
    } for d in defs])


def _fmt_achievement(a):
    return {
        "id": a["achievement_id"],
        "earnedAt": a["earned_at"].isoformat() if a.get("earned_at") else None,
    }
