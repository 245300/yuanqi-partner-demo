/* events.js — 事件调度 */

app.addEventListener("click", async (event) => {
  const target = event.target.closest("[data-action]");
  if (!target) return;

  const action = target.dataset.action;
  const modeKey = target.dataset.mode;

  try {
    // 每次新操作清除上次的 error（保持 UI 整洁）
    state.error = null;

    /* ========== 认证 ========== */

    if (action === "show-reset-password") {
      state.showResetPassword = true;
      state._resetStep = null;
      state._resetToken = null;
      state.authError = null;
      render();
      return;
    }

    if (action === "send-reset-token") {
      const email = document.getElementById("reset-email")?.value?.trim();
      if (!email) {
        state.authError = "请填写邮箱";
        render();
        return;
      }
      state.loading = true;
      render();
      try {
        const result = await api.auth.forgotPassword(email);
        state._resetToken = result.reset_token;
        state.loading = false;
        state.authError = null;
        render();
      } catch (err) {
        state.loading = false;
        state.authError = err.message || "发送失败";
        render();
      }
      return;
    }

    if (action === "do-reset-password") {
      const password = document.getElementById("reset-new-password")?.value;
      if (!password || password.length < 6) {
        state.authError = __("auth.passwordTooShort");
        render();
        return;
      }
      state.loading = true;
      render();
      try {
        await api.auth.resetPassword(state._resetToken, password);
        state._resetStep = "done";
        state.loading = false;
        state.authError = null;
        render();
      } catch (err) {
        state.loading = false;
        state.authError = err.message || "重置失败";
        render();
      }
      return;
    }

    if (action === "show-register") {
      state.showRegister = true;
      state.showResetPassword = false;
      state.authError = null;
      render();
      return;
    }

    if (action === "show-login") {
      state.showRegister = false;
      state.showResetPassword = false;
      state._resetStep = null;
      state._resetToken = null;
      state.authError = null;
      render();
      return;
    }

    if (action === "login") {
      const email = document.getElementById("login-email")?.value?.trim();
      const password = document.getElementById("login-password")?.value;

      if (!email || !password) {
        state.authError = __("auth.fillEmailPassword");
        render();
        return;
      }

      state.loading = true;
      render();

      try {
        const result = await api.auth.login({ email, password });
        localStorage.setItem("token", result.token);
        state.auth = result.user;
        state.cache.user = { id: result.user.id, name: result.user.display_name };
        if (result.user.settings) state.cache.settings = result.user.settings;
        state.loading = false;
        state.showRegister = false;
        state.authError = null;
        render();
        return;
      } catch (err) {
        state.loading = false;
        state.authError = err.message || __("auth.loginFailed");
        render();
        return;
      }
    }

    if (action === "register") {
      const username = document.getElementById("register-username")?.value?.trim();
      const email = document.getElementById("register-email")?.value?.trim();
      const password = document.getElementById("register-password")?.value;

      if (!username || !email || !password) {
        state.authError = __("auth.fillAll");
        render();
        return;
      }
      if (password.length < 6) {
        state.authError = __("auth.passwordTooShort");
        render();
        return;
      }

      state.loading = true;
      render();

      try {
        const result = await api.auth.register({ username, email, password });
        localStorage.setItem("token", result.token);
        state.auth = result.user;
        state.cache.user = { id: result.user.id, name: result.user.display_name };
        state.loading = false;
        state.showRegister = false;
        state.authError = null;
        showToast(__("auth.registerSuccess"));
        // 首次注册显示引导教程
        if (!localStorage.getItem("yuanqi_onboarded") && state.mode) {
          state._showOnboarding = true;
        }
        render();
        return;
      } catch (err) {
        state.loading = false;
        state.authError = err.message || __("auth.registerFailed");
        render();
        return;
      }
    }

    if (action === "upload-avatar") {
      document.getElementById("avatar-input")?.click();
      return;
    }

    if (action === "avatar-file-selected" || (action === "avatar-file-selected" === false)) {
      // handled by change event below
    }

    if (action === "logout") {
      const confirmed = await _confirm(__("auth.logout") + "？确定退出当前账户？");
      if (!confirmed) return;
      try {
        await api.auth.logout();
      } catch (_) { /* ignore */ }
      localStorage.removeItem("token");
      state.auth = null;
      state.authError = null;
      state.showRegister = false;
      state.mode = null;
      state.cache.partnership = null;
      state.cache.user = null;
      state.cache.settings = { dailyReminder: true, partnerHelp: true, themeFollow: true };
      render();
      return;
    }

    /* ========== 关系选择与切换 ========== */

    if (action === "choose-mode") {
      const newMode = target.dataset.mode;

      // 先检查是否已有关系（可能是 inviting 状态）
      state.loading = true;
      state.loadingLabel = "创建搭档关系...";
      render();

      const result = await api.selectMode(newMode);

      // 如果已有 inviting 关系，返回邀请码
      if (result._inviting) {
        state.mode = result.mode;
        api._mode = result.mode;
        state.inviteCode = result.inviteCode;
        state.partnerStatus = "inviting";
        state.cache.partnership = result.partnership;
        state.loading = false;
        render();
        _startSSE(state.cache.partnership?.id);
        return;
      }

      // 如果已有 active 关系，直接进入
      if (result.partnership && result.partnership.status === "active") {
        state.mode = result.mode;
        api._mode = result.mode;
        state.partnerStatus = "bound";
        state.cache.partnership = result.partnership;
        state.tab = "home";
        state.toast = "";
        state.cache.user = { id: result.user?.id, name: result.user?.name || "我" };

        state.loading = true;
        state.loadingLabel = "加载中...";
        render();

        const modeData = await api.loadModeData(state.mode);
        state.cache.tasks = modeData.tasks;
        state.cache.partnerTasks = modeData.partnerTasks || [];
        state.cache.mood = modeData.mood;
        state.cache.nudge = modeData.nudge;
        state.cache.activeDress = modeData.activeDress;
        state.cache.purchases = modeData.purchases;
        state.cache.memories = modeData.memories;
        state.cache.joined = modeData.joined;
  state.cache.partner = modeData.partner;
  await _preloadStats();

        state.loading = false;
        render();
        return;
      }

      // 新建邀请
      state.mode = result.mode;
      state.inviteCode = result.inviteCode;
      state.partnerStatus = "inviting";
      state.cache.partnership = result.partnership;
      state.cache.user = { id: result.user?.id, name: result.user?.name || "我" };
      state.loading = false;
      render();
      _startPolling();
      return;
    }

    if (action === "switch-mode") {
      const newMode = target.dataset.mode;
      if (newMode === state.mode) return;

      state.mode = newMode;
      api._mode = newMode;
      state.tab = "home";
      state._tabSwitched = true;
      state.toast = "";
      state.loading = true;
      state.loadingLabel = "加载中...";
      render();

      try {
        api._mode = state.mode;
        const modeData = await api.loadModeData(state.mode);
        state.cache.tasks = modeData.tasks;
        state.cache.partnerTasks = modeData.partnerTasks || [];
        state.cache.mood = modeData.mood;
        state.cache.nudge = modeData.nudge;
        state.cache.activeDress = modeData.activeDress;
        state.cache.purchases = modeData.purchases;
        state.cache.memories = modeData.memories;
        state.cache.joined = modeData.joined;
        state.cache.partner = modeData.partner;
        state.cache.partnership = modeData.partnership;
        state.loading = false;
        render();
      } catch (_) {
        // 没有此模式的关系 → 初始化邀请
        api._mode = state.mode;
        state.loading = false;
        // 先查是否有邀请中的关系
        const existing = await api.checkPartnership(state.mode);
        if (existing && existing.status === "inviting") {
          state.partnerStatus = "inviting";
          state.inviteCode = existing.inviteCode;
          state.cache.partnership = existing;
          _startSSE(existing.id);
        } else {
          // 全新创建邀请
          state.partnerStatus = null;
          state.inviteCode = null;
          state.toast = "此模式还没有搭档，请创建邀请";
          state.mode = null;
        }
        render();
      }
      return;
    }

    /* ========== 返回选择页 ========== */

    if (action === "back-select") {
      _stopSSE();
      state.mode = null;
      state.tab = "home";
      state.partnerStatus = null;
      state.inviteCode = null;
      state.showJoinInput = false;
      state.toast = "";
      state.error = null;
      render();
      return;
    }

    /* ========== 展示/隐藏加入界面 ========== */

    if (action === "show-join") {
      state.showJoinInput = true;
      state.authError = null;
      render();
      return;
    }

    /* ========== 通过邀请码加入 ========== */

    if (action === "join") {
      const code = document.getElementById("join-code")?.value?.trim().toUpperCase();
      if (!code) {
        state.authError = __("select.enterCode");
        render();
        return;
      }

      state.loading = true;
      state.authError = null;
      render();

      try {
        const result = await api.joinPartnership(code);
        // 加入成功 → 进入应用
        state.mode = result.mode;
        api._mode = result.mode;
        state.partnerStatus = "bound";
        state.cache.partnership = result.partnership;
        state.cache.user = { id: result.user?.id, name: result.user?.name || "我" };
        state.showJoinInput = false;
        state.tab = "home";
        state.toast = "";
        state.loading = false;

        // 加载模式数据
        state.loading = true;
        state.loadingLabel = "加载中...";
        render();

        const modeData = await api.loadModeData(state.mode);
        state.cache.tasks = modeData.tasks;
        state.cache.partnerTasks = modeData.partnerTasks || [];
        state.cache.mood = modeData.mood;
        state.cache.nudge = modeData.nudge;
        state.cache.activeDress = modeData.activeDress;
        state.cache.purchases = modeData.purchases;
        state.cache.memories = modeData.memories;
        state.cache.joined = modeData.joined;
  state.cache.partner = modeData.partner;
  await _preloadStats();

        state.loading = false;
        showToast(__("select.joinSuccess"));
        _startSSE(state.cache.partnership?.id);
        render();
      } catch (err) {
        state.loading = false;
        state.authError = err.message || __("select.joinFailed");
        render();
      }
      return;
    }

    /* ========== 检查搭档是否已加入（轮询） ========== */

    if (action === "check-partnership") {
      try {
        const partnership = await api.checkPartnership();
        if (partnership && partnership.status === "active") {
          _stopSSE();
          // 搭档已加入 → 进入应用
          state.partnerStatus = "bound";
          state.cache.partnership = partnership;
          state.tab = "home";
          state.toast = "";
          state.inviteCode = null;

          state.loading = true;
          state.loadingLabel = "加载中...";
          render();

          const modeData = await api.loadModeData(state.mode);
          state.cache.tasks = modeData.tasks;
          state.cache.partnerTasks = modeData.partnerTasks || [];
          state.cache.mood = modeData.mood;
          state.cache.nudge = modeData.nudge;
          state.cache.activeDress = modeData.activeDress;
          state.cache.purchases = modeData.purchases;
          state.cache.memories = modeData.memories;
          state.cache.joined = modeData.joined;
  state.cache.partner = modeData.partner;
  await _preloadStats();

          state.loading = false;
          showToast(__("toast.partnerJoined"));
          render();
        } else {
          showToast("搭档还未加入，邀请码有效，请耐心等待"); // 临时通知，不翻译
        }
      } catch (err) {
        showToast(__("toast.checkFailed"));
      }
      return;
    }

    /* ========== 复制邀请码 ========== */

    if (action === "copy-code") {
      if (state.inviteCode) {
        try {
          navigator.clipboard.writeText(state.inviteCode);
          showToast(__("select.copied"));
        } catch (_) {
          showToast("邀请码: " + state.inviteCode);
        }
      }
      return;
    }

    /* ========== Tab 切换 ========== */

    /* ========== Tab 切换 ========== */

    if (action === "tab") {
      state.tab = target.dataset.tab;
      state._tabSwitched = true; // 触发转场动画
      if (state.tab === "mine") {
        if (!state.cache.achievementDefs) {
          api.getAchievementDefs().then(defs => {
            state.cache.achievementDefs = defs || [];
            render();
          }).catch(() => {});
        }
        if (!state.cache.partner && _currentPid) {
          api.getPartnerInfo().then(info => {
            state.cache.partner = info;
            render();
          }).catch(() => {});
        }
      }


      if (state.tab === "discover") {
        // 延迟加载商城数据
        if (!state.cache.shopItems) {
          api.getShopItems().then(items => {
            state.cache.shopItems = items || [];
            render();
          }).catch(() => {});
        }
        if (!state.cache.shopInventory) {
          api.getInventory().then(inv => {
            state.cache.shopInventory = inv || [];
            render();
          }).catch(() => {});
        }
      }
      if (state.tab !== "discover") state.toast = "";

      // 首次进入首页时加载积分和统计数据
      if (state.tab === "home") {
        if (!state.cache.stats) {
          state.loading = false;
          api.getStats().then(stats => {
            state.cache.stats = stats;
            render();
          }).catch(() => {});
        }
        if (state.cache.partnerPoints === undefined) {
          api.getPoints().then(data => {
            state.cache.partnerPoints = data.partner_points;
            render();
          }).catch(() => {});
        }
        render();
        return;
      }

      // 首次进入记录页时加载统计数据
      if (state.tab === "records" && !state.cache.stats) {
        state.loading = state.tab === "records";
        render();
        api.getStats()
          .then((stats) => {
            state.cache.stats = stats;
            state.loading = false;
            render();
          })
          .catch(() => {
            state.loading = false;
            render();
          });
        return;
      }

      render();
      return;
    }

    /* ========== 任务打卡 ========== */

    if (action === "toggle-task") {
      const taskId = target.dataset.task;
      const updatedTask = await api.toggleTask(state.mode, taskId);
      if (updatedTask) {
        const idx = state.cache.tasks.findIndex((t) => t.id === taskId);
        if (idx !== -1) {
          state.cache.tasks[idx].done = updatedTask.done;
        }
      }
      render();
      return;
    }

    /* ========== 心情选择 ========== */

    if (action === "set-mood") {
      const moodId = target.dataset.mood;
      await api.setMood(state.mode, moodId);
      state.cache.mood = moodId;
      render();
      return;
    }

    /* ========== 发送提醒 ========== */

    if (action === "send-nudge") {
      const newNudge = await api.toggleNudge(state.mode);
      state.cache.nudge = newNudge;
      showToast(newNudge ? "元气提醒已发送给搭档" : "已取消提醒");
      render();
      return;
    }

    /* ========== 加入挑战 ========== */

    if (action === "join-challenge") {
      const challengeId = target.dataset.challenge;
      const joined = await api.toggleChallenge(state.mode, challengeId);
      state.cache.joined[challengeId] = joined;
      showToast(joined ? "已加入挑战" : "已退出挑战");
      render();
      return;
    }

    /* ========== 购买商品 ========== */

    if (action === "buy-product") {
      const productId = target.dataset.product;
      target.disabled = true;
      render();

      await api.buyProduct(state.mode, productId);
      state.cache.purchases[productId] = true;

      // 组合包自动解锁包含项
      if (productId === bundleProduct.id) {
        bundleIncludes.forEach((id) => {
          state.cache.purchases[id] = true;
        });
      }

      const product = [...premiumDresses, ...memoryProducts, bundleProduct].find(
        (item) => item.id === productId
      );
      showToast(`${product ? product.title : "增值权益"}已解锁（演示支付）`);
      render();
      return;
    }

    /* ========== 使用装扮 ========== */

    if (action === "use-dress") {
      const productId = target.dataset.product;
      const product = premiumDresses.find((item) => item.id === productId);
      if (product && isPurchased(productId)) {
        await api.useDress(state.mode, productId);
        state.cache.activeDress = productId;

        // 立即更新主题色
        const mode = modes[state.mode];
        setTheme(mode);

        showToast(`${product.title}已应用到当前${modes[state.mode].label}模式`);
        render();
      }
      return;
    }

    /* ========== 生成纪念 ========== */

    if (action === "generate-memory") {
      const productId = target.dataset.product;
      const product = memoryProducts.find((item) => item.id === productId);
      if (product && isPurchased(productId)) {
        await api.generateMemory(state.mode, productId);
        state.cache.memories[productId] = true;
        showToast(`${product.title}已生成，可保存和分享`);
        render();
      }
      return;
    }

    /* ========== 设置开关 ========== */

    if (action === "toggle-setting") {
      const settingKey = target.dataset.setting;
      const currentVal = state.cache.settings[settingKey];
      const newVal = !currentVal;

      // 乐观更新
      state.cache.settings[settingKey] = newVal;
      render();

      // 同步到后端
      await api.updateSetting(settingKey, newVal);
      return;
    }

    /* ========== 通知面板 ========== */

    if (action === "show-notifications") {
      state.showNotifications = true;
      render();
      // 后台加载通知列表
      api.getNotifications().then((list) => {
        state.cache.notifications = list || [];
        render();
      }).catch(() => {});
      return;
    }

    if (action === "close-notifications") {
      state.showNotifications = false;
      render();
      return;
    }

    if (action === "mark-notification-read") {
      const nudgeId = target.dataset.nudge;
      if (nudgeId) {
        api.markNotificationRead(nudgeId).catch(() => {});
        const n = state.cache.notifications.find((x) => x.id === nudgeId);
        if (n) n.status = "read";
        render();
      }
      return;
    }

    /* ========== 语言切换 ========== */

    if (action === "toggle-dark-mode") {
      const current = state.cache.settings.darkMode || false;
      _applyDarkMode(!current);
      render();
      return;
    }

    if (action === "toggle-lang") {
      const lang = target.dataset.lang;
      if (lang && typeof i18n !== "undefined" && i18n.getLang() !== lang) {
        i18n.setLang(lang);
        state.cache.settings.language = lang;
        // 重新渲染整个界面
        render();
      }
      return;
    }

    /* ========== 通知 ========== */

    if (action === "enable-notifications") {
      _enableNotifications();
      render();
      return;
    }

    /* ========== 个人资料编辑 ========== */

    if (action === "toggle-edit-profile") {
      state.editingProfile = !state.editingProfile;
      render();
      return;
    }

    if (action === "save-profile") {
      const newName = document.getElementById("profile-name")?.value?.trim();
      if (!newName || newName.length < 2) {
        showToast(__("toast.nicknameTooShort"));
        return;
      }
      try {
        const updated = await api.updateProfile({ display_name: newName });
        state.auth.display_name = updated.display_name;
        state.cache.user.name = updated.display_name;
        state.editingProfile = false;
        showToast(__("toast.nicknameUpdated"));
        render();
      } catch (err) {
        showToast(err.message || "更新失败");
      }
      return;
    }

    /* ========== 商城 ========== */

    if (action === "show-create-shop-item") {
      state._showCreateShopItem = true;
      render();
      return;
    }

    if (action === "cancel-create-shop-item") {
      state._showCreateShopItem = false;
      render();
      return;
    }

    if (action === "save-shop-item") {
      const name = document.getElementById("shop-item-name")?.value?.trim();
      const cost = parseInt(document.getElementById("shop-item-cost")?.value);
      if (!name || !cost || cost < 1) {
        showToast("请填写商品名称和积分价格");
        return;
      }
      try {
        await api.createShopItem({ name, point_cost: cost });
        state._showCreateShopItem = false;
        const items = await api.getShopItems();
        state.cache.shopItems = items || [];
        showToast("商品已上架");
        render();
      } catch (err) {
        showToast(err.message || "上架失败");
      }
      return;
    }

    if (action === "buy-shop-item") {
      const itemId = target.dataset.item;
      try {
        const result = await api.buyShopItem(itemId);
        state.cache.partnerPoints = result.partner_points;
        const inv = await api.getInventory();
        state.cache.shopInventory = inv || [];
        showToast(__("shop.bought", { cost: result.point_spent || result.partner_points }));
        render();
      } catch (err) {
        showToast(err.message || __("shop.notEnough"));
      }
      return;
    }

    if (action === "delete-shop-item") {
      const itemId = target.dataset.item;
      const confirmed = await _confirm("确定下架此商品？");
      if (!confirmed) return;
      try {
        await api.deleteShopItem(itemId);
        const items = await api.getShopItems();
        state.cache.shopItems = items || [];
        render();
      } catch (err) {
        showToast(err.message || "下架失败");
      }
      return;
    }

    if (action === "use-inventory-item") {
      const invId = target.dataset.inv;
      try {
        await api.useInventoryItem(invId);
        const inv = await api.getInventory();
        state.cache.shopInventory = inv || [];
        render();
      } catch (err) {
        showToast(err.message || "操作失败");
      }
      return;
    }

    /* ========== CSV 导出 ========== */

    if (action === "export-csv") {
      try {
        await api.exportCSV();
        showToast("CSV 已下载");
      } catch (err) {
        showToast(err.message || "导出失败");
      }
      return;
    }

    /* ========== 引导教程 ========== */

    if (action === "complete-onboarding") {
      localStorage.setItem("yuanqi_onboarded", "1");
      state._showOnboarding = false;
      render();
      return;
    }

    /* ========== 重试初始化 ========== */

    if (action === "retry-init") {
      state.error = null;
      state.loading = true;
      render();
      init();
      return;
    }
  } catch (err) {
    console.error(`Action "${action}" failed:`, err);
    state.error = err.message || __("error.unknown");
    state.loading = false;
    render();
  }
});

// ============================================================
// 键盘快捷键 — 登录/注册表单回车提交
// ============================================================
document.addEventListener("keydown", (event) => {
  if (event.key !== "Enter") return;
  if (!state.auth) {
    if (state.showRegister) {
      const btn = document.querySelector('[data-action="register"]');
      if (btn) btn.click();
    } else {
      const btn = document.querySelector('[data-action="login"]');
      if (btn) btn.click();
    }
  }
});

// ============================================================
// 头像上传文件选择
// ============================================================
document.addEventListener("change", async (event) => {
  const target = event.target;
  if (target.id !== "avatar-input" || !target.files || !target.files[0]) return;
  const file = target.files[0];
  if (file.size > 2 * 1024 * 1024) {
    showToast("图片不能超过 2MB");
    return;
  }
  try {
    const result = await api.uploadAvatar(file);
    if (state.auth) state.auth.avatar_url = result.avatar_url;
    if (state.cache.user) state.cache.user.avatar_url = result.avatar_url;
    showToast("头像已更新");
    render();
  } catch (err) {
    showToast(err.message || "上传失败");
  }
  target.value = "";
});

// ============================================================
// 桌面推送通知 — 请求权限
// ============================================================
function _enableNotifications() {
  if (!("Notification" in window)) {
    showToast("此浏览器不支持桌面通知");
    return;
  }
  if (Notification.permission === "granted") {
    showToast("通知已开启");
    return;
  }
  Notification.requestPermission().then((perm) => {
    if (perm === "granted") {
      showToast("通知已开启");
      new Notification("元气搭档", { body: "通知已开启，搭档动态会实时推送给你" });
    } else {
      showToast("通知权限被拒绝");
    }
  });
}

// ============================================================
// 语言变更时重新渲染
// ============================================================

document.addEventListener("keydown", (event) => {
  if (event.key !== "Enter") return;
  if (!state.auth) {
    if (state.showRegister) {
      const btn = document.querySelector('[data-action="register"]');
      if (btn) btn.click();
    } else {
      const btn = document.querySelector('[data-action="login"]');
      if (btn) btn.click();
    }
  }
});

// ============================================================
// 语言变更时重新渲染
// ============================================================