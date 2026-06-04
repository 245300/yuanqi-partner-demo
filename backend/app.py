"""
app.py — 元气搭档 Flask 后端 API（蓝图注册入口）

启动方式：
    python -m backend.app

环境变量：
    YUANQI_MONGO_URI   — MongoDB 连接字符串（默认: mongodb://localhost:27017）
    YUANQI_MONGO_DB    — 数据库名（默认: yuanqi_partner）
    YUANQI_PORT        — Flask 端口（默认: 5000）
"""

import os
from flask import Flask, jsonify, send_from_directory
from flask_cors import CORS

# ============================================================
# 蓝图导入
# ============================================================

from backend.auth import auth_bp
from backend.partnerships import partnerships_bp
from backend.tasks import tasks_bp
from backend.moods import moods_bp
from backend.nudges import nudges_bp
from backend.commerce import commerce_bp
from backend.settings import settings_bp
from backend.shop import shop_bp
from backend.events import events_bp
from backend.achievements import achievements_bp, check_and_award, ensure_achievement_defs

# ============================================================
# Flask 初始化
# ============================================================

app = Flask(__name__)
# CORS — 生产环境应替换为具体域名
_ALLOWED_ORIGINS = os.environ.get("YUANQI_ALLOWED_ORIGINS", "http://127.0.0.1:4175 http://localhost:4175").split()
CORS(app, resources={r"/api/*": {"origins": _ALLOWED_ORIGINS}}, supports_credentials=True)

# 头像上传目录
UPLOAD_FOLDER = os.path.join(os.path.dirname(os.path.dirname(__file__)), "uploads")
os.makedirs(UPLOAD_FOLDER, exist_ok=True)
app.config["UPLOAD_FOLDER"] = UPLOAD_FOLDER
app.config["MAX_CONTENT_LENGTH"] = 2 * 1024 * 1024  # 2MB

# ============================================================
# 蓝图注册
# ============================================================

app.register_blueprint(auth_bp)
app.register_blueprint(partnerships_bp)
app.register_blueprint(tasks_bp)
app.register_blueprint(moods_bp)
app.register_blueprint(nudges_bp)
app.register_blueprint(commerce_bp)
app.register_blueprint(settings_bp)
app.register_blueprint(shop_bp)
app.register_blueprint(events_bp)
app.register_blueprint(achievements_bp)


# ============================================================
# 全局错误处理
# ============================================================

@app.errorhandler(404)
def not_found(e):
    return jsonify({"ok": False, "error": "接口不存在"}), 404


@app.errorhandler(405)
def method_not_allowed(e):
    return jsonify({"ok": False, "error": "请求方法不允许"}), 405


@app.errorhandler(500)
def server_error(e):
    return jsonify({"ok": False, "error": "服务器内部错误"}), 500


# ============================================================
# 头像静态文件服务
# ============================================================

@app.route("/uploads/<filename>")
def serve_upload(filename):
    return send_from_directory(
        os.path.join(os.path.dirname(os.path.dirname(__file__)), "uploads"),
        filename,
    )


# ============================================================
# API 路由一览（启动时打印）
# ============================================================

def print_routes():
    rules = sorted(set(
        rule.rule for rule in app.url_map.iter_rules()
        if rule.rule.startswith("/api/")
    ))
    print(f"[Flask] 已注册 {len(rules)} 个 API 端点:")
    for r in rules:
        print(f"         {r}")
    print()


# ============================================================
# 启动
# ============================================================

if __name__ == "__main__":
    port = int(os.environ.get("YUANQI_PORT", 5000))
    print(f"\n[Flask] 元气搭档后端 API — http://127.0.0.1:{port}\n")
    print_routes()
    app.run(host="127.0.0.1", port=port, debug=True)
