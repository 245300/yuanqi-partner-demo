"""
commerce.py — 商业化模块（商品/购买/装扮/纪念/挑战）

蓝图: commerce_bp, url_prefix=/api/partnerships/<pid>/commerce
"""

from datetime import datetime
from flask import Blueprint, request
from bson.objectid import ObjectId

from backend.config import get_db
from backend.helpers import ok, fail, require_auth, current_user_id

commerce_bp = Blueprint("commerce", __name__, url_prefix="/api/partnerships/<pid>/commerce")


# ============================================================
# 商品
# ============================================================

@commerce_bp.route("/products", methods=["GET"])
@require_auth
def get_products(pid):
    """获取所有可购买商品"""
    db = get_db()
    products = list(db.products.find().sort("price", 1))
    return ok([_fmt_product(p) for p in products])


# ============================================================
# 购买
# ============================================================

@commerce_bp.route("/purchases", methods=["GET"])
@require_auth
def get_purchases(pid):
    """获取已购买的商品 ID 集合"""
    db = get_db()
    purchases = set()
    for p in db.purchases.find({"partnership_id": ObjectId(pid)}):
        prod = db.products.find_one({"_id": p["product_id"]})
        if prod:
            purchases.add(prod["product_id"])
    return ok({"purchased": list(purchases)})


@commerce_bp.route("/purchases", methods=["POST"])
@require_auth
def buy_product(pid):
    """购买商品

    请求体: { "productId": "dynamic-theme" }
    """
    data = request.get_json()
    if not data or not data.get("productId"):
        return fail("请指定商品")

    product_id = data["productId"]
    db = get_db()

    product = db.products.find_one({"product_id": product_id})
    if not product:
        return fail("商品不存在", 404)

    # 检查是否已购买
    existing = db.purchases.find_one({
        "partnership_id": ObjectId(pid),
        "product_id": product["_id"],
    })
    if existing:
        return ok({"purchased": True})  # 幂等

    db.purchases.insert_one({
        "partnership_id": ObjectId(pid),
        "product_id": product["_id"],
        "purchased_by": current_user_id(),
        "created_at": datetime.utcnow(),
    })

    # 如果是组合包，自动解锁包含项
    if product.get("is_bundle") and product.get("bundle_includes"):
        for included_id in product["bundle_includes"]:
            included = db.products.find_one({"product_id": included_id})
            if included:
                already = db.purchases.find_one({
                    "partnership_id": ObjectId(pid),
                    "product_id": included["_id"],
                })
                if not already:
                    db.purchases.insert_one({
                        "partnership_id": ObjectId(pid),
                        "product_id": included["_id"],
                        "purchased_by": current_user_id(),
                        "created_at": datetime.utcnow(),
                    })

    return ok({"purchased": True})


# ============================================================
# 装扮
# ============================================================

@commerce_bp.route("/dress", methods=["GET"])
@require_auth
def get_active_dress(pid):
    """获取当前活跃装扮"""
    db = get_db()
    partnership = db.partnerships.find_one({"_id": ObjectId(pid)})
    if not partnership:
        return fail("搭档关系不存在", 404)
    return ok({"activeDress": partnership.get("active_dress")})


@commerce_bp.route("/dress", methods=["PUT"])
@require_auth
def use_dress(pid):
    """启用装扮

    请求体: { "productId": "dynamic-theme" }
    """
    data = request.get_json()
    if not data or not data.get("productId"):
        return fail("请指定装扮")

    product_id = data["productId"]
    db = get_db()

    product = db.products.find_one({"product_id": product_id, "type": "dress"})
    if not product:
        return fail("装扮不存在", 404)

    # 检查是否已购买
    purchase = db.purchases.find_one({
        "partnership_id": ObjectId(pid),
        "product_id": product["_id"],
    })
    if not purchase:
        return fail("请先购买此装扮", 403)

    db.partnerships.update_one(
        {"_id": ObjectId(pid)},
        {"$set": {"active_dress": product_id, "updated_at": datetime.utcnow()}},
    )

    return ok({"activeDress": product_id})


# ============================================================
# 纪念
# ============================================================

@commerce_bp.route("/memories", methods=["GET"])
@require_auth
def get_memories(pid):
    """获取已生成的纪念内容 ID 集合"""
    db = get_db()
    memories = set()
    for m in db.generated_memories.find({"partnership_id": ObjectId(pid)}):
        prod = db.products.find_one({"_id": m["product_id"]})
        if prod:
            memories.add(prod["product_id"])
    return ok({"generated": list(memories)})


@commerce_bp.route("/memories", methods=["POST"])
@require_auth
def generate_memory(pid):
    """生成纪念内容

    请求体: { "productId": "memory-card" }
    """
    data = request.get_json()
    if not data or not data.get("productId"):
        return fail("请指定纪念内容")

    product_id = data["productId"]
    db = get_db()

    product = db.products.find_one({"product_id": product_id, "type": "memory"})
    if not product:
        return fail("纪念内容不存在", 404)

    # 检查是否已购买
    purchase = db.purchases.find_one({
        "partnership_id": ObjectId(pid),
        "product_id": product["_id"],
    })
    if not purchase:
        return fail("请先购买此纪念内容", 403)

    # 检查是否已生成（幂等）
    existing = db.generated_memories.find_one({
        "partnership_id": ObjectId(pid),
        "product_id": product["_id"],
    })
    if existing:
        return ok({"generated": True})

    db.generated_memories.insert_one({
        "partnership_id": ObjectId(pid),
        "product_id": product["_id"],
        "generated_by": current_user_id(),
        "created_at": datetime.utcnow(),
    })

    return ok({"generated": True})


# ============================================================
# 挑战
# ============================================================

@commerce_bp.route("/challenges", methods=["GET"])
@require_auth
def get_challenges(pid):
    """获取搭档关系下的挑战列表（含参与状态）"""
    db = get_db()
    partnership = db.partnerships.find_one({"_id": ObjectId(pid)})
    if not partnership:
        return fail("搭档关系不存在", 404)

    challenges = list(db.challenges.find({"mode": partnership["mode"]}))
    results = []

    for ch in challenges:
        participation = db.challenge_participations.find_one({
            "partnership_id": ObjectId(pid),
            "challenge_id": ch["_id"],
        })
        results.append({
            "id": ch["challenge_id"],
            "title": ch["title"],
            "detail": ch.get("detail", ""),
            "joined": participation is not None,
        })

    return ok(results)


@commerce_bp.route("/challenges/<challenge_id>/join", methods=["POST"])
@require_auth
def toggle_challenge(pid, challenge_id):
    """加入/退出挑战"""
    db = get_db()

    challenge = db.challenges.find_one({"challenge_id": challenge_id})
    if not challenge:
        return fail("挑战不存在", 404)

    existing = db.challenge_participations.find_one({
        "partnership_id": ObjectId(pid),
        "challenge_id": challenge["_id"],
    })

    if existing:
        db.challenge_participations.delete_one({"_id": existing["_id"]})
        return ok({"joined": False})
    else:
        db.challenge_participations.insert_one({
            "partnership_id": ObjectId(pid),
            "challenge_id": challenge["_id"],
            "status": "joined",
            "joined_at": datetime.utcnow(),
        })
        return ok({"joined": True})


# ============================================================
# 内部工具
# ============================================================

def _fmt_product(p):
    return {
        "id": p["product_id"],
        "type": p["type"],
        "title": p["title"],
        "price": str(p["price"]),
        "tag": p.get("tag", ""),
        "detail": p.get("detail", ""),
        "color": p.get("color"),
        "color2": p.get("color2"),
        "soft": p.get("soft"),
        "isBundle": p.get("is_bundle", False),
        "bundleIncludes": p.get("bundle_includes", []),
    }
