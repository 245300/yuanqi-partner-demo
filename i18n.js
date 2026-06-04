/**
 * i18n.js — 国际化翻译系统
 *
 * 支持语言: zh-CN (中文), en (English)
 * 使用方式: __("nav.home") 或 __("auth.login", { name: "xxx" })
 *
 * 翻译约定:
 *   键名 = 模块.具体文字 (如 "auth.login", "nav.home")
 *   占位符 = {name} 会被 params 替换
 */

const TRANSLATIONS = {
  "zh-CN": {
    /* ---- 全局 ---- */
    "app.name": "元气搭档",

    /* ---- 底部导航 ---- */
    "nav.home": "首页",
    "nav.tasks": "任务",
    "nav.records": "记录",
    "nav.discover": "增值",
    "nav.mine": "我的",

    /* ---- 认证 ---- */
    "auth.welcome": "欢迎回来",
    "auth.subtitle": "登录账户，与搭档一起元气打卡",
    "auth.noAccount": "还没有账户？",
    "auth.register": "注册",
    "auth.login": "登录",
    "auth.logout": "退出登录",
    "auth.loggingIn": "登录中...",
    "auth.registering": "注册中...",
    "auth.createAccount": "创建账户",
    "auth.registerSubtitle": "注册后即可选择搭档关系，开始元气之旅",
    "auth.hasAccount": "已有账户？",
    "auth.email": "邮箱",
    "auth.password": "密码",
    "auth.passwordHint": "密码（至少 6 位）",
    "auth.username": "用户名",
    "auth.fillAll": "请填写所有字段",
    "auth.fillEmailPassword": "请填写邮箱和密码",
    "auth.passwordTooShort": "密码至少 6 个字符",
    "auth.loginFailed": "登录失败，请重试",
    "auth.registerSuccess": "注册成功，欢迎加入元气搭档！",
    "auth.registerFailed": "注册失败，请重试",
    "auth.inviteCode": "邀请码",
    "auth.inviteCodePlaceholder": "输入邀请码",
    "auth.forgotPassword": "忘记密码？",
    "auth.resetPassword": "重置密码",
    "auth.resetSent": "重置链接已发送到邮箱",
    "auth.newPassword": "新密码（至少 6 位）",
    "auth.resetSuccess": "密码已重置，请重新登录",
    "auth.backToLogin": "返回登录",

    /* ---- 关系选择 ---- */
    "select.title": "选择你们的搭档关系",
    "select.subtitle": "不同关系，不同主题，把健康运动和日常陪伴放进同一个节奏里。",
    "select.join": "已有邀请码？加入搭档关系",
    "select.create": "选择 {mode}",
    "select.inviteTitle": "邀请搭档加入",
    "select.inviteDesc": "请将邀请码分享给你的{partner}<br>对方输入后即可完成绑定",
    "select.copyInvite": "复制邀请码",
    "select.copied": "邀请码已复制",
    "select.waiting": "等待搭档加入...",
    "select.checkStatus": "检查状态",
    "select.joinTitle": "加入搭档关系",
    "select.joinDesc": "请输入搭档分享给你的邀请码",
    "select.joinBtn": "加入",
    "select.joining": "加入中...",
    "select.enterCode": "请输入邀请码",
    "select.joinSuccess": "成功加入搭档关系！",
    "select.joinFailed": "加入失败",

    /* ---- 首页 ---- */
    "home.goal": "本周目标",
    "home.completed": "{done}/{total} 已完成",
    "home.streak": "连续打卡",
    "home.todayProgress": "今日进度",
    "home.todayMood": "今日心情",
    "home.todayTasks": "今日打卡",
    "home.viewAll": "查看全部",
    "home.promise": "我们的约定",
    "home.thisWeek": "本周",
    "home.nudgeSent": "提醒已送达",
    "home.nudgeDesc": "对方已经收到你的元气提醒，等待回应中。",
    "home.nudgeDefault": "互助加油站",
    "home.nudgePlaceholder": "给对方发送一份元气提醒",
    "home.sent": "已发送",
    "home.send": "发送",

    /* ---- 任务 ---- */
    "tasks.title": "任务中心",
    "tasks.today": "今日清单",
    "tasks.status": "今日状态",
    "tasks.done": "完成",
    "tasks.pending": "待办",

    /* ---- 记录 ---- */
    "records.title": "打卡记录",
    "records.streak": "{days} 天连续",
    "records.streakUnit": "天",
    "records.weeklyRate": "本周完成率",
    "records.heatmap": "近 21 天",
    "records.heatmapLabel": "元气热力",
    "records.weekly": "周节奏",
    "records.exportCSV": "导出 CSV",

    /* ---- 增值 ---- */
    "discover.title": "增值中心",
    "discover.unlocked": "已解锁 {count} 项",
    "discover.free": "核心功能免费",
    "discover.freeDesc": "不把基础陪伴体验做成会员限制",
    "discover.freeDetail": "关系选择、搭档绑定、双人任务、打卡提醒、健康记录、基础成就和基础周报继续免费开放。",
    "discover.dresses": "高级装扮",
    "discover.memories": "纪念内容",
    "discover.bundle": "轻量组合包",
    "discover.challenges": "免费挑战仍开放",
    "discover.challengesLabel": "{mode}专属",
    "discover.use": "使用",
    "discover.inUse": "使用中",
    "discover.buy": "购买",
    "discover.owned": "已拥有",
    "discover.generate": "生成",
    "discover.generated": "已生成",
    "discover.joined": "进行中",
    "discover.notJoined": "加入",

    /* ---- 我的 ---- */
    "mine.profile": "个人资料",
    "mine.edit": "编辑",
    "mine.done": "完成",
    "mine.save": "保存",
    "mine.nickname": "昵称",
    "mine.me": "我",
    "mine.partner": "搭档",
    "mine.purchased": "已购权益",
    "mine.goShop": "去增值中心",
    "mine.noPurchases": "暂无付费权益",
    "mine.noPurchasesDesc": "核心功能依然免费可用；需要更强仪式感时，再购买装扮或纪念内容。",
    "mine.settings": "陪伴偏好",
    "mine.reselect": "重新选择",
    "mine.dailyReminder": "每日提醒",
    "mine.partnerHelp": "搭档互助",
    "mine.themeFollow": "主题跟随关系",
    "mine.account": "账户",
    "mine.language": "语言",
    "mine.darkMode": "深色模式",

    /* ---- 提醒 ---- */
    "nudge.sent": "元气提醒已发送给搭档",
    "nudge.cancelled": "已取消提醒",

    /* ---- 通知 ---- */
    "notif.title": "通知",
    "notif.empty": "暂无通知",
    "notif.emptyDesc": "搭档发送的提醒会显示在这里",
    "notif.sentNudge": "给你发送了元气提醒",
    "notif.badge": "新",

    /* ---- Toast / 通用 ---- */
    "toast.partnerJoined": "搭档已加入！",
    "toast.nicknameUpdated": "昵称已更新",
    "toast.nicknameTooShort": "昵称至少 2 个字符",
    "toast.updateFailed": "更新失败",
    "toast.checkFailed": "检查失败，请重试",

    /* ---- 错误 ---- */
    "error.title": "出错了",
    "error.retry": "重新加载",
    "error.unknown": "操作失败，请重试",
    "error.noPartnership": "暂无搭档关系",
    "error.selectPartnership": "请先选择搭档关系",

    /* ---- 语言 ---- */
    "lang.zhCN": "中文",
    "lang.en": "English",

    /* ---- 积分 & 商城 ---- */
    "shop.points": "我的积分",
    "shop.exchange": "积分兑换",
    "shop.buy": "兑换",
    "shop.createItem": "上架商品",
    "shop.itemName": "商品名称",
    "shop.itemNamePlaceholder": "例如：奶茶券",
    "shop.pointCost": "积分价格",
    "shop.bought": "兑换成功！消耗 {cost} 积分",
    "shop.notEnough": "积分不足",
    "shop.noItems": "还没有商品",
    "shop.noItemsDesc": "你的搭档可以上架商品，你也可以为他们上架",
    "shop.yourItems": "我上架的",
    "shop.inventory": "我的兑换",
    "shop.inventoryEmpty": "还没有兑换过商品",
    "shop.used": "已使用",
    "shop.unused": "未使用",
    "shop.markUsed": "标记已使用",
    "shop.deleteItem": "下架",
    "shop.selfBuy": "不能兑换自己的商品",
    "shop.cost": "{cost} 积分",

    /* ---- 成就 ---- */
    "achieve.title": "成就徽章",
    "achieve.count": "{earned}/{total}",
    "achieve.earned": "已获得",
    "achieve.locked": "未解锁",
    "achieve.first_week": "崭新开始",
    "achieve.first_week_desc": "连续打卡 7 天",
    "achieve.moonwalker": "月下漫步者",
    "achieve.moonwalker_desc": "连续打卡 30 天",
    "achieve.double_trouble": "双人成行",
    "achieve.double_trouble_desc": "两人同日完成所有任务 7 天",
    "achieve.early_bird": "早鸟先锋",
    "achieve.early_bird_desc": "累计 10 次早起打卡",
    "achieve.cheerleader": "元气啦啦队",
    "achieve.cheerleader_desc": "累计发送 50 次提醒",
    "achieve.bond": "心有灵犀",
    "achieve.bond_desc": "累计 30 天打卡",
  },

  /* ============================================================
     English Translations
     ============================================================ */
  en: {
    "app.name": "Yuanqi Partner",

    "nav.home": "Home",
    "nav.tasks": "Tasks",
    "nav.records": "Records",
    "nav.discover": "Shop",
    "nav.mine": "Profile",

    "auth.welcome": "Welcome Back",
    "auth.subtitle": "Log in and start your habit journey with your partner",
    "auth.noAccount": "Don't have an account?",
    "auth.register": "Register",
    "auth.login": "Log In",
    "auth.logout": "Log Out",
    "auth.loggingIn": "Logging in...",
    "auth.registering": "Registering...",
    "auth.createAccount": "Create Account",
    "auth.registerSubtitle": "Sign up to choose your partnership and start your journey",
    "auth.hasAccount": "Already have an account?",
    "auth.email": "Email",
    "auth.password": "Password",
    "auth.passwordHint": "Password (min 6 chars)",
    "auth.username": "Username",
    "auth.fillAll": "Please fill in all fields",
    "auth.fillEmailPassword": "Please enter email and password",
    "auth.passwordTooShort": "Password must be at least 6 characters",
    "auth.loginFailed": "Login failed, please try again",
    "auth.registerSuccess": "Registration successful! Welcome to Yuanqi Partner!",
    "auth.registerFailed": "Registration failed, please try again",
    "auth.inviteCode": "Invite Code",
    "auth.inviteCodePlaceholder": "Enter invite code",
    "auth.forgotPassword": "Forgot password?",
    "auth.resetPassword": "Reset Password",
    "auth.resetSent": "Reset link sent to email",
    "auth.newPassword": "New password (min 6 chars)",
    "auth.resetSuccess": "Password reset, please log in",
    "auth.backToLogin": "Back to Login",

    "select.title": "Choose Your Relationship",
    "select.subtitle": "Different modes, different themes — put health and companionship into the same rhythm.",
    "select.join": "Have an invite code? Join a partnership",
    "select.create": "Choose {mode}",
    "select.inviteTitle": "Invite Your Partner",
    "select.inviteDesc": "Share this code with your {partner}<br>They can join by entering it",
    "select.copyInvite": "Copy Invite Code",
    "select.copied": "Invite code copied!",
    "select.waiting": "Waiting for partner...",
    "select.checkStatus": "Check Status",
    "select.joinTitle": "Join a Partnership",
    "select.joinDesc": "Enter the invite code shared by your partner",
    "select.joinBtn": "Join",
    "select.joining": "Joining...",
    "select.enterCode": "Please enter an invite code",
    "select.joinSuccess": "Successfully joined the partnership!",
    "select.joinFailed": "Failed to join",

    "home.goal": "Weekly Goal",
    "home.completed": "{done}/{total} completed",
    "home.streak": "Day Streak",
    "home.todayProgress": "Today's Progress",
    "home.todayMood": "Today's Mood",
    "home.todayTasks": "Today's Tasks",
    "home.viewAll": "View All",
    "home.promise": "Our Promise",
    "home.thisWeek": "This Week",
    "home.nudgeSent": "Reminder Sent",
    "home.nudgeDesc": "Your partner has received your nudge.",
    "home.nudgeDefault": "Cheer Up Station",
    "home.nudgePlaceholder": "Send a cheer-up nudge to your partner",
    "home.sent": "Sent",
    "home.send": "Send",

    "tasks.title": "Task Center",
    "tasks.today": "Today's List",
    "tasks.status": "Status",
    "tasks.done": "Done",
    "tasks.pending": "Pending",

    "records.title": "Records",
    "records.streak": "{days} day streak",
    "records.streakUnit": "days",
    "records.weeklyRate": "Weekly Rate",
    "records.heatmap": "Last 21 Days",
    "records.heatmapLabel": "Heatmap",
    "records.weekly": "Weekly Rhythm",
    "records.exportCSV": "Export CSV",

    "discover.title": "Shop",
    "discover.unlocked": "{count} items unlocked",
    "discover.free": "Core Features Free",
    "discover.freeDesc": "Basic companionship features will never be paywalled",
    "discover.freeDetail": "Relationship selection, partner binding, duo tasks, reminders, health records, basic achievements and weekly reports remain free.",
    "discover.dresses": "Premium Themes",
    "discover.memories": "Memory Items",
    "discover.bundle": "Value Bundle",
    "discover.challenges": "Free Challenges",
    "discover.challengesLabel": "{mode} exclusive",
    "discover.use": "Use",
    "discover.inUse": "In Use",
    "discover.buy": "Buy",
    "discover.owned": "Owned",
    "discover.generate": "Generate",
    "discover.generated": "Generated",
    "discover.joined": "In Progress",
    "discover.notJoined": "Join",

    "mine.profile": "Profile",
    "mine.edit": "Edit",
    "mine.done": "Done",
    "mine.save": "Save",
    "mine.nickname": "Nickname",
    "mine.me": "Me",
    "mine.partner": "Partner",
    "mine.purchased": "Purchased Items",
    "mine.goShop": "Go to Shop",
    "mine.noPurchases": "No purchased items",
    "mine.noPurchasesDesc": "Core features remain free. Come back when you want more personalization.",
    "mine.settings": "Preferences",
    "mine.reselect": "Re-select",
    "mine.dailyReminder": "Daily Reminder",
    "mine.partnerHelp": "Partner Help",
    "mine.themeFollow": "Theme Sync",
    "mine.account": "Account",
    "mine.language": "Language",
    "mine.darkMode": "Dark Mode",

    "nudge.sent": "Nudge sent to your partner!",
    "nudge.cancelled": "Nudge cancelled",

    "notif.title": "Notifications",
    "notif.empty": "No notifications",
    "notif.emptyDesc": "Your partner's nudges will appear here",
    "notif.sentNudge": "sent you a nudge",
    "notif.badge": "New",

    "toast.partnerJoined": "Your partner has joined!",
    "toast.nicknameUpdated": "Nickname updated",
    "toast.nicknameTooShort": "Nickname must be at least 2 characters",
    "toast.updateFailed": "Update failed",
    "toast.checkFailed": "Check failed, please try again",

    "error.title": "Something went wrong",
    "error.retry": "Retry",
    "error.unknown": "Operation failed, please try again",
    "error.noPartnership": "No partnership found",
    "error.selectPartnership": "Please select a partnership first",

    "lang.zhCN": "中文",
    "lang.en": "English",

    "shop.points": "My Points",
    "shop.exchange": "Exchange Shop",
    "shop.buy": "Buy",
    "shop.createItem": "List Item",
    "shop.itemName": "Item Name",
    "shop.itemNamePlaceholder": "e.g. Milk Tea Coupon",
    "shop.pointCost": "Point Cost",
    "shop.bought": "Purchased! Spent {cost} points",
    "shop.notEnough": "Not enough points",
    "shop.noItems": "No items yet",
    "shop.noItemsDesc": "Your partner can list items for exchange",
    "shop.yourItems": "My Listings",
    "shop.inventory": "My Purchases",
    "shop.inventoryEmpty": "No purchases yet",
    "shop.used": "Used",
    "shop.unused": "Unused",
    "shop.markUsed": "Mark Used",
    "shop.deleteItem": "Remove",
    "shop.selfBuy": "Cannot buy your own item",
    "shop.cost": "{cost} pts",

    "achieve.title": "Achievements",
    "achieve.count": "{earned}/{total}",
    "achieve.earned": "Earned",
    "achieve.locked": "Locked",
    "achieve.first_week": "Fresh Start",
    "achieve.first_week_desc": "7-day streak",
    "achieve.moonwalker": "Moon Walker",
    "achieve.moonwalker_desc": "30-day streak",
    "achieve.double_trouble": "Double Trouble",
    "achieve.double_trouble_desc": "Both complete all tasks for 7 days",
    "achieve.early_bird": "Early Bird",
    "achieve.early_bird_desc": "10 early check-ins",
    "achieve.cheerleader": "Cheerleader",
    "achieve.cheerleader_desc": "50 nudges sent",
    "achieve.bond": "Bond",
    "achieve.bond_desc": "30 total check-in days",
  },
};

// ============================================================
// i18n 实例
// ============================================================

const i18n = {
  _lang: "zh-CN",

  /** 获取当前语言 */
  getLang() {
    return this._lang;
  },

  /** 设置语言并持久化 */
  setLang(lang) {
    if (!TRANSLATIONS[lang]) return;
    this._lang = lang;
    localStorage.setItem("yuanqi_lang", lang);
    document.documentElement.lang = lang === "en" ? "en" : "zh-CN";
    // 触发语言变更事件（供 app.js 重新渲染）
    window.dispatchEvent(new CustomEvent("langchange"));
  },

  /** 初始化：从 localStorage 恢复语言偏好 */
  init() {
    const saved = localStorage.getItem("yuanqi_lang");
    if (saved && TRANSLATIONS[saved]) {
      this._lang = saved;
    }
    document.documentElement.lang = this._lang === "en" ? "en" : "zh-CN";
  },

  /**
   * 翻译一个键
   * @param {string} key - 如 "nav.home"
   * @param {object} params - 可选占位符替换
   * @returns {string}
   */
  t(key, params = {}) {
    const map = TRANSLATIONS[this._lang] || TRANSLATIONS["zh-CN"];
    let text = map[key];
    if (text === undefined) {
      // 回退到 zh-CN
      text = TRANSLATIONS["zh-CN"][key];
    }
    if (text === undefined) {
      // 键不存在则返回键本身
      return key;
    }
    // 替换占位符 {xxx}
    return text.replace(/\{(\w+)\}/g, (_, k) => params[k] !== undefined ? params[k] : `{${k}}`);
  },
};

// 全局快捷方式
const __ = i18n.t.bind(i18n);
