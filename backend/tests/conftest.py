"""
pytest 配置 — 测试数据库隔离
"""
import os
import sys
import pytest

# 确保项目根目录在 path 中
sys.path.insert(0, os.path.join(os.path.dirname(os.path.dirname(os.path.dirname(__file__)))))

# 测试数据库
TEST_DB = "yuanqi_partner_test"


@pytest.fixture(autouse=True)
def setup_test_db():
    """每个测试前使用独立数据库，测试后清理"""
    os.environ["YUANQI_MONGO_DB"] = TEST_DB
    from backend.config import get_db, ensure_indexes, close_connection
    db = get_db()
    # 清理所有集合
    for name in db.list_collection_names():
        db[name].delete_many({})
    ensure_indexes()
    yield
    # 清理
    for name in db.list_collection_names():
        db[name].delete_many({})
    close_connection()
