/* records.js */

function renderRecords(mode) {
  const summary = completion();
  const stats = state.cache.stats;

  // 如果 stats 还没加载好，显示骨架屏
  if (!stats) {
    return `
      <section class="section-title"><h3>${__("records.title")}</h3><span>...</span></section>
      <div class="skeleton-card skeleton"></div>
      <section class="section-title"><h3>${__("records.heatmap")}</h3><span>...</span></section>
      <div class="skeleton-block skeleton" style="height:120px"></div>
      <section class="section-title"><h3>${__("records.weekly")}</h3><span>...</span></section>
      <div class="skeleton-block skeleton" style="height:126px"></div>
    `;
  }

  // 从 API 获取连续天数（如果不可用则回退 hardcoded）
  const streakDays = stats.streak || mode.streak;

  // 热力图
  const heatmap = stats.heatmap || [];
  const heatmapHtml = heatmap.length
    ? heatmap
        .map(
          (d) =>
            `<span class="record-day${d.active ? " is-hot" : ""}">${d.day}</span>`
        )
        .join("")
    : // 降级：如果没有真实数据，用之前的 mock 逻辑
      Array.from({ length: 21 }, (_, i) => {
        const hot = i < Math.max(7, Math.min(21, summary.done * 4));
        return `<span class="record-day${hot ? " is-hot" : ""}">${i + 1}</span>`;
      }).join("");

  // 周节奏
  const weekly = stats.weekly || [];
  const weeklyHtml = weekly.length
    ? weekly
        .map(
          (d) => `
        <span class="bar">
          <span style="--height:${d.value}px"></span>
          <span>${d.label}</span>
        </span>
      `
        )
        .join("")
    : // 降级
      [42, 64, 36, 82, 74, 56, 90]
        .map(
          (v, i) => `
        <span class="bar">
          <span style="--height:${v}px"></span>
          <span>周${["一", "二", "三", "四", "五", "六", "日"][i]}</span>
        </span>
      `
        )
        .join("");

  return `
    <section class="section-title">
      <h3>${__("records.title")}</h3>
      <span>${__("records.streak", { days: streakDays })}</span>
    </section>
    <article class="card progress-card">
      <div class="progress-head">
        <span>${__("records.weeklyRate")}</span>
        <span>${summary.percent}%</span>
      </div>
      <div class="progress-bar"><div class="progress-fill" style="--progress:${summary.percent}%"></div></div>
    </article>

    <section class="section-title">
      <h3>${__("records.heatmap")}</h3>
      <span>${__("records.heatmapLabel")}</span>
    </section>
    <div class="record-grid">
      ${heatmapHtml}
    </div>

    <section class="section-title">
      <h3>${__("records.weekly")}</h3>
      <span>${mode.pkLeft}</span>
    </section>
    <article class="card bar-chart">
      ${weeklyHtml}
    </article>

    <section class="section-title">
      <h3>${__("records.exportCSV")}</h3>
    </section>
    <div style="text-align:center;margin-bottom:12px">
      <button class="primary-button" type="button" data-action="export-csv">
        ${icon("chart")} ${__("records.exportCSV")}
      </button>
    </div>
  `;
}

// ============================================================
// 渲染 —— 增值页
// ============================================================