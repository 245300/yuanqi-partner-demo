"""
helpers.py — 元气后端共享工具

包含：响应格式、认证中间件、通用函数
"""

from datetime import datetime, timedelta
from functools import wraps
from flask import jsonify, g, request
import bcrypt
import secrets

from backend.config import get_db

# ============================================================
# 响应格式
# ============================================================

def ok(data, status=200):
    return jsonify({"ok": True, "data": data}), status


def fail(message, status=400):
    return jsonify({"ok": False, "error": message}), status


# ============================================================
# 密码工具
# ============================================================

def hash_password(password):
    return bcrypt.hashpw(password.encode("utf-8"), bcrypt.gensalt()).decode("utf-8")


def check_password(password, password_hash):
    return bcrypt.checkpw(password.encode("utf-8"), password_hash.encode("utf-8"))


def generate_token(length=32):
    return secrets.token_hex(length)


# ============================================================
# 认证中间件
# ============================================================

def require_auth(f):
    @wraps(f)
    def decorated(*args, **kwargs):
        auth_header = request.headers.get("Authorization", "")
        if not auth_header.startswith("Bearer "):
            return fail("未提供认证令牌", 401)

        token = auth_header[7:]
        db = get_db()
        session = db.sessions.find_one({
            "token": token,
            "expires_at": {"$gt": datetime.utcnow()},
        })

        if not session:
            return fail("认证令牌无效或已过期", 401)

        user = db.users.find_one({"_id": session["user_id"]})
        if not user:
            return fail("用户不存在", 401)

        g.user = user
        g.user_id = user["_id"]
        g.token = token
        return f(*args, **kwargs)
    return decorated


def current_user_id():
    """获取当前请求的用户 ID（需在 @require_auth 后调用）"""
    return g.user_id


def current_user():
    """获取当前用户文档（需在 @require_auth 后调用）"""
    return g.user
