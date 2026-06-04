"""
全功能测试脚本 — 测试所有 API 端点
用法: python test_full.py
"""

import requests
import json
import sys
import time

API = "http://127.0.0.1:5000"
PASS = 0
FAIL = 0

def t(name, method, path, body=None, expect_ok=True, headers_override=None):
    global PASS, FAIL
    url = f"{API}{path}"
    h = headers_override or {}
    try:
        if method == "GET":
            r = requests.get(url, headers=h)
        elif method == "POST":
            r = requests.post(url, json=body, headers=h)
        elif method == "PUT":
            r = requests.put(url, json=body, headers=h)
        elif method == "PATCH":
            r = requests.patch(url, json=body, headers=h)
        elif method == "DELETE":
            r = requests.delete(url, headers=h)
        else:
            raise ValueError(f"Unknown method: {method}")

        data = r.json()
        ok = data.get("ok", False)
        status_ok = r.status_code < 500

        if expect_ok is None:
            result_ok = status_ok
        elif expect_ok:
            result_ok = ok and status_ok
        else:
            result_ok = (not ok) and status_ok

        if result_ok:
            PASS += 1
            print(f"  ✅ {name}")
        else:
            FAIL += 1
            print(f"  ❌ {name}")
            print(f"     Expected ok={expect_ok}, got ok={ok}, status={r.status_code}")
            print(f"     Response: {json.dumps(data, ensure_ascii=False, indent=2)[:400]}")

        return data
    except Exception as e:
        FAIL += 1
        print(f"  ❌ {name} — Exception: {e}")
        return None


def ha(token):
    return {"Authorization": f"Bearer {token}"}


# ============================================================
print("\n" + "="*60)
print("1️⃣  认证系统测试")
print("="*60)

t("健康检查", "GET", "/api/auth/health")

# 注册两个用户
ts = str(int(time.time()))
ua = f"test_a_{ts}"
ea = f"{ua}@test.com"
ub = f"test_b_{ts}"
eb = f"{ub}@test.com"

r = t("注册用户A", "POST", "/api/auth/register",
      {"username": ua, "email": ea, "password": "pass123"})
TA = r["data"]["token"] if r and r.get("ok") else None
UA_ID = r["data"]["user"]["id"] if r and r.get("ok") else None

r = t("注册用户B", "POST", "/api/auth/register",
      {"username": ub, "email": eb, "password": "pass456"})
TB = r["data"]["token"] if r and r.get("ok") else None

# 重复注册
t("重复用户名注册（应失败）", "POST", "/api/auth/register",
  {"username": ua, "email": f"other_{ts}@test.com", "password": "pass789"},
  expect_ok=False)

# 登录
t("用户A登录", "POST", "/api/auth/login", {"email": ea, "password": "pass123"})
t("错误密码登录（应失败）", "POST", "/api/auth/login",
  {"email": ea, "password": "WRONG"}, expect_ok=False)

# 获取用户信息
t("获取用户信息", "GET", "/api/auth/me", headers_override=ha(TA))

# 更新昵称
t("更新昵称", "PUT", "/api/auth/profile",
  {"display_name": "测试小元"}, headers_override=ha(TA))

# 验证昵称
r = t("验证昵称已更新", "GET", "/api/auth/me", headers_override=ha(TA))
if r and r.get("ok"):
    dn = r["data"]["display_name"]
    if dn == "测试小元":
        print(f"      → display_name = 测试小元 ✅")
    else:
        print(f"      → display_name = {dn} ⚠️ 期望 '测试小元'")

# 无效 Token
t("无效Token（应失败）", "GET", "/api/auth/me",
  headers_override=ha("INVALID_TOKEN_XXX"), expect_ok=False)

print(f"\n✅ 认证: {PASS}通过 {FAIL}失败")
P1 = (PASS, FAIL); PASS=0; FAIL=0

# ============================================================
print("\n" + "="*60)
print("2️⃣  搭档关系测试")
print("="*60)

r = t("创建邀请（情侣）", "POST", "/api/partnerships",
      {"mode": "couple"}, headers_override=ha(TA))
IC = r["data"]["inviteCode"] if r and r.get("ok") else None
PID = r["data"]["partnership"]["id"] if r and r.get("ok") else None
if PID and 'api' in dir():
    api._mode = "couple"
print(f"      → 邀请码: {IC}")
print(f"      → PID: {PID}")

t("A检查状态（inviting）", "GET", "/api/partnerships/current",
  headers_override=ha(TA))

t("B加入", "POST", "/api/partnerships/join",
  {"inviteCode": IC}, headers_override=ha(TB))

r = t("A检查状态（active）", "GET", "/api/partnerships/current",
      headers_override=ha(TA))
if r and r.get("ok") and r["data"]:
    print(f"      → 状态: {r['data']['status']}")
    if r['data']['status'] == 'active':
        print("      ✅ active")

t("错误邀请码（应失败）", "POST", "/api/partnerships/join",
  {"inviteCode": "ZZZZZZZZ"}, headers_override=ha(TA), expect_ok=False)

# 加载模式数据
r = t("加载模式数据", "GET", f"/api/partnerships/{PID}/mode-data",
      headers_override=ha(TA))
if r and r.get("ok"):
    print(f"      → 任务数: {len(r['data'].get('tasks', []))}")
    print(f"      → 心情: {r['data'].get('mood')}")

print(f"\n✅ 搭档: {PASS}通过 {FAIL}失败")
P2 = (PASS, FAIL); PASS=0; FAIL=0

# ============================================================
print("\n" + "="*60)
print("3️⃣  核心功能测试")
print("="*60)

# 任务列表
r = t("获取今日任务", "GET", f"/api/partnerships/{PID}/tasks",
      headers_override=ha(TA))
my_tasks = r["data"]["myTasks"] if r and r.get("ok") else []
TASK_ID = my_tasks[0]["id"] if len(my_tasks) > 0 else None
if TASK_ID:
    print(f"      → 首个任务ID: {TASK_ID}")

# 切换任务
t("切换任务状态", "PATCH", f"/api/partnerships/{PID}/tasks/{TASK_ID}",
  headers_override=ha(TA))

# 验证
r = t("验证任务已切换", "GET", f"/api/partnerships/{PID}/tasks",
      headers_override=ha(TA))
if r and r.get("ok"):
    for tsk in r["data"]["myTasks"]:
        if tsk["id"] == TASK_ID:
            print(f"      → 任务状态: done={tsk['done']}")

# 心情
t("设置心情", "PUT", f"/api/partnerships/{PID}/mood",
  {"mood": "good"}, headers_override=ha(TA))
t("获取心情", "GET", f"/api/partnerships/{PID}/mood",
  headers_override=ha(TA))

# 提醒
t("A发送提醒", "POST", f"/api/partnerships/{PID}/nudge",
  headers_override=ha(TA))
t("A检查提醒", "GET", f"/api/partnerships/{PID}/nudge",
  headers_override=ha(TA))

# 通知（B收到）
r = t("B获取通知", "GET", f"/api/partnerships/{PID}/notifications",
      headers_override=ha(TB))
if r and r.get("ok"):
    print(f"      → B的通知数: {len(r['data'])}")
    if r["data"]:
        NID = r["data"][0]["id"]
        t("标记已读", "POST", f"/api/partnerships/{PID}/notifications/{NID}/read",
          headers_override=ha(TB))

# 统计
r = t("获取统计", "GET", f"/api/partnerships/{PID}/stats",
      headers_override=ha(TA))
if r and r.get("ok"):
    print(f"      → 连续天数: {r['data']['streak']}")
    print(f"      → 热力图: {len(r['data']['heatmap'])}天")
    print(f"      → 周节奏: {len(r['data']['weekly'])}天")

print(f"\n✅ 核心功能: {PASS}通过 {FAIL}失败")
P3 = (PASS, FAIL); PASS=0; FAIL=0

# ============================================================
print("\n" + "="*60)
print("4️⃣  设置测试")
print("="*60)

t("获取设置", "GET", "/api/settings", headers_override=ha(TA))
t("关闭每日提醒", "PUT", "/api/settings",
  {"dailyReminder": False}, headers_override=ha(TA))
r = t("验证已关闭", "GET", "/api/settings", headers_override=ha(TA))
if r and r.get("ok"):
    print(f"      → dailyReminder: {r['data']['dailyReminder']}")
t("恢复每日提醒", "PUT", "/api/settings",
  {"dailyReminder": True}, headers_override=ha(TA))

print(f"\n✅ 设置: {PASS}通过 {FAIL}失败")
P4 = (PASS, FAIL); PASS=0; FAIL=0

# ============================================================
print("\n" + "="*60)
print("5️⃣  增值系统测试")
print("="*60)

t("购买头像框", "POST", f"/api/partnerships/{PID}/commerce/purchases",
  {"productId": "avatar-frame"}, headers_override=ha(TA))
t("购买节日皮肤", "POST", f"/api/partnerships/{PID}/commerce/purchases",
  {"productId": "festival-skin"}, headers_override=ha(TA))

r = t("获取已购清单", "GET", f"/api/partnerships/{PID}/commerce/purchases",
      headers_override=ha(TA))
if r and r.get("ok"):
    print(f"      → 已购: {r['data'].get('purchased', [])}")

t("使用头像框", "PUT", f"/api/partnerships/{PID}/commerce/dress",
  {"productId": "avatar-frame"}, headers_override=ha(TA))

t("获取活跃装扮", "GET", f"/api/partnerships/{PID}/commerce/dress",
  headers_override=ha(TA))

t("购买纪念卡", "POST", f"/api/partnerships/{PID}/commerce/purchases",
  {"productId": "memory-card"}, headers_override=ha(TA))

t("生成纪念卡", "POST", f"/api/partnerships/{PID}/commerce/memories",
  {"productId": "memory-card"}, headers_override=ha(TA))

t("获取纪念", "GET", f"/api/partnerships/{PID}/commerce/memories",
  headers_override=ha(TA))

t("加入挑战", "POST", f"/api/partnerships/{PID}/commerce/challenges/heart/join",
  {"challengeId": "heart"}, headers_override=ha(TA))

print(f"\n✅ 增值系统: {PASS}通过 {FAIL}失败")
P5 = (PASS, FAIL); PASS=0; FAIL=0

# ============================================================
print("\n" + "="*60)
print("6️⃣  CSV 导出测试")
print("="*60)

import io
r = requests.get(f"{API}/api/partnerships/{PID}/export/csv", headers=ha(TA))
if r.status_code == 200 and "csv" in r.headers.get("Content-Type", ""):
    PASS += 1
    print(f"  ✅ CSV 导出成功")
    print(f"     Content-Type: {r.headers.get('Content-Type')}")
    print(f"     Content-Disposition: {r.headers.get('Content-Disposition')}")
    lines = r.text.strip().split("\n")
    print(f"     行数: {len(lines)}（含表头）")
    if len(lines) > 0:
        print(f"     表头: {lines[0]}")
    if len(lines) > 1:
        print(f"     数据行: {lines[1]}")
else:
    FAIL += 1
    print(f"  ❌ CSV 导出失败: status={r.status_code}")

print(f"\n✅ CSV: {PASS}通过 {FAIL}失败")
P6 = (PASS, FAIL); PASS=0; FAIL=0

# ============================================================
print("\n" + "="*60)
print("7️⃣  积分 & 商城测试")
print("="*60)

# Give B points by completing a task (use hug, not touched by A)
r = requests.patch(f"{API}/api/partnerships/{PID}/tasks/hug",
    headers=ha(TB))
if r.json().get("ok"):
    PASS += 1
    print("  ✅ B 完成任务获得积分")
else:
    FAIL += 1
    print(f"  ❌ B 任务失败: {r.json()}")

# Create shop item
r = t("A上架商品", "POST", f"/api/partnerships/{PID}/shop/items",
      {"name": "奶茶券", "point_cost": 10}, headers_override=ha(TA))
ITEM_ID = r["data"]["id"] if r and r.get("ok") else None

# List items
r = t("B查看商城列表", "GET", f"/api/partnerships/{PID}/shop/items",
      headers_override=ha(TB))
if r and r.get("ok"):
    print(f"      → 商品数: {len(r['data'])}")

# Buy item
t("B兑换商品", "POST", f"/api/partnerships/{PID}/shop/buy",
  {"itemId": ITEM_ID}, headers_override=ha(TB))

# Check inventory
r = t("B查看库存", "GET", f"/api/partnerships/{PID}/shop/inventory",
      headers_override=ha(TB))
if r and r.get("ok"):
    print(f"      → 库存数: {len(r['data'])}")

# Check points
r = t("A查询积分", "GET", f"/api/partnerships/{PID}/shop/points",
      headers_override=ha(TA))
if r and r.get("ok"):
    print(f"      → A积分: {r['data']['partner_points']}")

# Achievements
r = t("查看成就定义", "GET", f"/api/partnerships/{PID}/achievements/definitions",
      headers_override=ha(TA))
if r and r.get("ok"):
    earned = sum(1 for d in r['data'] if d['earned'])
    print(f"      → 成就数: {len(r['data'])}个定义, {earned}个已获得")

print(f"\n✅ 商城: {PASS}通过 {FAIL}失败")
P7 = (PASS, FAIL); PASS=0; FAIL=0

# ============================================================
print("\n" + "="*60)
print("8️⃣  登出 & Token 失效测试")
print("="*60)

t("A登出", "POST", "/api/auth/logout", headers_override=ha(TA))

# 重新登录以获取新 token（B要清理数据）
t("A用旧Token访问（应失败）", "GET", "/api/auth/me",
  headers_override=ha(TA), expect_ok=False)

# 重新登录
r = t("A重新登录", "POST", "/api/auth/login",
      {"email": ea, "password": "pass123"})
TA2 = r["data"]["token"] if r and r.get("ok") else None

print(f"\n✅ 登出: {PASS}通过 {FAIL}失败")
P8 = (PASS, FAIL); PASS=0; FAIL=0

# ============================================================
# 总结
# ============================================================
total_pass = sum(p for p, f in [P1, P2, P3, P4, P5, P6, P7, P8])
total_fail = sum(f for p, f in [P1, P2, P3, P4, P5, P6, P7, P8])

print("\n" + "="*60)
print("📊  全功能测试报告")
print("="*60)
print(f" 1️⃣ 认证系统:      {P1[0]}✅ {P1[1]}❌")
print(f" 2️⃣ 搭档关系:      {P2[0]}✅ {P2[1]}❌")
print(f" 3️⃣ 核心功能:      {P3[0]}✅ {P3[1]}❌")
print(f" 4️⃣ 设置:          {P4[0]}✅ {P4[1]}❌")
print(f" 5️⃣ 增值系统:      {P5[0]}✅ {P5[1]}❌")
print(f" 6️⃣ CSV 导出:      {P6[0]}✅ {P6[1]}❌")
print(f" 7️⃣ 商城/成就:     {P7[0]}✅ {P7[1]}❌")
print(f" 8️⃣ 登出/Token:    {P8[0]}✅ {P8[1]}❌")
print(f" ─────────────────────────────")
print(f" 总计:             {total_pass}✅ {total_fail}❌")

if total_fail > 0:
    print("\n⚠️  存在失败的测试项，请检查上述日志")
    sys.exit(1)
else:
    print("\n🎉 所有测试通过！")
