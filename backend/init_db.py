"""
init_db.py — 元气搭档数据库初始化

功能：
  1. 连接 MongoDB
  2. 创建索引
  3. 写入种子数据（任务模板、挑战、商品）

使用方式：
  python -m backend.init_db

环境要求：
  - MongoDB 服务运行中（默认 localhost:27017）
  - pymongo 已安装（pip install pymongo）

自定义连接：
  set YUANQI_MONGO_URI=mongodb://your-host:27017
  set YUANQI_MONGO_DB=yuanqi_partner  （可选，默认同名）
"""

import sys
import os

# 确保项目根目录在 sys.path 中（兼容直接运行）
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))


def main():
    print("=" * 50)
    print("  元气搭档 — 数据库初始化")
    print("=" * 50)

    try:
        from backend.config import get_db, ensure_indexes, close_connection, MONGO_URI, MONGO_DB
        from backend.seed import run_all_seeds
    except ImportError as e:
        print(f"\n[错误] 导入失败: {e}")
        print("[提示] 请确认在项目根目录运行: python -m backend.init_db")
        sys.exit(1)

    print(f"\n  目标数据库: {MONGO_DB}")
    print(f"  MongoDB URI: {MONGO_URI}")
    print()

    try:
        db = get_db()

        # 测试连接
        db.command("ping")
        print("  √ MongoDB 连接成功")

        # 先清理所有用户数据（保留种子数据集合的清理在 seed 函数中）
        print()

        # 创建索引
        ensure_indexes()

        # 写入种子数据
        run_all_seeds(db)

        # 验证
        print("[验证] 集合数据量预览:")
        collections_info = [
            ("task_templates",           "任务模板"),
            ("challenges",               "挑战"),
            ("products",                 "商品"),
        ]
        for col_name, label in collections_info:
            count = db[col_name].count_documents({})
            print(f"        {col_name:25s} ({label})  →  {count} 条")

        print("\n" + "=" * 50)
        print("  数据库初始化完成，可以开始后端开发了！")
        print("=" * 50)

    except Exception as e:
        print(f"\n[错误] 初始化失败: {e}")
        print("[提示] 请确认 MongoDB 服务已启动")
        sys.exit(1)
    finally:
        close_connection()


if __name__ == "__main__":
    main()
