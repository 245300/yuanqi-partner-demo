"""
events.py — SSE 实时事件推送（改进版）

核心改进：
  1. 比较任务"完成状态哈希"而非单纯计数 — toggle 会触发事件
  2. 事件携带完整数据 — 客户端无需二次请求
  3. 每次推送包含 tasks、nudge、stats、points
"""

import time
import json
from datetime import datetime, date, timedelta
from flask import Blueprint, Response, stream_with_context, request
from bson.objectid import ObjectId

from backend.config import get_db
from backend.helpers import ok, fail

events_bp = Blueprint("events", __name__, url_prefix="/api/partnerships/<pid>/events")


def _task_hash(db, pid, today):
    """双方任务完成状态哈希"""
    all_records = list(db.task_records.find({
        "partnership_id": ObjectId(pid),
        "record_date": today,
    }, {"user_id": 1, "task_template_id": 1, "done": 1}).sort(["user_id", "task_template_id"], 1))
    return ",".join(f"{r['user_id']}:{r['task_template_id']}:{1 if r.get('done') else 0}" for r in all_records)


def _get_tasks_for_user(db, pid, mode, today, uid):
    """获取某用户的任务列表"""
    templates = list(db.task_templates.find({"mode": mode}).sort("sort_order", 1))
    results = []
    for tpl in templates:
        record = db.task_records.find_one({
            "partnership_id": ObjectId(pid), "user_id": uid,
            "task_template_id": tpl["_id"], "record_date": today,
        })
        results.append({
            "id": tpl["task_id"], "title": tpl["title"], "detail": tpl.get("detail", ""),
            "done": bool(record and record.get("done")),
            "pointValue": tpl.get("point_value", 10), "category": tpl.get("category", ""),
        })
    return results


def _get_stats_data(db, pid, user_id):
    """获取统计摘要"""
    today = date.today()
    streak_doc = db.streaks.find_one({"partnership_id": ObjectId(pid), "user_id": user_id})
    streak = streak_doc.get("current_streak", 0) if streak_doc else 0

    # 热力图（近 21 天）
    heatmap = []
    for i in range(20, -1, -1):
        d = today - timedelta(days=i)
        ds = d.isoformat()
        checkin = db.daily_checkins.find_one({
            "partnership_id": ObjectId(pid),
            "checkin_date": ds,
        })
        heatmap.append({
            "day": 21 - i,
            "date": ds,
            "active": checkin is not None and checkin.get("task_count", 0) > 0,
        })

    return {"streak": streak, "heatmap": heatmap}


@events_bp.route("", methods=["GET"])
def sse_events(pid):
    token = request.args.get("token", "")
    if not token:
        return fail("缺少 token 参数", 401)

    db = get_db()
    session = db.sessions.find_one({
        "token": token,
        "expires_at": {"$gt": datetime.utcnow()},
    })
    if not session:
        return fail("token 无效或已过期", 401)

    user_id = session["user_id"]
    partnership = db.partnerships.find_one({"_id": ObjectId(pid)})
    if not partnership or user_id not in partnership.get("user_ids", []):
        return fail("无权访问", 403)

    mode = partnership["mode"]
    today_str = date.today().isoformat()

    # 找到搭档
    partner_id = None
    for uid in partnership.get("user_ids", []):
        if uid != user_id:
            partner_id = uid
            break

    def generate():
        last_task_hash = None
        last_nudge_count = None
        last_stats_hash = None

        while True:
            try:
                # 任务状态哈希（toggle 会改变）
                task_hash = _task_hash(db, pid, today_str)

                # 提醒变更
                today_start = datetime.utcnow().replace(hour=0, minute=0, second=0, microsecond=0)
                nudge_count = db.nudges.count_documents({
                    "partnership_id": ObjectId(pid),
                    "created_at": {"$gte": today_start},
                })

                # 统计变更（streak + heatmap）
                stats = _get_stats_data(db, pid, user_id)
                stats_str = json.dumps(stats, sort_keys=True)

                payload = {}
                should_send = False

                if last_task_hash is not None and task_hash != last_task_hash:
                    payload["tasks"] = _get_tasks_for_user(db, pid, mode, today_str, user_id)
                    if partner_id:
                        payload["partnerTasks"] = _get_tasks_for_user(db, pid, mode, today_str, partner_id)
                    should_send = True

                if nudge_count != last_nudge_count:
                    # 获取搭档发来的提醒（当前用户的未读通知数）
                    partner_nudges = 0
                    if partner_id:
                        partner_nudges = db.nudges.count_documents({
                            "partnership_id": ObjectId(pid),
                            "sender_id": partner_id,
                            "status": "sent",
                            "created_at": {"$gte": today_start},
                        })
                    payload["nudge"] = partner_nudges > 0
                    # 搭档发送提醒 → 通知变更
                    if partner_id:
                        notif_count = db.nudges.count_documents({
                            "partnership_id": ObjectId(pid),
                            "sender_id": partner_id,
                            "status": "sent",
                        })
                        payload["notification_count"] = notif_count
                    should_send = True
                else:
                    # 每次都查通知
                    if partner_id:
                        notif_count = db.nudges.count_documents({
                            "partnership_id": ObjectId(pid),
                            "sender_id": partner_id,
                            "status": "sent",
                        })
                        payload["notification_count"] = notif_count

                # 始终推送统计（轻量）
                payload["streak"] = stats["streak"]
                payload["heatmap"] = stats["heatmap"]

                # 积分
                user_doc = db.users.find_one({"_id": user_id}, {"partner_points": 1})
                payload["partner_points"] = user_doc.get("partner_points", 0) if user_doc else 0

                last_task_hash = task_hash
                last_nudge_count = nudge_count

                if should_send or last_task_hash is None:
                    yield f"event: sync\ndata: {json.dumps(payload, ensure_ascii=False)}\n\n"
                else:
                    yield ": heartbeat\n\n"

            except GeneratorExit:
                break
            except Exception:
                yield ": error\n\n"

            time.sleep(1)

    return Response(
        stream_with_context(generate()),
        mimetype="text/event-stream",
        headers={
            "Cache-Control": "no-cache",
            "Connection": "keep-alive",
            "X-Accel-Buffering": "no",
        },
    )
