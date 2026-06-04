"""
shop.py — 积分商城系统

积分闭环：
  完成任务 → 获得积分 → 上架商品 → 兑换商品 → 消耗积分

蓝图: shop_bp, url_prefix=/api/partnerships/<pid>/shop
"""

from datetime import datetime
from flask import Blueprint, request
from bson.objectid import ObjectId

from backend.config import get_db
from backend.helpers import ok, fail, require_auth, current_user_id

shop_bp = Blueprint("shop", __name__, url_prefix="/api/partnerships/<pid>/shop")


# ============================================================
# 积分查询
# ============================================================

@shop_bp.route("/points", methods=["GET"])
@require_auth
def get_points(pid):
    """获取当前用户的积分余额"""
    user = current_user_id()
    db = get_db()
    user_doc = db.users.find_one({"_id": user})
    return ok({"partner_points": user_doc.get("partner_points", 0) if user_doc else 0})


# ============================================================
# 商城商品
# ============================================================

@shop_bp.route("/items", methods=["GET"])
@require_auth
def list_shop_items(pid):
    """获取搭档关系下所有活跃的商城商品"""
    db = get_db()
    items = list(db.shop_items.find({
        "partnership_id": ObjectId(pid),
        "is_active": True,
    }).sort("created_at", -1))
    return ok([_fmt_shop_item(item) for item in items])


@shop_bp.route("/items", methods=["POST"])
@require_auth
def create_shop_item(pid):
    """上架商品（需要指定名称和积分价格）"""
    data = request.get_json()
    if not data:
        return fail("请提供商品信息")

    name = data.get("name", "").strip()
    if not name or len(name) < 1:
        return fail("商品名称不能为空")
    if len(name) > 50:
        return fail("商品名称不超过 50 个字符")

    try:
        point_cost = int(data.get("point_cost", 0))
    except (ValueError, TypeError):
        return fail("积分价格必须是整数")
    if point_cost < 1:
        return fail("积分价格至少为 1")
    if point_cost > 99999:
        return fail("积分价格不能超过 99999")

    db = get_db()
    item = {
        "partnership_id": ObjectId(pid),
        "name": name,
        "description": data.get("description", "").strip()[:200],
        "point_cost": point_cost,
        "image_url": data.get("image_url", None),
        "created_by": current_user_id(),
        "is_active": True,
        "created_at": datetime.utcnow(),
        "updated_at": datetime.utcnow(),
    }
    result = db.shop_items.insert_one(item)
    return ok(_fmt_shop_item(db.shop_items.find_one({"_id": result.inserted_id})), 201)


@shop_bp.route("/items/<item_id>", methods=["GET"])
@require_auth
def get_shop_item(pid, item_id):
    """获取单个商品详情"""
    db = get_db()
    item = db.shop_items.find_one({
        "_id": ObjectId(item_id),
        "partnership_id": ObjectId(pid),
        "is_active": True,
    })
    if not item:
        return fail("商品不存在", 404)
    return ok(_fmt_shop_item(item))


@shop_bp.route("/items/<item_id>", methods=["DELETE"])
@require_auth
def delete_shop_item(pid, item_id):
    """下架商品（软删除）"""
    db = get_db()
    item = db.shop_items.find_one({
        "_id": ObjectId(item_id),
        "partnership_id": ObjectId(pid),
        "created_by": current_user_id(),
    })
    if not item:
        return fail("商品不存在或无权限删除", 404)

    db.shop_items.update_one(
        {"_id": ObjectId(item_id)},
        {"$set": {"is_active": False, "updated_at": datetime.utcnow()}},
    )
    return ok({"deleted": True})


# ============================================================
# 兑换
# ============================================================

@shop_bp.route("/buy", methods=["POST"])
@require_auth
def buy_item(pid):
    """用积分兑换商品"""
    data = request.get_json()
    if not data or not data.get("itemId"):
        return fail("请指定要兑换的商品")

    db = get_db()
    user_id = current_user_id()

    # 查找商品
    item = db.shop_items.find_one({
        "_id": ObjectId(data["itemId"]),
        "partnership_id": ObjectId(pid),
        "is_active": True,
    })
    if not item:
        return fail("商品不存在或已下架", 404)

    # 不能购买自己的商品
    if item["created_by"] == user_id:
        return fail("不能兑换自己的商品")

    # 检查余额
    user_doc = db.users.find_one({"_id": user_id})
    points = user_doc.get("partner_points", 0) if user_doc else 0
    cost = item["point_cost"]

    if points < cost:
        return fail(f"积分不足，需要 {cost} 积分，当前 {points} 积分")

    # 扣减积分 + 写入库存
    db.users.update_one({"_id": user_id}, {"$inc": {"partner_points": -cost}})

    db.inventory.insert_one({
        "partnership_id": ObjectId(pid),
        "shop_item_id": ObjectId(data["itemId"]),
        "item_name": item["name"],
        "point_spent": cost,
        "purchased_by": user_id,
        "purchased_at": datetime.utcnow(),
        "used": False,
        "used_at": None,
    })

    fresh_user = db.users.find_one({"_id": user_id})
    return ok({
        "success": True,
        "partner_points": fresh_user.get("partner_points", 0),
        "item_name": item["name"],
        "point_spent": cost,
    })


# ============================================================
# 库存
# ============================================================

@shop_bp.route("/inventory", methods=["GET"])
@require_auth
def get_inventory(pid):
    """获取当前用户已兑换的物品"""
    db = get_db()
    items = list(db.inventory.find({
        "partnership_id": ObjectId(pid),
        "purchased_by": current_user_id(),
    }).sort("purchased_at", -1).limit(50))
    return ok([_fmt_inventory_item(i) for i in items])


@shop_bp.route("/inventory/<inv_id>/use", methods=["POST"])
@require_auth
def use_inventory_item(pid, inv_id):
    """标记物品为已使用"""
    db = get_db()
    item = db.inventory.find_one({
        "_id": ObjectId(inv_id),
        "partnership_id": ObjectId(pid),
        "purchased_by": current_user_id(),
    })
    if not item:
        return fail("物品不存在", 404)
    if item.get("used"):
        return ok({"used": True})  # 幂等

    db.inventory.update_one(
        {"_id": ObjectId(inv_id)},
        {"$set": {"used": True, "used_at": datetime.utcnow()}},
    )
    return ok({"used": True})


# ============================================================
# 内部工具
# ============================================================

def _fmt_shop_item(item):
    return {
        "id": str(item["_id"]),
        "name": item["name"],
        "description": item.get("description", ""),
        "pointCost": item["point_cost"],
        "imageUrl": item.get("image_url"),
        "createdBy": str(item["created_by"]),
        "createdAt": item["created_at"].isoformat() if item.get("created_at") else None,
    }


def _fmt_inventory_item(item):
    return {
        "id": str(item["_id"]),
        "itemName": item["item_name"],
        "pointSpent": item["point_spent"],
        "purchasedAt": item["purchased_at"].isoformat() if item.get("purchased_at") else None,
        "used": item.get("used", False),
        "usedAt": item["used_at"].isoformat() if item.get("used_at") else None,
    }
