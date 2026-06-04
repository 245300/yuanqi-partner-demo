"""
auth.py — 认证模块（注册/登录/登出/验证）

蓝图：auth_bp, url_prefix=/api/auth
"""

import re, os
from datetime import datetime, timedelta
from flask import Blueprint, request, g, current_app
from werkzeug.utils import secure_filename

from backend.config import get_db
from backend.helpers import ok, fail, hash_password, check_password, generate_token, require_auth, current_user_id, current_user

auth_bp = Blueprint("auth", __name__, url_prefix="/api/auth")


def validate_email(email):
    return bool(re.match(r'^[^@\s]+@[^@\s]+\.[^@\s]+$', email.strip()))


# ============================================================
# 注册
# ============================================================

@auth_bp.route("/register", methods=["POST"])
def register():
    data = request.get_json()
    if not data:
        return fail("请提供注册信息")

    username = data.get("username", "").strip()
    email = data.get("email", "").strip().lower()
    password = data.get("password", "")

    # 校验
    if not username or len(username) < 2:
        return fail("用户名至少 2 个字符")
    if len(username) > 20:
        return fail("用户名不超过 20 个字符")
    if not re.match(r'^[\w一-鿿]+$', username):
        return fail("用户名只能包含字母、数字、汉字和下划线")
    if not email or not validate_email(email):
        return fail("邮箱格式不正确")
    if len(password) < 6:
        return fail("密码至少 6 个字符")
    if len(password) > 128:
        return fail("密码不超过 128 个字符")

    db = get_db()

    if db.users.find_one({"username": username}):
        return fail("用户名已被注册")
    if db.users.find_one({"email": email}):
        return fail("邮箱已被注册")

    user = {
        "username": username,
        "email": email,
        "password_hash": hash_password(password),
        "display_name": username,
        "avatar_url": None,
        "partner_points": 0,
        "created_at": datetime.utcnow(),
        "updated_at": datetime.utcnow(),
    }
    result = db.users.insert_one(user)
    user_id = result.inserted_id

    db.settings.insert_one({
        "user_id": user_id,
        "daily_reminder": True,
        "partner_help": True,
        "theme_follow": True,
    })

    token = generate_token()
    db.sessions.insert_one({
        "user_id": user_id,
        "token": token,
        "expires_at": datetime.utcnow() + timedelta(days=7),
        "created_at": datetime.utcnow(),
    })

    return ok({
        "token": token,
        "user": {
            "id": str(user_id),
            "username": username,
            "display_name": username,
            "email": email,
            "avatar_url": None,
        },
    }, 201)


# ============================================================
# 登录
# ============================================================

@auth_bp.route("/login", methods=["POST"])
def login():
    data = request.get_json()
    if not data:
        return fail("请提供登录信息")

    email = data.get("email", "").strip().lower()
    password = data.get("password", "")

    if not email:
        return fail("请填写邮箱")
    if not password:
        return fail("请填写密码")

    db = get_db()
    user = db.users.find_one({"email": email})
    if not user or not check_password(password, user["password_hash"]):
        return fail("邮箱或密码错误", 401)

    db.sessions.delete_many({
        "user_id": user["_id"],
        "expires_at": {"$lte": datetime.utcnow()},
    })

    token = generate_token()
    db.sessions.insert_one({
        "user_id": user["_id"],
        "token": token,
        "expires_at": datetime.utcnow() + timedelta(days=7),
        "created_at": datetime.utcnow(),
    })

    return ok({
        "token": token,
        "user": {
            "id": str(user["_id"]),
            "username": user["username"],
            "display_name": user.get("display_name", user["username"]),
            "email": user["email"],
            "avatar_url": user.get("avatar_url"),
        },
    })


# ============================================================
# 当前用户
# ============================================================

@auth_bp.route("/me", methods=["GET"])
@require_auth
def me():
    db = get_db()
    settings = db.settings.find_one({"user_id": current_user_id()})
    user = current_user()
    return ok({
        "id": str(current_user_id()),
        "username": user["username"],
        "display_name": user.get("display_name", user["username"]),
        "email": user["email"],
        "avatar_url": user.get("avatar_url"),
        "partner_points": user.get("partner_points", 0),
        "settings": {
            "dailyReminder": bool(settings.get("daily_reminder", True)) if settings else True,
            "partnerHelp": bool(settings.get("partner_help", True)) if settings else True,
            "themeFollow": bool(settings.get("theme_follow", True)) if settings else True,
        } if settings else None,
    })


# ============================================================
# 登出
# ============================================================

@auth_bp.route("/logout", methods=["POST"])
@require_auth
def logout():
    get_db().sessions.delete_one({"token": g.token})
    return ok({"message": "已退出登录"})


# ============================================================
# 更新个人资料
# ============================================================

@auth_bp.route("/profile", methods=["PUT"])
@require_auth
def update_profile():
    """修改昵称 / 头像

    请求体: { "display_name": "新昵称" } 或 { "avatar_url": "..." }
    """
    data = request.get_json()
    if not data:
        return fail("请提供要修改的字段")

    db = get_db()
    user_id = current_user_id()
    update = {}

    if "display_name" in data:
        name = data["display_name"].strip()
        if not name or len(name) < 2:
            return fail("昵称至少 2 个字符")
        if len(name) > 20:
            return fail("昵称不超过 20 个字符")
        update["display_name"] = name

    if "avatar_url" in data:
        update["avatar_url"] = data["avatar_url"] or None

    if not update:
        return fail("没有可修改的字段")

    update["updated_at"] = datetime.utcnow()
    db.users.update_one({"_id": user_id}, {"$set": update})

    user = db.users.find_one({"_id": user_id})
    return ok({
        "id": str(user["_id"]),
        "username": user["username"],
        "display_name": user.get("display_name", user["username"]),
        "email": user["email"],
        "avatar_url": user.get("avatar_url"),
    })


# ============================================================
# 头像上传
# ============================================================

@auth_bp.route("/avatar", methods=["POST"])
@require_auth
def upload_avatar():
    """上传头像（最大 2MB，支持 jpg/png/gif/webp）"""
    if "file" not in request.files:
        return fail("请选择图片文件")

    file = request.files["file"]
    if not file.filename:
        return fail("请选择图片文件")

    ext = os.path.splitext(file.filename)[1].lower()
    if ext not in (".jpg", ".jpeg", ".png", ".gif", ".webp"):
        return fail("仅支持 jpg/png/gif/webp 格式")

    user_id = current_user_id()
    filename = f"avatar_{user_id}{ext}"
    filepath = os.path.join(current_app.config["UPLOAD_FOLDER"], filename)
    file.save(filepath)

    avatar_url = f"/uploads/{filename}"
    db = get_db()
    db.users.update_one(
        {"_id": user_id},
        {"$set": {"avatar_url": avatar_url, "updated_at": datetime.utcnow()}},
    )

    return ok({"avatar_url": avatar_url})


# ============================================================
# 密码重置
# ============================================================

@auth_bp.route("/forgot-password", methods=["POST"])
def forgot_password():
    """请求重置密码

    开发环境直接返回 reset_token（生产环境应发邮件）
    请求体: { "email": "xxx@test.com" }
    """
    data = request.get_json()
    if not data or not data.get("email"):
        return fail("请提供邮箱")

    email = data["email"].strip().lower()
    if not validate_email(email):
        return fail("邮箱格式不正确")

    db = get_db()
    user = db.users.find_one({"email": email})
    if not user:
        return fail("该邮箱未注册", 404)

    reset_token = generate_token(16)  # 32 位 hex
    db.users.update_one(
        {"_id": user["_id"]},
        {"$set": {
            "reset_token": reset_token,
            "reset_token_expires": datetime.utcnow() + timedelta(hours=1),
            "updated_at": datetime.utcnow(),
        }},
    )

    # 开发环境直接返回 token（生产环境应发邮件）
    return ok({
        "message": "重置链接已生成（开发模式直接返回 token）",
        "reset_token": reset_token,
        "email": email,
    })


@auth_bp.route("/reset-password", methods=["POST"])
def reset_password():
    """使用重置令牌设置新密码

    请求体: { "reset_token": "...", "new_password": "..." }
    """
    data = request.get_json()
    if not data:
        return fail("请提供重置信息")

    reset_token = data.get("reset_token", "").strip()
    new_password = data.get("new_password", "")

    if not reset_token:
        return fail("请提供重置令牌")
    if len(new_password) < 6:
        return fail("密码至少 6 个字符")
    if len(new_password) > 128:
        return fail("密码不超过 128 个字符")

    db = get_db()
    user = db.users.find_one({
        "reset_token": reset_token,
        "reset_token_expires": {"$gt": datetime.utcnow()},
    })
    if not user:
        return fail("重置令牌无效或已过期")

    db.users.update_one(
        {"_id": user["_id"]},
        {"$set": {
            "password_hash": hash_password(new_password),
            "updated_at": datetime.utcnow(),
        }, "$unset": {"reset_token": "", "reset_token_expires": ""}},
    )

    # 清除所有现有 session（强制重新登录）
    db.sessions.delete_many({"user_id": user["_id"]})

    return ok({"message": "密码已重置，请重新登录"})


# ============================================================
# 健康检查
# ============================================================

@auth_bp.route("/health", methods=["GET"])
def health():
    try:
        get_db().command("ping")
        return ok({"status": "healthy", "database": "connected"})
    except Exception as e:
        return fail(f"数据库连接异常: {e}", 503)
