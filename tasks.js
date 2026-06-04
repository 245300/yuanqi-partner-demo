/* tasks.js */

function renderTasks(mode) {
  const summary = completion();
  return `
    ${renderHero(mode)}
    <section class="section-title">
      <h3>${__("tasks.title")}</h3>
      <span>${summary.percent}%</span>
    </section>
    <article class="card progress-card">
      <div class="progress-head">
        <span>${mode.goal}</span>
        <span>${__("home.completed", { done: summary.done, total: summary.total })}</span>
      </div>
      <div class="progress-bar"><div class="progress-fill" style="--progress:${summary.percent}%"></div></div>
    </article>
    <section class="section-title">
      <h3>${__("tasks.today")}</h3>
      <span>${__("tasks.status")}</span>
    </section>
    <div class="task-list">
      ${state.cache.tasks.map(renderTask).join("")}
    </div>
    ${state.cache.partnerTasks && state.cache.partnerTasks.length > 0 ? `
    <section class="section-title" style="margin-top:16px">
      <h3>${state.cache.partner ? h(state.cache.partner.display_name) : __("mine.partner")} 的任务</h3>
      <span>${state.cache.partnerTasks.filter(t=>t.done).length}/${state.cache.partnerTasks.length}</span>
    </section>
    <div class="task-list">
      ${state.cache.partnerTasks.map(t => `
        <div class="task-item${t.done ? ' is-done' : ''}" style="pointer-events:none">
          <span class="mini-icon">${icon(t.done ? 'check' : 'plus')}</span>
          <span class="task-copy">
            <strong>${t.title}</strong>
            <span>${t.detail}</span>
          </span>
          <span style="display:grid;justify-items:end;gap:3px;min-width:52px">
            <span class="task-state">${t.done ? __("tasks.done") : __("tasks.pending")}</span>
            <span style="font-size:10px;color:var(--accent);font-weight:700">+${t.pointValue}pts</span>
          </span>
        </div>
      `).join('')}
    </div>
    ` : ''}
  `;
}