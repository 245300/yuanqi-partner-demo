/* discover.js */

function renderDiscover(mode) {
  const ownedCount = ownedProducts().length;
  const bundleBought = isPurchased(bundleProduct.id);

  return `
    <section class="section-title">
      <h3>${__("shop.points")}</h3>
      <span>${state.cache.partnerPoints || 0} pts</span>
    </section>
    <article class="card" style="padding:14px">
      <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap">
        <span style="font-size:14px;font-weight:700">${__("shop.exchange")}</span>
        <button class="primary-button" type="button" data-action="show-create-shop-item" style="font-size:12px;min-height:32px;padding:6px 12px">${__("shop.createItem")}</button>
      </div>
    </article>

    ${state._showCreateShopItem ? `
    <article class="card" style="padding:14px">
      <div style="display:grid;gap:8px">
        <input class="auth-input" id="shop-item-name" type="text" placeholder="${__("shop.itemNamePlaceholder")}" style="padding:0 14px;height:42px">
        <input class="auth-input" id="shop-item-cost" type="number" placeholder="${__("shop.pointCost")}" min="1" value="10" style="padding:0 14px;height:42px">
        <div style="display:flex;gap:8px">
          <button class="primary-button" data-action="save-shop-item" style="flex:1">${__("shop.createItem")}</button>
          <button class="primary-button is-soft" data-action="cancel-create-shop-item" style="flex:1">${__("cancel") || "取消"}</button>
        </div>
      </div>
    </article>
    ` : ""}

    ${state.cache.shopItems && state.cache.shopItems.length > 0 ? `
    <div class="owned-list" style="margin-top:4px">
      ${state.cache.shopItems.map(item => {
        const isOwn = item.createdBy === state.auth?.id;
        const buyable = !isOwn;
        return `
        <article class="card owned-card">
          <div>
            <strong>${h(item.name)}</strong>
            <span>${__("shop.cost", { cost: item.pointCost })}${isOwn ? " · " + __("shop.yourItems") : ""}</span>
          </div>
          <div style="display:flex;gap:6px;align-items:center">
            ${buyable ? `<button class="primary-button" type="button" data-action="buy-shop-item" data-item="${item.id}" style="font-size:12px;min-height:32px;padding:6px 10px">${__("shop.buy")}</button>` : ""}
            ${isOwn ? `<button class="primary-button is-soft" type="button" data-action="delete-shop-item" data-item="${item.id}" style="font-size:12px;min-height:32px;padding:6px 10px">${__("shop.deleteItem")}</button>` : ""}
          </div>
        </article>
      `}).join("")}
    </div>
    ` : `
    <article class="card empty-state" style="margin-top:4px">
      <strong>${__("shop.noItems")}</strong>
      <span>${__("shop.noItemsDesc")}</span>
    </article>
    `}

    <section class="section-title" style="margin-top:10px">
      <h3>${__("shop.inventory")}</h3>
    </section>
    ${state.cache.shopInventory && state.cache.shopInventory.length > 0 ? `
    <div class="owned-list">
      ${state.cache.shopInventory.map(item => `
        <article class="card owned-card">
          <div>
            <strong>${h(item.itemName)}</strong>
            <span>${__("shop.cost", { cost: item.pointSpent })} · ${item.used ? __("shop.used") : __("shop.unused")}</span>
          </div>
          ${!item.used ? `<button class="primary-button is-soft" type="button" data-action="use-inventory-item" data-inv="${item.id}" style="font-size:12px;min-height:32px;padding:6px 10px">${__("shop.markUsed")}</button>` : ""}
        </article>
      `).join("")}
    </div>
    ` : `
    <article class="card empty-state">
      <strong>${__("shop.inventoryEmpty")}</strong>
    </article>
    `}

    <section class="section-title">
      <h3>${__("discover.title")}</h3>
      <span>${__("discover.unlocked", { count: ownedCount })}</span>
    </section>
    ${state.toast ? `<div class="commerce-toast">${state.toast}</div>` : ""}
    <article class="card free-card">
      <span class="value-badge">${__("discover.free")}</span>
      <strong>${__("discover.freeDesc")}</strong>
      <p>${__("discover.freeDetail")}</p>
    </article>

    <section class="section-title">
      <h3>${__("discover.dresses")}</h3>
      <span>¥1.9-3.9</span>
    </section>
    <div class="premium-list">
      ${premiumDresses
        .map((item) => {
          const purchased = isPurchased(item.id);
          const active = state.cache.activeDress === item.id;
          return `
          <article class="card premium-card${active ? " is-active" : ""}">
            <div>
              <span class="value-badge">${item.tag}</span>
              <strong>${item.title}</strong>
              <p>${item.detail}</p>
            </div>
            <div class="product-actions">
              <span class="price">¥${item.price}</span>
              <button class="primary-button${purchased ? " is-soft" : ""}" type="button" data-action="${purchased ? "use-dress" : "buy-product"}" data-product="${item.id}">
                ${active ? __("discover.inUse") : purchased ? __("discover.use") : __("discover.buy")}
              </button>
            </div>
          </article>
        `;
        })
        .join("")}
    </div>

    <section class="section-title">
      <h3>${__("discover.memories")}</h3>
      <span>¥0.9 起</span>
    </section>
    <div class="premium-list">
      ${memoryProducts
        .map((item) => {
          const purchased = isPurchased(item.id);
          const generated = isGenerated(item.id);
          return `
          <article class="card premium-card">
            <div>
              <span class="value-badge">${item.tag}</span>
              <strong>${item.title}</strong>
              <p>${item.detail}</p>
            </div>
            <div class="product-actions">
              <span class="price">¥${item.price}</span>
              <button class="primary-button${purchased ? " is-soft" : ""}" type="button" data-action="${purchased ? "generate-memory" : "buy-product"}" data-product="${item.id}">
                ${generated ? __("discover.generated") : purchased ? __("discover.generate") : __("discover.buy")}
              </button>
            </div>
          </article>
        `;
        })
        .join("")}
    </div>

    <section class="section-title">
      <h3>${__("discover.bundle")}</h3>
      <span>试点测算</span>
    </section>
    <article class="card bundle-card">
      <div>
        <span class="value-badge">${bundleProduct.tag}</span>
        <strong>${bundleProduct.title}</strong>
        <p>${bundleProduct.detail}</p>
        <!-- Mock 数据：试点收入估算是静态演示值 -->
        <small>100 组搭档中若 20% 购买，可形成约 138 元试点收入。</small>
      </div>
      <button class="primary-button${bundleBought ? " is-soft" : ""}" type="button" data-action="buy-product" data-product="${bundleProduct.id}">
        ${bundleBought ? __("discover.owned") : "购买 ¥6.9"}
      </button>
    </article>

    <section class="section-title">
      <h3>${__("discover.challenges")}</h3>
      <span>${__("discover.challengesLabel", { mode: mode.label })}</span>
    </section>
    <div class="challenge-list">
      ${mode.challenges
        .map((challenge) => {
          const joined = Boolean(state.cache.joined[challenge.id]);
          return `
          <article class="card challenge-card">
            <div>
              <strong>${challenge.title}</strong>
              <span>${challenge.detail}</span>
            </div>
            <button class="primary-button${joined ? " is-soft" : ""}" type="button" data-action="join-challenge" data-challenge="${challenge.id}">
              ${joined ? __("discover.joined") : __("discover.notJoined")}
            </button>
          </article>
        `;
        })
        .join("")}
    </div>
  `;
}

// ============================================================
// 渲染 —— 我的页
// ============================================================