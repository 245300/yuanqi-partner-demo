"""
config.py — MongoDB 数据库连接与集合管理

使用方式：
    from backend.config import get_db

    db = get_db()
    users = db.users.find_one({"username": "test"})

环境变量：
    YUANQI_MONGO_URI  — MongoDB 连接字符串（默认: mongodb://localhost:27017）
    YUANQI_MONGO_DB   — 数据库名（默认: yuanqi_partner）
"""

import os
from pymongo import MongoClient, ASCENDING, DESCENDING
from pymongo.collection import Collection
from pymongo.database import Database

# ============================================================
# 连接配置
# ============================================================

MONGO_URI = os.environ.get("YUANQI_MONGO_URI", "mongodb://localhost:27017")
MONGO_DB = os.environ.get("YUANQI_MONGO_DB", "yuanqi_partner")
# MongoDB 认证（可选，生产环境建议设置）
MONGO_USER = os.environ.get("YUANQI_MONGO_USER", "")
MONGO_PASS = os.environ.get("YUANQI_MONGO_PASS", "")

_client: MongoClient = None


def get_client() -> MongoClient:
    """获取 MongoDB 客户端（单例）— 支持认证"""
    global _client
    if _client is None:
        kwargs = {}
        if MONGO_USER and MONGO_PASS:
            kwargs["username"] = MONGO_USER
            kwargs["password"] = MONGO_PASS
            # 如果 URI 没指定 authSource，默认 admin
            if "authSource" not in MONGO_URI:
                kwargs["authSource"] = "admin"
        _client = MongoClient(MONGO_URI, **kwargs)
    return _client


def get_db() -> Database:
    """获取数据库实例"""
    return get_client()[MONGO_DB]


def close_connection():
    """关闭 MongoDB 连接"""
    global _client
    if _client:
        _client.close()
        _client = None


# ============================================================
# 集合名称常量（统一管理，避免魔法字符串）
# ============================================================

USERS = "users"
SESSIONS = "sessions"
SETTINGS = "settings"
PARTNERSHIPS = "partnerships"
TASK_TEMPLATES = "task_templates"
DAILY_LOGS = "daily_logs"
NUDGES = "nudges"
CHALLENGES = "challenges"
CHALLENGE_PARTS = "challenge_participations"
PRODUCTS = "products"
PURCHASES = "purchases"
GENERATED_MEMORIES = "generated_memories"
STREAKS = "streaks"
TASK_RECORDS = "task_records"
DAILY_CHECKINS = "daily_checkins"
MOOD_RECORDS = "mood_records"
SHOP_ITEMS = "shop_items"
INVENTORY = "inventory"


def get_collection(name: str) -> Collection:
    """快捷获取集合"""
    return get_db()[name]


# ============================================================
# 索引管理
# ============================================================

def ensure_indexes():
    """确保所有集合的必要索引已创建"""
    db = get_db()

    # users
    db[USERS].create_index("username", unique=True)
    db[USERS].create_index("email", unique=True)

    # sessions
    db[SESSIONS].create_index("user_id")
    db[SESSIONS].create_index("token", unique=True)
    db[SESSIONS].create_index("expires_at", expireAfterSeconds=0)  # TTL 自动清理

    # settings
    db[SETTINGS].create_index("user_id", unique=True)

    # partnerships
    db[PARTNERSHIPS].create_index("user_ids")
    db[PARTNERSHIPS].create_index("invite_code", unique=True, sparse=True)
    db[PARTNERSHIPS].create_index("status")

    # task_templates
    db[TASK_TEMPLATES].create_index([("mode", ASCENDING), ("task_id", ASCENDING)], unique=True)
    db[TASK_TEMPLATES].create_index("mode")

    # daily_logs
    db[DAILY_LOGS].create_index([("partnership_id", ASCENDING), ("date", ASCENDING)], unique=True)
    db[DAILY_LOGS].create_index("date")

    # nudges
    db[NUDGES].create_index("partnership_id")
    db[NUDGES].create_index("sender_id")
    db[NUDGES].create_index("created_at")

    # challenges
    db[CHALLENGES].create_index([("mode", ASCENDING), ("challenge_id", ASCENDING)], unique=True)
    db[CHALLENGES].create_index("mode")

    # challenge_participations
    db[CHALLENGE_PARTS].create_index([("partnership_id", ASCENDING), ("challenge_id", ASCENDING)], unique=True)

    # products
    db[PRODUCTS].create_index("product_id", unique=True)
    db[PRODUCTS].create_index("type")

    # purchases
    db[PURCHASES].create_index([("partnership_id", ASCENDING), ("product_id", ASCENDING)], unique=True)

    # generated_memories
    db[GENERATED_MEMORIES].create_index([("partnership_id", ASCENDING), ("product_id", ASCENDING)], unique=True)

    # streaks
    db[STREAKS].create_index([("partnership_id", ASCENDING), ("user_id", ASCENDING)], unique=True)

    # task_records
    db[TASK_RECORDS].create_index([("partnership_id", ASCENDING), ("task_template_id", ASCENDING), ("record_date", ASCENDING)])
    db[TASK_RECORDS].create_index("record_date")

    # daily_checkins
    db[DAILY_CHECKINS].create_index([("partnership_id", ASCENDING), ("checkin_date", ASCENDING)])
    db[DAILY_CHECKINS].create_index("checkin_date")
    db[DAILY_CHECKINS].create_index([("partnership_id", ASCENDING), ("user_id", ASCENDING)])

    # mood_records
    db[MOOD_RECORDS].create_index([("partnership_id", ASCENDING), ("user_id", ASCENDING), ("record_date", ASCENDING)])

    print(f"[MongoDB] 索引已就绪 — 数据库: {MONGO_DB}, 共 13 个集合")


if __name__ == "__main__":
    ensure_indexes()
    print("连接成功")
    close_connection()
