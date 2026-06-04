"""
seed.py — 元气搭档数据库种子数据

完全匹配前端现有 Mock 数据（app.js 中的 modes / premiumDresses / 等）。
运行方式：python -m backend.init_db

数据来源对照：
  - task_templates  ← app.js 中 modes.[mode].tasks
  - challenges      ← app.js 中 modes.[mode].challenges
  - products        ← app.js 中 premiumDresses + memoryProducts + bundleProduct
  - bundle_items    ← app.js 中 bundleIncludes
"""

from datetime import datetime
from backend.config import get_db, ensure_indexes

# ============================================================
# 任务模板种子
# 对应 frontend: app.js modes.[mode].tasks
# ============================================================

TASK_TEMPLATES = {
    # ── 情侣 💕 ──
    "couple": [
        {"task_id": "wake",         "title": "早起打卡",   "detail": "7:30 前起床，互相说早安",        "sort_order": 0, "point_value": 5,  "category": "daily"},
        {"task_id": "sleep",        "title": "晚安同步",   "detail": "23:30 前互道晚安",                 "sort_order": 1, "point_value": 5,  "category": "daily"},
        {"task_id": "hug",          "title": "拥抱时刻",   "detail": "30 秒真实拥抱，放下手机",          "sort_order": 2, "point_value": 10, "category": "love"},
        {"task_id": "say_love",     "title": "一句真心话", "detail": "说出今天 TA 让你心动的瞬间",        "sort_order": 3, "point_value": 10, "category": "love"},
        {"task_id": "small_thing",  "title": "为 TA 做件小事", "detail": "泡杯茶 / 整理桌面 / 准备好拖鞋", "sort_order": 4, "point_value": 15, "category": "act"},
        {"task_id": "walk_together","title": "一起散步 20 分钟","detail": "放下手机，并肩走一段",            "sort_order": 5, "point_value": 20, "category": "life"},
        {"task_id": "cook_together","title": "一起做饭",   "detail": "分工协作，享受下厨时光",            "sort_order": 6, "point_value": 20, "category": "life"},
    ],
    # ── 基友 💪 ──
    "buddy": [
        {"task_id": "wakeup",       "title": "早起联动",   "detail": "互叫起床，一起迎接新一天",        "sort_order": 0, "point_value": 5,  "category": "daily"},
        {"task_id": "workout",      "title": "运动 30 分钟","detail": "任意运动，截图打卡",               "sort_order": 1, "point_value": 10, "category": "fitness"},
        {"task_id": "pushup",       "title": "俯卧撑 ×30", "detail": "3 组，每组 10 次",                  "sort_order": 2, "point_value": 15, "category": "fitness"},
        {"task_id": "run",          "title": "跑步 3 公里", "detail": "户外 / 跑步机，截图配速",          "sort_order": 3, "point_value": 20, "category": "fitness"},
        {"task_id": "strength",     "title": "力量训练",   "detail": "自选：引体向上 / 深蹲 / 硬拉",      "sort_order": 4, "point_value": 15, "category": "fitness"},
        {"task_id": "review",       "title": "赛后复盘",   "detail": "互相留一句鼓励或建议",             "sort_order": 5, "point_value": 10, "category": "bro"},
        {"task_id": "game",         "title": "开黑半小时", "detail": "联机 / 对战 / 一起刷一把",          "sort_order": 6, "point_value": 10, "category": "bro"},
    ],
    # ── 闺蜜 👯 ──
    "bestie": [
        {"task_id": "wake",         "title": "早起打卡",   "detail": "8:00 前起床，说一声早",            "sort_order": 0, "point_value": 5,  "category": "daily"},
        {"task_id": "water",        "title": "喝水 8 杯",  "detail": "今天喝了多少？拍照或计数",        "sort_order": 1, "point_value": 5,  "category": "daily"},
        {"task_id": "skin",         "title": "护肤打卡",   "detail": "晚间护理 routine 已完成",          "sort_order": 2, "point_value": 10, "category": "beauty"},
        {"task_id": "sleep_early",  "title": "早睡打卡",   "detail": "23:00 前放下手机",                 "sort_order": 3, "point_value": 10, "category": "beauty"},
        {"task_id": "outfit",       "title": "今日穿搭",   "detail": "拍照分享今日 look，互相夸夸",     "sort_order": 4, "point_value": 15, "category": "share"},
        {"task_id": "moment",       "title": "今日小确幸", "detail": "分享一张照片 + 一句心情",           "sort_order": 5, "point_value": 15, "category": "share"},
        {"task_id": "show",         "title": "一起追剧",   "detail": "同步看一集 / 一集综艺 / 一部电影","sort_order": 6, "point_value": 10, "category": "share"},
    ],
    # ── 室友 🏠 ──
    "roommate": [
        {"task_id": "trash",        "title": "倒垃圾",     "detail": "今天轮到你，别忘了",               "sort_order": 0, "point_value": 5,  "category": "daily"},
        {"task_id": "tidy",         "title": "保持公共区整洁","detail": "用完归位，不堆杂物",              "sort_order": 1, "point_value": 5,  "category": "daily"},
        {"task_id": "quiet",        "title": "安静时间遵守","detail": "23:30 后保持低音量",               "sort_order": 2, "point_value": 5,  "category": "daily"},
        {"task_id": "help_roomie",  "title": "帮室友一件小事","detail": "收衣服 / 带东西 / 留饭",         "sort_order": 3, "point_value": 10, "category": "care"},
        {"task_id": "clean",        "title": "宿舍/客厅清洁","detail": "拖地 / 吸尘 / 擦桌",              "sort_order": 4, "point_value": 15, "category": "chore"},
        {"task_id": "study",        "title": "一起学习 60 分钟","detail": "互不打扰，专注提升",              "sort_order": 5, "point_value": 15, "category": "grow"},
        {"task_id": "kitchen",      "title": "厨房/卫生间清洁","detail": "大扫除级别的深度清洁",          "sort_order": 6, "point_value": 20, "category": "chore"},
    ],
}

# ============================================================
# 挑战种子
# 对应 frontend: app.js modes.[mode].challenges
# ============================================================

CHALLENGES = {
    "couple": [
        {"challenge_id": "heart",  "title": "7 天默契升温",   "detail": "每天完成一个共同小任务"},
        {"challenge_id": "walk2",  "title": "晚风散步局",     "detail": "累计 3 次饭后同行"},
    ],
    "buddy": [
        {"challenge_id": "rank",   "title": "周榜冲刺",       "detail": "累计积分超过 3600"},
        {"challenge_id": "core2",  "title": "核心不掉线",     "detail": "连续 5 天训练 15 分钟"},
    ],
    "bestie": [
        {"challenge_id": "sleep7", "title": "7 天早睡同行",   "detail": "保持睡眠节奏稳定"},
        {"challenge_id": "mood",   "title": "心情互助站",     "detail": "每天互送一句正向反馈"},
    ],
    "roommate": [
        {"challenge_id": "clean2", "title": "整洁小屋计划",   "detail": "一周三次共享清洁"},
        {"challenge_id": "study2", "title": "晚间学习搭子",   "detail": "累计 5 小时专注学习"},
    ],
}

# ============================================================
# 商品种子
# 对应 frontend: app.js premiumDresses + memoryProducts + bundleProduct
# ============================================================

PRODUCTS = [
    # ---- 高级装扮 ----
    {
        "product_id": "dynamic-theme",
        "type": "dress",
        "title": "动态元气主题",
        "price": 3.9,
        "tag": "高级装扮",
        "detail": "强化视觉和仪式感，搭档空间背景随关系主题变化。",
        "color": "#23b26d",
        "color2": "#5cc8ff",
        "soft": "#ecfbf3",
        "is_bundle": False,
    },
    {
        "product_id": "festival-skin",
        "type": "dress",
        "title": "节日限定皮肤",
        "price": 2.9,
        "tag": "节日限定",
        "detail": "适合情人节、毕业季、开学季、运动会等节点更新。",
        "color": "#ff6b83",
        "color2": "#ffc05a",
        "soft": "#fff2f4",
        "is_bundle": False,
    },
    {
        "product_id": "avatar-frame",
        "type": "dress",
        "title": "限定头像框",
        "price": 1.9,
        "tag": "专属表达",
        "detail": "给搭档头像和关系卡增加专属边框，不影响基础使用。",
        "color": "#8a63f7",
        "color2": "#ff8fc7",
        "soft": "#f6f0ff",
        "is_bundle": False,
    },
    # ---- 纪念内容 ----
    {
        "product_id": "memory-card",
        "type": "memory",
        "title": "搭档纪念卡",
        "price": 0.9,
        "tag": "纪念内容",
        "detail": "把共同坚持的一天沉淀成可保存、可分享的纪念卡。",
        "is_bundle": False,
    },
    {
        "product_id": "checkin-poster",
        "type": "memory",
        "title": "连续打卡海报",
        "price": 0.9,
        "tag": "分享表达",
        "detail": "生成连续打卡海报，适合朋友圈、班群或搭档空间展示。",
        "is_bundle": False,
    },
    {
        "product_id": "monthly-report",
        "type": "memory",
        "title": "月度回忆报告",
        "price": 2.9,
        "tag": "月度报告",
        "detail": "回顾本月运动、提醒、心情和关系成长轨迹。",
        "is_bundle": False,
    },
    {
        "product_id": "growth-archive",
        "type": "memory",
        "title": "关系成长档案",
        "price": 2.9,
        "tag": "成长档案",
        "detail": "长期保存你们的共同目标、徽章、照片和习惯变化。",
        "is_bundle": False,
    },
    # ---- 组合包 ----
    {
        "product_id": "bundle",
        "type": "bundle",
        "title": "6.9 元组合包",
        "price": 6.9,
        "tag": "试点组合",
        "detail": "包含节日限定皮肤、搭档纪念卡、连续打卡海报和月度回忆报告。",
        "is_bundle": True,
        "bundle_includes": ["festival-skin", "memory-card", "checkin-poster", "monthly-report"],
    },
]


# ============================================================
# 写入函数
# ============================================================

def seed_task_templates(db):
    """写入任务模板"""
    col = db["task_templates"]
    col.delete_many({})
    count = 0
    for mode, tasks in TASK_TEMPLATES.items():
        for task in tasks:
            doc = {
                "mode": mode,
                "task_id": task["task_id"],
                "title": task["title"],
                "detail": task["detail"],
                "sort_order": task["sort_order"],
                "point_value": task.get("point_value", 10),
                "category": task.get("category", ""),
            }
            col.insert_one(doc)
            count += 1
    print(f"  √ 任务模板: {count} 条（{len(TASK_TEMPLATES)} 种模式）")


def seed_challenges(db):
    """写入挑战"""
    col = db["challenges"]
    col.delete_many({})
    count = 0
    for mode, challenges in CHALLENGES.items():
        for ch in challenges:
            doc = {
                "mode": mode,
                "challenge_id": ch["challenge_id"],
                "title": ch["title"],
                "detail": ch["detail"],
            }
            col.insert_one(doc)
            count += 1
    print(f"  √ 挑战: {count} 条（{len(CHALLENGES)} 种模式）")


def seed_products(db):
    """写入商品"""
    col = db["products"]
    col.delete_many({})
    for p in PRODUCTS:
        doc = {
            "product_id": p["product_id"],
            "type": p["type"],
            "title": p["title"],
            "price": p["price"],
            "tag": p.get("tag", ""),
            "detail": p.get("detail", ""),
            "color": p.get("color"),
            "color2": p.get("color2"),
            "soft": p.get("soft"),
            "is_bundle": p.get("is_bundle", False),
            "bundle_includes": p.get("bundle_includes", []),
            "created_at": datetime.utcnow(),
        }
        col.insert_one(doc)
    print(f"  √ 商品: {len(PRODUCTS)} 条（{len([p for p in PRODUCTS if p['type']=='dress'])} 装扮 + "
          f"{len([p for p in PRODUCTS if p['type']=='memory'])} 纪念 + "
          f"{len([p for p in PRODUCTS if p['type']=='bundle'])} 组合包）")


def run_all_seeds(db):
    """执行所有种子数据写入"""
    print("\n[Seed] 开始写入种子数据...\n")
    seed_task_templates(db)
    seed_challenges(db)
    seed_products(db)
    print("\n[Seed] 种子数据写入完成\n")


if __name__ == "__main__":
    db = get_db()
    run_all_seeds(db)
