"""
partnerships.py — 搭档关系模块

蓝图：partnerships_bp, url_prefix=/api/partnerships

流程说明：
  1. 用户A 选择关系 → POST /api/partnerships → 创建 inviting 状态 + 返回邀请码
  2. 用户B 输入邀请码 → POST /api/partnerships/join → 绑定为搭档，状态 → active
  3. 双方均可调用 GET /api/partnerships/current 查看状态
"""

from datetime import datetime, date, timedelta
from flask import Blueprint, request, Response
from bson.objectid import ObjectId

from backend.config import get_db
from backend.helpers import ok, fail, require_auth, current_user_id, current_user, generate_token

partnerships_bp = Blueprint("partnerships", __name__, url_prefix="/api/partnerships")

# 关系模式的默认搭档名称映射
MODE_PAIR_NAMES = {
    "couple":   {"self": "小元", "partner": "小气"},
    "buddy":    {"self": "阿杰", "partner": "阿航"},
    "bestie":   {"self": "糖糖", "partner": "柚柚"},
    "roommate": {"self": "阿宁", "partner": "小鹿"},
}


# ============================================================
# 创建搭档关系（邀请方）
# ============================================================

@partnerships_bp.route("", methods=["POST"])
@require_auth
def create_partnership():
    """创建搭档邀请

    请求体: { "mode": "couple" }
    返回:   { partnership, user, inviteCode }
    """
    data = request.get_json()
    if not data or not data.get("mode"):
        return fail("请选择关系模式")

    mode = data["mode"]
    if mode not in ("couple", "buddy", "bestie", "roommate"):
        return fail("无效的关系模式")

    db = get_db()
    user_id = current_user_id()
    user = current_user()

    # 检查是否已有同模式的未结束关系
    existing = db.partnerships.find_one({
        "user_ids": user_id,
        "mode": mode,
        "status": {"$in": ["inviting", "active"]},
    })
    if existing:
        # 如果是活跃关系 → 拒绝
        if existing["status"] == "active":
            return fail(f"你已有一个{mode}模式的搭档关系")
        # 如果是邀请中 → 返回已有的邀请码（不创建新的）
        return ok({
            "mode": mode,
            "partnership": _fmt(existing),
            "inviteCode": existing.get("invite_code"),
            "user": {
                "id": str(user["_id"]),
                "name": user.get("display_name", user["username"]),
            },
        })

    pair_names = MODE_PAIR_NAMES.get(mode, {})
    self_name = pair_names.get("self", user.get("display_name", user["username"]))
    partner_placeholder = pair_names.get("partner", "搭档")

    invite_code = generate_token(4).upper()  # 8 位大写十六进制邀请码

    partnership = {
        "mode": mode,
        "user_ids": [user_id],
        "user1_id": user_id,
        "user2_id": None,
        "status": "inviting",
        "invite_code": invite_code,
        "partner_names": [self_name, partner_placeholder],
        "active_dress": None,
        "started_at": None,
        "created_at": datetime.utcnow(),
        "updated_at": datetime.utcnow(),
    }
    result = db.partnerships.insert_one(partnership)
    pid = result.inserted_id

    # 初始化邀请方的 streak
    db.streaks.update_one(
        {"partnership_id": pid, "user_id": user_id},
        {"$setOnInsert": {
            "current_streak": 0,
            "longest_streak": 0,
            "last_checkin_date": None,
            "updated_at": datetime.utcnow(),
        }},
        upsert=True,
    )

    fresh = db.partnerships.find_one({"_id": pid})

    return ok({
        "mode": mode,
        "partnership": _fmt(fresh),
        "inviteCode": invite_code,
        "user": {
            "id": str(user["_id"]),
            "name": self_name,
            "display_name": user.get("display_name", ""),
        },
    }, 201)


# ============================================================
# 加入搭档关系（受邀方）
# ============================================================

@partnerships_bp.route("/join", methods=["POST"])
@require_auth
def join_partnership():
    """通过邀请码加入搭档关系

    请求体: { "inviteCode": "ABC123" }
    返回:   { partnership, mode }
    """
    data = request.get_json()
    if not data or not data.get("inviteCode"):
        return fail("请提供邀请码")

    code = data["inviteCode"].strip().upper()
    db = get_db()
    user_id = current_user_id()
    user = current_user()

    # 查找邀请码
    partnership = db.partnerships.find_one({
        "invite_code": code,
        "status": "inviting",
    })
    if not partnership:
        return fail("邀请码无效或已过期")

    # 检查是否同一模式的搭档关系已存在
    existing = db.partnerships.find_one({
        "user_ids": user_id,
        "mode": partnership["mode"],
        "status": {"$in": ["inviting", "active"]},
    })
    if existing:
        return fail(f"你已有一个{partnership['mode']}模式的搭档关系")

    # 检查是否自己邀请自己
    if partnership["user1_id"] == user_id:
        return fail("不能使用自己的邀请码")

    # 获取邀请方的 display_name 作为搭档名
    inviter = db.users.find_one({"_id": partnership["user1_id"]})
    partner_name1 = partnership["partner_names"][0]
    partner_name2 = user.get("display_name", user["username"])

    now = datetime.utcnow()

    # 绑定
    db.partnerships.update_one(
        {"_id": partnership["_id"]},
        {"$set": {
            "user_ids": [partnership["user1_id"], user_id],
            "user2_id": user_id,
            "status": "active",
            "partner_names": [partner_name1, partner_name2],
            "started_at": now,
            "updated_at": now,
        }}
    )

    pid = partnership["_id"]
    mode = partnership["mode"]

    # 初始化今日任务
    _init_today_tasks(db, pid, mode)

    # 初始化双方 streak
    for uid in [partnership["user1_id"], user_id]:
        db.streaks.update_one(
            {"partnership_id": pid, "user_id": uid},
            {"$setOnInsert": {
                "current_streak": 0,
                "longest_streak": 0,
                "last_checkin_date": None,
                "updated_at": now,
            }},
            upsert=True,
        )

    fresh = db.partnerships.find_one({"_id": pid})

    return ok({
        "mode": mode,
        "partnership": _fmt(fresh),
        "user": {
            "id": str(user["_id"]),
            "name": partner_name2,
            "display_name": user.get("display_name", ""),
        },
    })


# ============================================================
# 获取当前关系
# ============================================================

@partnerships_bp.route("/current", methods=["GET"])
@require_auth
def get_current_partnership():
    """获取当前用户的所有搭档关系（支持 ?mode= 过滤）

    返回单个 partnership 或 partnership 列表（无 mode 参数时）
    """
    db = get_db()
    user_id = current_user_id()
    mode_filter = request.args.get("mode")

    query = {
        "user_ids": user_id,
        "status": {"$in": ["inviting", "active"]},
    }
    if mode_filter:
        query["mode"] = mode_filter

    partnerships = list(db.partnerships.find(query).sort("created_at", -1))

    if mode_filter:
        # 请求特定模式 → 返回单个或 null
        return ok(_fmt(partnerships[0]) if partnerships else None)

    # 无模式 → 返回第一个（向后兼容）
    return ok(_fmt(partnerships[0]) if partnerships else None)


@partnerships_bp.route("/all", methods=["GET"])
@require_auth
def get_all_partnerships():
    """获取当前用户的所有活跃搭档关系（带模式数据摘要）"""
    db = get_db()
    user_id = current_user_id()

    partnerships = list(db.partnerships.find({
        "user_ids": user_id,
        "status": {"$in": ["inviting", "active"]},
    }).sort("created_at", -1))

    results = []
    for p in partnerships:
        item = _fmt(p)
        # 附加上搭档信息
        for uid in p.get("user_ids", []):
            if uid != user_id:
                partner_doc = db.users.find_one({"_id": uid})
                if partner_doc:
                    item["partner"] = {
                        "id": str(uid),
                        "display_name": partner_doc.get("display_name", partner_doc["username"]),
                        "avatar_url": partner_doc.get("avatar_url"),
                    }
                break
        results.append(item)

    return ok(results)


# ============================================================
# 获取搭档信息
# ============================================================

@partnerships_bp.route("/<pid>/partner", methods=["GET"])
@require_auth
def get_partner_info(pid):
    """获取搭档的个人信息（display_name + avatar_url）"""
    db = get_db()
    partnership = db.partnerships.find_one({"_id": ObjectId(pid)})
    if not partnership:
        return fail("搭档关系不存在", 404)

    user_id = current_user_id()
    # 找到搭档的 user_id
    partner_id = None
    for uid in partnership.get("user_ids", []):
        if uid != user_id:
            partner_id = uid
            break
    if not partner_id:
        return fail("搭档还未加入", 400)

    partner_user = db.users.find_one({"_id": partner_id})
    if not partner_user:
        return fail("搭档用户不存在", 404)

    # 确定搭档在关系中的名字索引
    is_user1 = partnership.get("user1_id") == user_id
    partner_index = 0 if not is_user1 else 1
    partner_names = partnership.get("partner_names", ["", ""])

    return ok({
        "id": str(partner_id),
        "display_name": partner_user.get("display_name", partner_user["username"]),
        "username": partner_user["username"],
        "avatar_url": partner_user.get("avatar_url"),
        "partner_name": partner_names[partner_index] if partner_index < len(partner_names) else "搭档",
        "joined_at": partnership.get("started_at").isoformat() if partnership.get("started_at") else None,
    })


# ============================================================
# 结束关系
# ============================================================

@partnerships_bp.route("/<pid>", methods=["DELETE"])
@require_auth
def end_partnership(pid):
    """结束搭档关系"""
    db = get_db()
    user_id = current_user_id()

    result = db.partnerships.update_one(
        {"_id": ObjectId(pid), "user_ids": user_id},
        {"$set": {"status": "ended", "updated_at": datetime.utcnow()}},
    )
    if result.matched_count == 0:
        return fail("搭档关系不存在", 404)

    return ok({"message": "搭档关系已结束"})


# ============================================================
# 批量加载模式数据
# ============================================================

@partnerships_bp.route("/<pid>/mode-data", methods=["GET"])
@require_auth
def load_mode_data(pid):
    """加载搭档关系的全部业务数据

    返回: { tasks, mood, nudge, purchases, memories, joined, activeDress, partnership }
    如果状态为 inviting，返回 { status: "inviting", inviteCode }
    """
    db = get_db()
    user_id = current_user_id()

    partnership = db.partnerships.find_one({"_id": ObjectId(pid)})
    if not partnership:
        return fail("搭档关系不存在", 404)
    if user_id not in partnership.get("user_ids", []):
        return fail("无权访问", 403)

    # 如果还在邀请中，返回等待状态
    if partnership["status"] == "inviting":
        return ok({
            "status": "inviting",
            "inviteCode": partnership.get("invite_code"),
            "partnership": _fmt(partnership),
        })

    mode = partnership["mode"]
    today = date.today().isoformat()

    # --- 任务（双方各自）---
    tasks = _get_tasks_for_date(db, pid, mode, today, user_id)
    # 搭档的任务
    partner_id = None
    for uid in partnership.get("user_ids", []):
        if uid != user_id:
            partner_id = uid
            break
    partner_tasks = _get_tasks_for_date(db, pid, mode, today, partner_id) if partner_id else []

    # --- 心情 ---
    mood_rec = db.mood_records.find_one({
        "partnership_id": ObjectId(pid),
        "user_id": user_id,
        "record_date": today,
    })
    mood = mood_rec["mood_id"] if mood_rec else "bright"

    # --- 提醒 ---
    today_start = datetime.utcnow().replace(hour=0, minute=0, second=0, microsecond=0)
    nudge = db.nudges.find_one({
        "partnership_id": ObjectId(pid),
        "sender_id": user_id,
        "created_at": {"$gte": today_start},
    })
    nudge_sent = nudge is not None

    # --- 购买 ---
    purchases = {}
    for p in db.purchases.find({"partnership_id": ObjectId(pid)}):
        prod = db.products.find_one({"_id": p["product_id"]})
        if prod:
            purchases[prod["product_id"]] = True

    # --- 已生成纪念 ---
    memories = {}
    for m in db.generated_memories.find({"partnership_id": ObjectId(pid)}):
        prod = db.products.find_one({"_id": m["product_id"]})
        if prod:
            memories[prod["product_id"]] = True

    # --- 已加入挑战 ---
    joined = {}
    for cp in db.challenge_participations.find({"partnership_id": ObjectId(pid)}):
        ch = db.challenges.find_one({"_id": cp["challenge_id"]})
        if ch:
            joined[ch["challenge_id"]] = True

    # --- 活跃装扮 ---
    active_dress_id = partnership.get("active_dress")

    # --- 搭档信息 ---
    partner_info = None
    for uid in partnership.get("user_ids", []):
        if uid != user_id:
            partner_doc = db.users.find_one({"_id": uid})
            if partner_doc:
                is_user1 = partnership.get("user1_id") == uid
                partner_idx = 0 if is_user1 else 1
                pnames = partnership.get("partner_names", ["", ""])
                partner_info = {
                    "id": str(uid),
                    "display_name": partner_doc.get("display_name", partner_doc["username"]),
                    "avatar_url": partner_doc.get("avatar_url"),
                    "partner_name": pnames[partner_idx] if partner_idx < len(pnames) else "搭档",
                }
            break

    return ok({
        "status": "active",
        "tasks": tasks,
        "partnerTasks": partner_tasks,
        "mood": mood,
        "nudge": nudge_sent,
        "purchases": purchases,
        "memories": memories,
        "joined": joined,
        "activeDress": active_dress_id,
        "partnership": _fmt(partnership),
        "partner": partner_info,
    })


# ============================================================
# 通知（收到的提醒）
# ============================================================

@partnerships_bp.route("/<pid>/notifications", methods=["GET"])
@require_auth
def get_notifications(pid):
    """获取收到的元气提醒列表（按时间倒序）"""
    db = get_db()
    partnership = db.partnerships.find_one({"_id": ObjectId(pid)})
    if not partnership:
        return fail("搭档关系不存在", 404)

    user_id = current_user_id()

    # 找到搭档的 user_id
    partner_id = None
    for uid in partnership.get("user_ids", []):
        if uid != user_id:
            partner_id = uid
            break
    if not partner_id:
        return ok([])  # 还未绑定完成

    nudges = list(db.nudges.find(
        {"partnership_id": ObjectId(pid), "sender_id": partner_id},
    ).sort("created_at", -1).limit(50))

    result = []
    for n in nudges:
        sender = db.users.find_one({"_id": n["sender_id"]})
        result.append({
            "id": str(n["_id"]),
            "senderName": sender.get("display_name", sender["username"]) if sender else "搭档",
            "status": n.get("status", "sent"),
            "createdAt": n["created_at"].isoformat() if n.get("created_at") else None,
        })

    return ok(result)


@partnerships_bp.route("/<pid>/notifications/<nudge_id>/read", methods=["POST"])
@require_auth
def mark_notification_read(pid, nudge_id):
    """将提醒标记为已读"""
    from bson.objectid import ObjectId

    db = get_db()
    result = db.nudges.update_one(
        {"_id": ObjectId(nudge_id), "partnership_id": ObjectId(pid)},
        {"$set": {"status": "read"}},
    )
    if result.matched_count == 0:
        return fail("通知不存在", 404)

    return ok({"status": "read"})


# ============================================================
# 打卡统计
# ============================================================

@partnerships_bp.route("/<pid>/stats", methods=["GET"])
@require_auth
def get_stats(pid):
    """获取打卡统计数据（热力图 + 周节奏 + 连续天数）

    返回: { streak, streakLabel, heatmap: [21 天], weekly: [7 天] }
    """
    db = get_db()
    partnership = db.partnerships.find_one({"_id": ObjectId(pid)})
    if not partnership:
        return fail("搭档关系不存在", 404)

    user_id = current_user_id()
    today = date.today()

    # --- 连续天数 ---
    streak_data = db.streaks.find_one({"partnership_id": ObjectId(pid), "user_id": user_id})
    streak = streak_data.get("current_streak", 0) if streak_data else 0

    # --- 近 21 天热力图 ---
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

    # --- 本周周节奏（近 7 天，柱状高度）---
    weekdays_cn = ["一", "二", "三", "四", "五", "六", "日"]
    weekly = []
    for i in range(6, -1, -1):
        d = today - timedelta(days=i)
        ds = d.isoformat()
        checkin = db.daily_checkins.find_one({
            "partnership_id": ObjectId(pid),
            "checkin_date": ds,
        })
        raw = checkin.get("task_count", 0) if checkin else 0
        # 柱状高度 = 完成数 × 20，至少 18px 可见
        height = max(18, raw * 20)
        weekly.append({
            "label": weekdays_cn[d.weekday()],
            "value": height,
            "raw": raw,
        })

    return ok({
        "streak": streak,
        "heatmap": heatmap,
        "weekly": weekly,
    })


# ============================================================
# CSV 导出
# ============================================================

@partnerships_bp.route("/<pid>/export/csv", methods=["GET"])
@require_auth
def export_checkin_csv(pid):
    """导出打卡记录为 CSV 文件"""
    db = get_db()
    partnership = db.partnerships.find_one({"_id": ObjectId(pid)})
    if not partnership:
        return fail("搭档关系不存在", 404)

    user_id = current_user_id()
    if user_id not in partnership.get("user_ids", []):
        return fail("无权访问", 403)

    mode = partnership["mode"]
    templates = {t["_id"]: t for t in db.task_templates.find({"mode": mode})}

    # 查询打卡记录（近一年）
    records = list(db.task_records.find({
        "partnership_id": ObjectId(pid),
    }).sort("record_date", -1).limit(365))

    import io
    import csv

    output = io.StringIO()
    writer = csv.writer(output)
    writer.writerow(["日期", "任务", "完成", "更新时间"])

    for r in records:
        tpl = templates.get(r["task_template_id"])
        if tpl:
            writer.writerow([
                r.get("record_date", ""),
                tpl["title"],
                "✓" if r.get("done") else "✗",
                r["updated_at"].strftime("%Y-%m-%d %H:%M") if r.get("updated_at") else "",
            ])

    csv_content = output.getvalue()
    output.close()

    today_str = date.today().isoformat()
    return Response(
        csv_content,
        mimetype="text/csv; charset=utf-8",
        headers={
            "Content-Disposition": f'attachment; filename="yuanqi_checkin_{today_str}.csv"',
            "Content-Type": "text/csv; charset=utf-8",
        },
    )


# ============================================================
# 内部工具
# ============================================================

def _fmt(p):
    """格式化 partnership 文档"""
    return {
        "id": str(p["_id"]),
        "mode": p["mode"],
        "status": p.get("status"),
        "partnerName1": p.get("partner_names", ["", ""])[0],
        "partnerName2": p.get("partner_names", ["", ""])[1],
        "inviteCode": p.get("invite_code"),
        "startedAt": p.get("started_at").isoformat() if p.get("started_at") else None,
    }


def _get_tasks_for_date(db, pid, mode, date_str, user_id=None):
    """获取指定日期的某用户任务列表"""
    templates = list(db.task_templates.find({"mode": mode}).sort("sort_order", 1))
    results = []
    uid = user_id
    for tpl in templates:
        record = db.task_records.find_one({
            "partnership_id": ObjectId(pid),
            "user_id": uid,
            "task_template_id": tpl["_id"],
            "record_date": date_str,
        }) if uid else None
        results.append({
            "id": tpl["task_id"],
            "title": tpl["title"],
            "detail": tpl.get("detail", ""),
            "done": bool(record and record.get("done")),
            "pointValue": tpl.get("point_value", 10),
            "category": tpl.get("category", ""),
        })
    return results


def _init_today_tasks(db, pid, mode):
    """初始化今日任务（如果还没有记录）—— 双方各自独立一份"""
    today = date.today().isoformat()
    templates = list(db.task_templates.find({"mode": mode}).sort("sort_order", 1))
    partnership = db.partnerships.find_one({"_id": ObjectId(pid)})

    for uid in (partnership.get("user_ids") or []):
        for tpl in templates:
            existing = db.task_records.find_one({
                "partnership_id": ObjectId(pid),
                "user_id": uid,
                "task_template_id": tpl["_id"],
                "record_date": today,
            })
            if not existing:
                db.task_records.insert_one({
                    "partnership_id": ObjectId(pid),
                    "user_id": uid,
                    "task_template_id": tpl["_id"],
                    "done": False,
                    "record_date": today,
                    "created_at": datetime.utcnow(),
                    "updated_at": datetime.utcnow(),
                })

        # 初始化 daily_checkin + streak
        db.daily_checkins.update_one(
            {"partnership_id": ObjectId(pid), "user_id": uid, "checkin_date": today},
            {"$setOnInsert": {"task_count": 0, "updated_at": datetime.utcnow()}},
            upsert=True,
        )
        db.streaks.update_one(
            {"partnership_id": ObjectId(pid), "user_id": uid},
            {"$setOnInsert": {"current_streak": 0, "longest_streak": 0, "last_checkin_date": None, "updated_at": datetime.utcnow()}},
            upsert=True,
        )
