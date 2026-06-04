"""
tasks.py — 任务打卡模块

蓝图：tasks_bp, url_prefix=/api/partnerships/<pid>/tasks
"""

from datetime import datetime, date
from flask import Blueprint
from bson.objectid import ObjectId

from backend.config import get_db
from backend.achievements import check_and_award
from backend.helpers import ok, fail, require_auth, current_user_id

tasks_bp = Blueprint("tasks", __name__, url_prefix="/api/partnerships/<pid>/tasks")


@tasks_bp.route("", methods=["GET"])
@require_auth
def get_tasks(pid):
    """获取今日任务列表 — 包含双方的完成状态"""
    db = get_db()
    partnership = db.partnerships.find_one({"_id": ObjectId(pid)})
    if not partnership:
        return fail("搭档关系不存在", 404)

    user_id = current_user_id()
    templates = list(db.task_templates.find({"mode": partnership["mode"]}).sort("sort_order", 1))
    today = date.today().isoformat()

    # 找搭档 ID
    partner_id = None
    for uid in partnership.get("user_ids", []):
        if uid != user_id:
            partner_id = uid
            break

    my_tasks = []
    partner_tasks = []

    for tpl in templates:
        base = {"id": tpl["task_id"], "title": tpl["title"], "detail": tpl.get("detail", ""),
                 "pointValue": tpl.get("point_value", 10), "category": tpl.get("category", "")}

        my_rec = db.task_records.find_one({
            "partnership_id": ObjectId(pid), "user_id": user_id,
            "task_template_id": tpl["_id"], "record_date": today,
        })
        my_tasks.append({**base, "done": bool(my_rec and my_rec.get("done"))})

        if partner_id:
            p_rec = db.task_records.find_one({
                "partnership_id": ObjectId(pid), "user_id": partner_id,
                "task_template_id": tpl["_id"], "record_date": today,
            })
            partner_tasks.append({**base, "done": bool(p_rec and p_rec.get("done"))})

    partner_user = db.users.find_one({"_id": partner_id}) if partner_id else None
    return ok({
        "myTasks": my_tasks,
        "partnerTasks": partner_tasks,
        "partnerName": partner_user.get("display_name", partner_user["username"]) if partner_user else None,
    })


@tasks_bp.route("/<task_id>", methods=["PATCH"])
@require_auth
def toggle_task(pid, task_id):
    """切换任务完成状态"""
    db = get_db()
    user_id = current_user_id()
    partnership = db.partnerships.find_one({"_id": ObjectId(pid)})
    if not partnership:
        return fail("搭档关系不存在", 404)

    template = db.task_templates.find_one({
        "mode": partnership["mode"],
        "task_id": task_id,
    })
    if not template:
        return fail("任务不存在", 404)

    today = date.today().isoformat()

    record = db.task_records.find_one({
        "partnership_id": ObjectId(pid),
        "user_id": user_id,
        "task_template_id": template["_id"],
        "record_date": today,
    })

    if record:
        new_done = not record.get("done", False)
        db.task_records.update_one(
            {"_id": record["_id"]},
            {"$set": {"done": new_done, "updated_at": datetime.utcnow()}},
        )
        done = new_done
    else:
        done = True
        db.task_records.insert_one({
            "partnership_id": ObjectId(pid),
            "user_id": user_id,
            "task_template_id": template["_id"],
            "done": True,
            "record_date": today,
            "created_at": datetime.utcnow(),
            "updated_at": datetime.utcnow(),
        })

    # 更新 daily_checkin
    _update_checkin(db, pid, user_id, today)

    # 积分奖励
    point_value = template.get("point_value", 10)
    if done and not (record and record.get("done")):
        db.users.update_one({"_id": user_id}, {"$inc": {"partner_points": point_value}})
    if not done and record and record.get("done"):
        user_doc = db.users.find_one({"_id": user_id}, {"partner_points": 1})
        current_pts = user_doc.get("partner_points", 0) if user_doc else 0
        deduct = min(point_value, current_pts)
        if deduct > 0:
            db.users.update_one({"_id": user_id}, {"$inc": {"partner_points": -deduct}})

    # 检查成就
    try:
        check_and_award(db, ObjectId(pid), user_id)
    except Exception:
        pass  # 成就检查不影响主流程

    return ok({"id": task_id, "done": done})


def _update_checkin(db, pid, user_id, date_str):
    """更新每日打卡汇总"""
    from datetime import datetime

    today_tasks = list(db.task_records.find({
        "partnership_id": ObjectId(pid),
        "record_date": date_str,
    }))
    done_count = sum(1 for t in today_tasks if t.get("done"))

    db.daily_checkins.update_one(
        {"partnership_id": ObjectId(pid), "user_id": user_id, "checkin_date": date_str},
        {"$set": {
            "task_count": done_count,
            "updated_at": datetime.utcnow(),
        }},
        upsert=True,
    )

    # 更新连续天数
    _update_streak(db, pid, user_id, date_str)


def _update_streak(db, pid, user_id, date_str):
    from datetime import datetime

    record = db.streaks.find_one({"partnership_id": ObjectId(pid), "user_id": user_id})
    if not record:
        return

    today = date.fromisoformat(date_str)
    last_date = record.get("last_checkin_date")

    if last_date:
        delta = (today - date.fromisoformat(last_date)).days
        if delta == 1:
            new_streak = record.get("current_streak", 0) + 1
        elif delta == 0:
            new_streak = record.get("current_streak", 0)
        else:
            new_streak = 1
    else:
        new_streak = 1

    longest = max(new_streak, record.get("longest_streak", 0))

    db.streaks.update_one(
        {"partnership_id": ObjectId(pid), "user_id": user_id},
        {"$set": {
            "current_streak": new_streak,
            "longest_streak": longest,
            "last_checkin_date": date_str,
            "updated_at": datetime.utcnow(),
        }},
    )
