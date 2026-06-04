"""
认证模块单元测试
"""
import pytest
from flask import Flask
from backend.auth import auth_bp
from backend.helpers import hash_password, check_password, generate_token
from backend.config import get_db


@pytest.fixture
def app():
    """Flask 测试应用"""
    app = Flask(__name__)
    app.register_blueprint(auth_bp)
    app.config["TESTING"] = True
    return app


@pytest.fixture
def client(app):
    """测试客户端"""
    return app.test_client()


class TestPasswordHelpers:
    """密码工具测试"""

    def test_hash_and_check(self):
        pw = "test_password_123"
        h = hash_password(pw)
        assert h != pw
        assert check_password(pw, h)
        assert not check_password("wrong", h)

    def test_generate_token(self):
        t1 = generate_token()
        t2 = generate_token()
        assert len(t1) == 64  # 32 bytes = 64 hex
        assert t1 != t2


class TestRegister:
    """注册接口测试"""

    def test_success(self, client):
        resp = client.post("/api/auth/register", json={
            "username": "testuser",
            "email": "test@test.com",
            "password": "pass123",
        })
        data = resp.get_json()
        assert resp.status_code == 201
        assert data["ok"] is True
        assert "token" in data["data"]
        assert data["data"]["user"]["username"] == "testuser"

    def test_duplicate_username(self, client):
        client.post("/api/auth/register", json={
            "username": "dup", "email": "a@test.com", "password": "pass123",
        })
        resp = client.post("/api/auth/register", json={
            "username": "dup", "email": "b@test.com", "password": "pass456",
        })
        assert resp.get_json()["ok"] is False

    def test_weak_password(self, client):
        resp = client.post("/api/auth/register", json={
            "username": "weak", "email": "weak@test.com", "password": "123",
        })
        assert resp.get_json()["ok"] is False


class TestLogin:
    """登录接口测试"""

    def test_success(self, client):
        # 先注册
        client.post("/api/auth/register", json={
            "username": "logintest", "email": "login@test.com", "password": "pass123",
        })
        # 登录
        resp = client.post("/api/auth/login", json={
            "email": "login@test.com", "password": "pass123",
        })
        data = resp.get_json()
        assert data["ok"] is True
        assert "token" in data["data"]

    def test_wrong_password(self, client):
        client.post("/api/auth/register", json={
            "username": "wrongpw", "email": "wrong@test.com", "password": "pass123",
        })
        resp = client.post("/api/auth/login", json={
            "email": "wrong@test.com", "password": "WRONG",
        })
        assert resp.get_json()["ok"] is False
        assert resp.status_code == 401


class TestForgotPassword:
    """密码重置流程测试"""

    def test_flow(self, client):
        # 注册
        client.post("/api/auth/register", json={
            "username": "resetme", "email": "reset@test.com", "password": "pass123",
        })
        # 忘记密码
        resp = client.post("/api/auth/forgot-password", json={"email": "reset@test.com"})
        data = resp.get_json()
        assert data["ok"] is True
        token = data["data"]["reset_token"]

        # 用 token 重置
        resp = client.post("/api/auth/reset-password", json={
            "reset_token": token, "new_password": "newpass456",
        })
        assert resp.get_json()["ok"] is True

        # 新密码登录
        resp = client.post("/api/auth/login", json={
            "email": "reset@test.com", "password": "newpass456",
        })
        assert resp.get_json()["ok"] is True

    def test_bad_token(self, client):
        resp = client.post("/api/auth/reset-password", json={
            "reset_token": "faketoken", "new_password": "newpass456",
        })
        assert resp.get_json()["ok"] is False
