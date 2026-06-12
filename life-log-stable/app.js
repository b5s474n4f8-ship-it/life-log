"use strict";

const STORAGE_KEY = "life-log-stable-v1";
const IDLE_LIMIT_MS = 2 * 60 * 1000;
const AUTOSAVE_DELAY_MS = 500;

const FIELD_DEFS = [
  {
    id: "spiritual",
    title: "灵修",
    prompt:
      "今天是否有祷告、读经、默想、敬拜或其他灵修实践？有哪些触动、提醒、问题、挣扎或领受？今天与上帝的关系状态如何？",
    description: "记录与信仰、属灵生命和内在成长相关的内容。",
    optionsLabel: "可多选，不必互相排除",
    options: ["祷告", "读经", "默想", "敬拜", "安静等候", "有触动", "有挣扎", "关系亲近", "关系疏远", "不确定"],
  },
  {
    id: "sleep",
    title: "睡眠",
    prompt: "昨晚睡了多久？睡眠质量如何？醒来后的恢复感如何？今天是否有午休或补觉？时长和恢复效果如何？",
    optionsLabel: "睡眠信号",
    options: ["睡得深", "浅睡或易醒", "醒来有恢复", "恢复感不足", "午休", "补觉", "白天困倦", "不确定"],
    metrics: [
      { id: "sleepHours", label: "昨晚睡眠小时", type: "number", min: 0, step: 0.5 },
      { id: "napMinutes", label: "午休/补觉分钟", type: "number", min: 0, step: 5 },
    ],
  },
  {
    id: "dream",
    title: "梦境",
    prompt: "是否记得梦境？有哪些画面、情节、人物、情绪或象征值得记录？",
    description: "无需分析，只记录内容即可。",
    optionsLabel: "记得的部分",
    options: ["清楚记得", "只记得片段", "只记得情绪", "有人物", "有场景", "有象征", "不想记录"],
  },
  {
    id: "body",
    title: "身体状态",
    prompt: "今天身体有哪些值得记录的信号？例如疼痛、疲劳、胃口变化、经期、头痛、过敏、精力变化、身体紧绷或放松等。",
    description: "只记录身体层面的观察和感受。",
    optionsLabel: "身体信号",
    options: ["疲劳", "疼痛", "紧绷", "放松", "头痛", "胃口变化", "经期", "过敏", "精力上升", "精力下降"],
  },
  {
    id: "food",
    title: "饮食",
    prompt: "今天的饮食情况如何？是否规律进餐？胃口如何？有没有特别满足、不适、吃得过多或过少的情况？饮食对身体状态和能量有什么影响？",
    description: "不需要记录具体吃了什么。",
    optionsLabel: "饮食感受",
    options: ["规律", "不规律", "胃口好", "胃口弱", "满足", "不适", "吃多", "吃少", "滋养身体", "影响能量"],
  },
  {
    id: "movement",
    title: "运动",
    prompt: "今天是否有运动、八段锦、散步、拉伸或其他身体活动？时长如何？过程中和结束后的身体感受如何？",
    optionsLabel: "活动类型",
    options: ["八段锦", "普拉提", "散步", "拉伸", "力量训练", "家务活动", "其他身体活动", "想动但没动"],
    metrics: [{ id: "movementMinutes", label: "运动/活动分钟", type: "number", min: 0, step: 5 }],
  },
  {
    id: "rest",
    title: "放松与娱乐",
    prompt: "今天有什么让我放松、开心，或只是暂时逃开了一会儿？这些内容结束后，我是更恢复，还是更空掉？",
    description: "娱乐可以是滋养，也可能是逃开；这里只做观察，不做审判。",
    optionsLabel: "可同时选择看似矛盾的感受",
    options: ["看剧", "音乐", "阅读", "游戏", "刷手机", "社交媒体", "真的放松", "有点麻木", "开心", "空掉", "其他"],
    metrics: [{ id: "restMinutes", label: "大概放松/娱乐分钟", type: "number", min: 0, step: 5 }],
  },
  {
    id: "inner",
    title: "内在状态",
    prompt: "今天整体处于什么状态？有哪些持续存在的情绪、想法、关注点、压力、期待、困惑或内在议题？",
    description: "关注当天整体的心理和内在体验，而非具体事件经过。",
    optionsLabel: "内在天气",
    options: ["安静", "焦虑", "疲惫", "期待", "混乱", "清明", "压力", "喜悦", "低落", "不确定"],
  },
  {
    id: "energy",
    title: "能量变化",
    prompt: "今天哪些事情明显让我恢复能量、感到滋养或被支持？哪些事情明显让我消耗、疲惫或失去动力？为什么？",
    description: "重点记录影响能量的具体事件和原因。",
    optionsLabel: "能量方向",
    options: ["恢复", "被滋养", "被支持", "消耗", "疲惫", "失去动力", "先消耗后恢复", "恢复和消耗并存"],
  },
  {
    id: "creation",
    title: "创造",
    prompt:
      "今天是否有任何创造性的行动、表达或产出？例如写作、教学准备、整理思路、记录观察、形成框架、解决问题、完成作品、提出问题、学习后的输出等。",
    description: "创造不一定是完成作品，而是让想法、经验或价值产生新的形式。",
    optionsLabel: "创造形式",
    options: ["写作", "教学准备", "整理思路", "记录观察", "形成框架", "解决问题", "完成作品", "提出问题", "学习输出"],
  },
  {
    id: "inspiration",
    title: "灵感",
    prompt: "今天是否出现值得保留的想法、洞见、观察、主题、句子、创意、问题或未来想探索的方向？",
    description: "只记录灵感本身，不要求立即展开。",
    optionsLabel: "灵感类型",
    options: ["想法", "洞见", "观察", "主题", "句子", "创意", "问题", "未来方向"],
  },
  {
    id: "relationship",
    title: "关系",
    prompt: "今天有没有值得记录的人际互动、关系变化、深度对话、冲突、支持、陪伴、连接感或疏离感？这些互动对我产生了什么影响？",
    description: "重点记录人与人之间发生了什么，以及自己的感受。",
    optionsLabel: "关系信号",
    options: ["支持", "陪伴", "深度对话", "冲突", "连接感", "疏离感", "被理解", "没被理解", "需要界限"],
  },
  {
    id: "free",
    title: "自由记录",
    prompt: "任何不属于以上分类，但希望未来回顾时能看到的内容。可以记录当天的重要事件、环境变化、旅行见闻、随机感悟或其他补充内容。",
    optionsLabel: "可选线索",
    options: ["重要事件", "环境变化", "旅行见闻", "随机感悟", "需要补充", "暂时放在这里"],
  },
];

const KEYWORD_BANK = [
  "祷告",
  "读经",
  "安静",
  "挣扎",
  "睡眠",
  "疲惫",
  "恢复",
  "散步",
  "八段锦",
  "焦虑",
  "期待",
  "写作",
  "课程",
  "朋友",
  "家人",
  "手机",
  "放松",
  "创造",
  "灵感",
  "关系",
  "感恩",
  "压力",
  "身体",
  "饮食",
  "上帝",
];

let store = loadStore();
let selectedDateKey = toDateKey(new Date());
let autosaveTimer = null;
let activeSession = null;
let lastActivityAt = 0;
let lastTimerPersistAt = 0;
let saveMessageTimer = null;

const elements = {};

document.addEventListener("DOMContentLoaded", () => {
  cacheElements();
  reconcileOpenSessions();
  renderForm();
  bindEvents();
  setSelectedDate(selectedDateKey);
  renderAll();
  startTimerLoop();
  registerServiceWorker();
});

function cacheElements() {
  elements.todayTitle = document.querySelector("#todayTitle");
  elements.todayWritingTime = document.querySelector("#todayWritingTime");
  elements.timerState = document.querySelector("#timerState");
  elements.dateInput = document.querySelector("#dateInput");
  elements.entryForm = document.querySelector("#entryForm");
  elements.saveEntry = document.querySelector("#saveEntry");
  elements.saveMessage = document.querySelector("#saveMessage");
  elements.historyList = document.querySelector("#historyList");
  elements.weeklyReview = document.querySelector("#weeklyReview");
  elements.exportJson = document.querySelector("#exportJson");
  elements.exportJsonTop = document.querySelector("#exportJsonTop");
  elements.exportMarkdown = document.querySelector("#exportMarkdown");
  elements.importJson = document.querySelector("#importJson");
  elements.prevDay = document.querySelector("#prevDay");
  elements.nextDay = document.querySelector("#nextDay");
}

function bindEvents() {
  document.querySelectorAll(".nav-button").forEach((button) => {
    button.addEventListener("click", () => switchView(button.dataset.view));
  });

  elements.dateInput.addEventListener("change", () => {
    finalizeActiveSession();
    setSelectedDate(elements.dateInput.value || toDateKey(new Date()));
    renderAll();
  });

  elements.prevDay.addEventListener("click", () => {
    finalizeActiveSession();
    setSelectedDate(shiftDateKey(selectedDateKey, -1));
    renderAll();
  });

  elements.nextDay.addEventListener("click", () => {
    finalizeActiveSession();
    setSelectedDate(shiftDateKey(selectedDateKey, 1));
    renderAll();
  });

  elements.entryForm.addEventListener("input", handleFormActivity);
  elements.entryForm.addEventListener("change", handleFormActivity);
  elements.entryForm.addEventListener("focusin", beginWritingActivity);
  elements.entryForm.addEventListener("touchstart", beginWritingActivity, { passive: true });
  elements.entryForm.addEventListener("click", beginWritingActivity);

  elements.saveEntry.addEventListener("click", () => {
    saveCurrentEntry({ manual: true });
    showSaveMessage("已保存。今天的你已经被轻轻放在这里。");
  });

  elements.exportJson.addEventListener("click", exportJsonBackup);
  elements.exportJsonTop.addEventListener("click", exportJsonBackup);
  elements.exportMarkdown.addEventListener("click", exportMarkdown);
  elements.importJson.addEventListener("change", importJsonBackup);

  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "hidden") {
      persistCurrentEntry({ manual: false });
      finalizeActiveSession();
    }
  });

  window.addEventListener("pagehide", persistAndFinalize);
  window.addEventListener("beforeunload", persistAndFinalize);
}

function renderForm() {
  elements.entryForm.innerHTML = FIELD_DEFS.map((field) => {
    const optionsMarkup = field.options?.length
      ? `
        <div class="option-group">
          <p class="option-label">${escapeHtml(field.optionsLabel || "可多选")}</p>
          <div class="chips">
            ${field.options
              .map(
                (option) => `
                  <label class="chip">
                    <input type="checkbox" name="${field.id}__option" value="${escapeAttribute(option)}" />
                    <span>${escapeHtml(option)}</span>
                  </label>
                `,
              )
              .join("")}
          </div>
        </div>
      `
      : "";

    const metricsMarkup = field.metrics?.length
      ? `
        <div class="metric-grid">
          ${field.metrics
            .map(
              (metric) => `
                <label class="metric-field">
                  <span>${escapeHtml(metric.label)}</span>
                  <input
                    type="${metric.type || "text"}"
                    name="${field.id}__metric__${metric.id}"
                    min="${metric.min ?? ""}"
                    step="${metric.step ?? ""}"
                    inputmode="decimal"
                  />
                </label>
              `,
            )
            .join("")}
        </div>
      `
      : "";

    return `
      <section class="field-card" data-field-id="${field.id}">
        <div class="field-header">
          <div class="field-title-row">
            <h3>${escapeHtml(field.title)}</h3>
            <span class="empty-hint">可留空</span>
          </div>
          <p class="prompt">${escapeHtml(field.prompt)}</p>
          ${field.description ? `<p class="description">${escapeHtml(field.description)}</p>` : ""}
        </div>
        ${optionsMarkup}
        ${metricsMarkup}
        <textarea name="${field.id}__text" placeholder="写一两句就可以。"></textarea>
      </section>
    `;
  }).join("");
}

function renderAll() {
  renderTodayHeader();
  renderEntryIntoForm();
  renderTimer();
  renderHistory();
  renderWeeklyReview();
}

function renderTodayHeader() {
  elements.todayTitle.textContent = formatDateTitle(selectedDateKey);
  elements.dateInput.value = selectedDateKey;
}

function renderEntryIntoForm() {
  const entry = getEntry(selectedDateKey, false);
  FIELD_DEFS.forEach((field) => {
    const value = entry?.fields?.[field.id] || {};
    const textarea = elements.entryForm.querySelector(`[name="${field.id}__text"]`);
    if (textarea) textarea.value = value.text || "";

    elements.entryForm.querySelectorAll(`[name="${field.id}__option"]`).forEach((input) => {
      input.checked = Array.isArray(value.options) && value.options.includes(input.value);
    });

    field.metrics?.forEach((metric) => {
      const input = elements.entryForm.querySelector(`[name="${field.id}__metric__${metric.id}"]`);
      if (input) input.value = value.metrics?.[metric.id] ?? "";
    });
  });
}

function renderTimer() {
  const entry = getEntry(selectedDateKey, false);
  const total = (entry?.totalWritingSeconds || 0) + getLiveSessionSeconds();
  elements.todayWritingTime.textContent = formatDuration(total);
  elements.timerState.textContent = activeSession ? "正在记录" : total > 0 ? "已暂停" : "未开始";
}

function renderHistory() {
  const entries = Object.values(store.entries || {})
    .filter((entry) => entry && entry.date)
    .sort((a, b) => b.date.localeCompare(a.date));

  if (!entries.length) {
    elements.historyList.innerHTML = `<p class="empty-state">还没有记录。今天写下一点点，就会出现在这里。</p>`;
    return;
  }

  elements.historyList.innerHTML = entries
    .map((entry) => {
      const recordedTitles = FIELD_DEFS.filter((field) => hasFieldContent(entry.fields?.[field.id])).map((field) => field.title);
      const titles = recordedTitles.length ? recordedTitles.join("、") : "还没有填写具体项目";
      return `
        <button class="history-card" type="button" data-date="${entry.date}">
          <strong>${formatDateTitle(entry.date)}</strong>
          <p>记录用时：${formatDuration(entry.totalWritingSeconds || 0)}</p>
          <p>已记录：${escapeHtml(titles)}</p>
        </button>
      `;
    })
    .join("");

  elements.historyList.querySelectorAll(".history-card").forEach((card) => {
    card.addEventListener("click", () => {
      finalizeActiveSession();
      setSelectedDate(card.dataset.date);
      switchView("todayView");
      renderAll();
      window.scrollTo({ top: 0, behavior: "smooth" });
    });
  });
}

function renderWeeklyReview() {
  const recentKeys = getRecentDateKeys(7);
  const recentEntries = recentKeys.map((key) => store.entries?.[key]).filter(Boolean);
  const recordedEntries = recentEntries.filter((entry) => entryHasAnyContent(entry));
  const totalWritingSeconds = recentEntries.reduce((sum, entry) => sum + (entry.totalWritingSeconds || 0), 0);
  const keywordItems = getWeeklyKeywords(recentEntries);

  const cards = [
    reviewCard(
      "本周概览",
      `
        <p>本周记录了 ${recordedEntries.length} 天。</p>
        <p>本周总记录用时约 ${formatDuration(totalWritingSeconds)}。</p>
        <p>${
          recordedEntries.length < 3
            ? "本周记录还不多，可以先继续记录，不需要急着总结。"
            : "这些内容只是帮你看见自己，不用拿它们评判自己。"
        }</p>
      `,
    ),
    reviewCard("本周常出现的主题或关键词", keywordItems.length ? listMarkup(keywordItems) : "<p>暂时还没有足够的关键词。继续记录就好。</p>"),
  ];

  FIELD_DEFS.forEach((field) => {
    cards.push(reviewCard(field.title, buildFieldReview(field, recentEntries)));
  });

  cards.push(reviewCard("下周可以尝试的温和小行动", orderedListMarkup(suggestNextActions(recentEntries))));
  elements.weeklyReview.innerHTML = cards.join("");
}

function buildFieldReview(field, entries) {
  const fieldEntries = entries
    .map((entry) => ({ entry, value: entry.fields?.[field.id] }))
    .filter(({ value }) => hasFieldContent(value));
  const days = fieldEntries.length;

  if (!days) {
    return `<p>本周没有${escapeHtml(field.title)}记录。没有关系，记得起来的时候再写就好。</p>`;
  }

  const optionCounts = countOptions(fieldEntries.map(({ value }) => value));
  const topOptions = Object.entries(optionCounts)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 8)
    .map(([label, count]) => `${label} ${count}天`);

  if (field.id === "spiritual") {
    const practices = ["祷告", "读经", "默想", "敬拜", "安静等候"]
      .map((name) => `${name} ${optionCounts[name] || 0}天`)
      .join("，");
    return `
      <p>本周有灵修记录 ${days} 天。</p>
      <p>${practices}。</p>
      ${topOptions.length ? `<p>其他常见线索：${escapeHtml(topOptions.join("，"))}。</p>` : ""}
    `;
  }

  if (field.id === "sleep") {
    const hours = numericMetrics(fieldEntries, "sleepHours");
    const naps = numericMetrics(fieldEntries, "napMinutes");
    return `
      <p>本周有睡眠记录 ${days} 天。</p>
      ${hours.length ? `<p>平均夜间睡眠约 ${roundOne(average(hours))} 小时。</p>` : "<p>还没有填写具体睡眠小时。</p>"}
      ${sum(naps) > 0 ? `<p>午休/补觉总计约 ${sum(naps)} 分钟。</p>` : ""}
      ${topOptions.length ? `<p>睡眠信号：${escapeHtml(topOptions.join("，"))}。</p>` : ""}
    `;
  }

  if (field.id === "movement") {
    const minutes = numericMetrics(fieldEntries, "movementMinutes");
    const movementCount = fieldEntries.filter(({ value }) => (value.metrics?.movementMinutes || 0) > 0 || hasAnyOption(value, ["八段锦", "普拉提", "散步", "拉伸", "力量训练", "家务活动", "其他身体活动"])).length;
    const details = ["八段锦", "普拉提", "散步", "拉伸", "力量训练", "家务活动"]
      .filter((name) => optionCounts[name])
      .map((name) => `${name} ${optionCounts[name]}次`);
    return `
      <p>本周运动或身体活动 ${movementCount} 次。</p>
      <p>已记录的活动时间总计约 ${sum(minutes)} 分钟。</p>
      ${details.length ? `<p>${escapeHtml(details.join("，"))}。</p>` : ""}
    `;
  }

  if (field.id === "rest") {
    const minutes = numericMetrics(fieldEntries, "restMinutes");
    return `
      <p>本周有放松与娱乐记录 ${days} 天。</p>
      ${sum(minutes) > 0 ? `<p>已记录的放松/娱乐时间约 ${sum(minutes)} 分钟。</p>` : ""}
      ${topOptions.length ? `<p>出现过：${escapeHtml(topOptions.join("，"))}。</p>` : ""}
      <p>这里允许“真的放松”和“有点麻木”同时存在，只先看见，不急着定性。</p>
    `;
  }

  if (field.id === "energy") {
    return `
      <p>本周有能量变化记录 ${days} 天。</p>
      ${topOptions.length ? `<p>能量线索：${escapeHtml(topOptions.join("，"))}。</p>` : ""}
      ${extractShortLines(fieldEntries, ["恢复", "滋养", "支持"], 4, "恢复能量的事情")}
      ${extractShortLines(fieldEntries, ["消耗", "疲惫", "失去动力"], 4, "消耗能量的事情")}
    `;
  }

  if (field.id === "creation" || field.id === "inspiration") {
    return `
      <p>本周有${escapeHtml(field.title)}记录 ${days} 天。</p>
      ${topOptions.length ? `<p>形式或线索：${escapeHtml(topOptions.join("，"))}。</p>` : ""}
      ${extractShortLines(fieldEntries, [], 4, "值得保留的内容")}
    `;
  }

  if (field.id === "relationship") {
    return `
      <p>本周有关系记录 ${days} 天。</p>
      ${topOptions.length ? `<p>关系信号：${escapeHtml(topOptions.join("，"))}。</p>` : ""}
      <p>如果同时有连接感和疏离感，也可以都算数；关系本来常常不是单一方向。</p>
    `;
  }

  return `
    <p>本周有${escapeHtml(field.title)}记录 ${days} 天。</p>
    ${topOptions.length ? `<p>常见线索：${escapeHtml(topOptions.join("，"))}。</p>` : ""}
    ${extractShortLines(fieldEntries, [], 3, "可以回看的片段")}
  `;
}

function handleFormActivity() {
  beginWritingActivity();
  saveCurrentEntry({ manual: false });
}

function persistAndFinalize() {
  persistCurrentEntry({ manual: false });
  finalizeActiveSession();
}

function beginWritingActivity() {
  lastActivityAt = Date.now();
  if (activeSession) {
    activeSession.lastActivityAt = lastActivityAt;
    return;
  }

  activeSession = {
    id: createId(),
    startedAt: new Date().toISOString(),
    startedAtMs: Date.now(),
    lastActivityAt,
    lastTickAt: Date.now(),
    accumulatedSeconds: 0,
  };

  const entry = getEntry(selectedDateKey, true);
  entry.activeSession = { ...activeSession };
  saveStore();
  renderTimer();
}

function startTimerLoop() {
  window.setInterval(() => {
    if (!activeSession) {
      renderTimer();
      return;
    }

    const now = Date.now();
    if (now - lastActivityAt > IDLE_LIMIT_MS) {
      finalizeActiveSession();
      return;
    }

    const deltaSeconds = Math.max(0, Math.min(5, (now - activeSession.lastTickAt) / 1000));
    activeSession.accumulatedSeconds += deltaSeconds;
    activeSession.lastTickAt = now;

    if (now - lastTimerPersistAt > 5000) {
      const entry = getEntry(selectedDateKey, true);
      entry.activeSession = { ...activeSession };
      saveStore();
      lastTimerPersistAt = now;
    }

    renderTimer();
  }, 1000);
}

function finalizeActiveSession() {
  if (!activeSession) return;

  const now = Date.now();
  const deltaSeconds = Math.max(0, Math.min(5, (now - activeSession.lastTickAt) / 1000));
  activeSession.accumulatedSeconds += deltaSeconds;
  activeSession.lastTickAt = now;

  const durationSeconds = Math.round(activeSession.accumulatedSeconds);
  const entry = getEntry(selectedDateKey, true);
  entry.sessions = Array.isArray(entry.sessions) ? entry.sessions : [];

  if (durationSeconds > 0) {
    entry.sessions.push({
      id: activeSession.id,
      startedAt: activeSession.startedAt,
      endedAt: new Date(activeSession.lastTickAt).toISOString(),
      durationSeconds,
    });
    entry.totalWritingSeconds = (entry.totalWritingSeconds || 0) + durationSeconds;
  }

  entry.activeSession = null;
  entry.updatedAt = new Date().toISOString();
  activeSession = null;
  saveStore();
  renderTimer();
}

function getLiveSessionSeconds() {
  return activeSession ? Math.round(activeSession.accumulatedSeconds) : 0;
}

function saveCurrentEntry({ manual }) {
  window.clearTimeout(autosaveTimer);
  autosaveTimer = window.setTimeout(() => {
    persistCurrentEntry({ manual });
    renderHistory();
    renderWeeklyReview();
    if (!manual) showSaveMessage("已自动保存。", 1000);
  }, manual ? 0 : AUTOSAVE_DELAY_MS);
}

function persistCurrentEntry({ manual }) {
  const fields = readFormFields();
  const existingEntry = getEntry(selectedDateKey, false);
  if (!manual && !activeSession && !existingEntry && !fieldsHaveAnyContent(fields)) return;

  const entry = getEntry(selectedDateKey, true);
  entry.fields = fields;
  entry.updatedAt = new Date().toISOString();
  if (manual) entry.manualSavedAt = new Date().toISOString();
  if (activeSession) entry.activeSession = { ...activeSession };
  saveStore();
}

function readFormFields() {
  const fields = {};
  FIELD_DEFS.forEach((field) => {
    const text = elements.entryForm.querySelector(`[name="${field.id}__text"]`)?.value || "";
    const options = Array.from(elements.entryForm.querySelectorAll(`[name="${field.id}__option"]:checked`)).map((input) => input.value);
    const metrics = {};
    field.metrics?.forEach((metric) => {
      const raw = elements.entryForm.querySelector(`[name="${field.id}__metric__${metric.id}"]`)?.value || "";
      metrics[metric.id] = raw === "" ? "" : Number(raw);
    });
    fields[field.id] = { text, options, metrics };
  });
  return fields;
}

function getEntry(dateKey, createIfMissing) {
  store.entries = store.entries || {};
  if (!store.entries[dateKey] && createIfMissing) {
    store.entries[dateKey] = {
      date: dateKey,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      totalWritingSeconds: 0,
      sessions: [],
      fields: {},
    };
  }
  return store.entries[dateKey];
}

function setSelectedDate(dateKey) {
  selectedDateKey = dateKey || toDateKey(new Date());
  elements.dateInput.value = selectedDateKey;
}

function switchView(viewId) {
  if (viewId !== "todayView") finalizeActiveSession();
  document.querySelectorAll(".view").forEach((view) => view.classList.toggle("active", view.id === viewId));
  document.querySelectorAll(".nav-button").forEach((button) => button.classList.toggle("active", button.dataset.view === viewId));
  renderHistory();
  renderWeeklyReview();
}

function loadStore() {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return { version: 1, entries: {} };
    const parsed = JSON.parse(raw);
    return { version: 1, entries: parsed.entries || {} };
  } catch {
    return { version: 1, entries: {} };
  }
}

function saveStore() {
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
}

function reconcileOpenSessions() {
  Object.values(store.entries || {}).forEach((entry) => {
    const session = entry.activeSession;
    if (!session) return;
    const durationSeconds = Math.round(Number(session.accumulatedSeconds || 0));
    entry.sessions = Array.isArray(entry.sessions) ? entry.sessions : [];
    if (durationSeconds > 0) {
      entry.sessions.push({
        id: session.id || createId(),
        startedAt: session.startedAt || entry.updatedAt || new Date().toISOString(),
        endedAt: session.lastTickAt ? new Date(session.lastTickAt).toISOString() : entry.updatedAt || new Date().toISOString(),
        durationSeconds,
      });
      entry.totalWritingSeconds = (entry.totalWritingSeconds || 0) + durationSeconds;
    }
    entry.activeSession = null;
  });
  saveStore();
}

function exportJsonBackup() {
  finalizeActiveSession();
  const payload = {
    ...store,
    exportedAt: new Date().toISOString(),
    app: "life-log-stable",
  };
  downloadFile(`life-log-backup-${toDateKey(new Date())}.json`, JSON.stringify(payload, null, 2), "application/json");
  showSaveMessage("已生成 JSON 备份。请把它保存到文件里。", 2200);
}

function exportMarkdown() {
  finalizeActiveSession();
  const entries = Object.values(store.entries || {}).sort((a, b) => a.date.localeCompare(b.date));
  const lines = ["# 生命力日志导出", "", `导出时间：${formatDateTime(new Date())}`, ""];
  entries.forEach((entry) => {
    lines.push(`## ${formatDateTitle(entry.date)}`);
    lines.push(`记录用时：${formatDuration(entry.totalWritingSeconds || 0)}`);
    lines.push("");
    FIELD_DEFS.forEach((field) => {
      const value = entry.fields?.[field.id];
      if (!hasFieldContent(value)) return;
      lines.push(`### ${field.title}`);
      if (value.options?.length) lines.push(`标签：${value.options.join("、")}`);
      const metricText = formatMetricLine(field, value.metrics);
      if (metricText) lines.push(metricText);
      if (value.text?.trim()) lines.push(value.text.trim());
      lines.push("");
    });
  });
  downloadFile(`life-log-${toDateKey(new Date())}.md`, lines.join("\n"), "text/markdown");
}

function importJsonBackup(event) {
  const file = event.target.files?.[0];
  if (!file) return;

  const reader = new FileReader();
  reader.onload = () => {
    try {
      const imported = JSON.parse(String(reader.result || "{}"));
      if (!imported.entries || typeof imported.entries !== "object") {
        window.alert("没有识别到可导入的记录。");
        return;
      }
      store.entries = { ...store.entries, ...imported.entries };
      store.version = 1;
      saveStore();
      renderAll();
      window.alert("导入完成。同一天的记录会以导入备份为准。");
    } catch {
      window.alert("导入失败。请确认选择的是之前导出的 JSON 备份。");
    } finally {
      event.target.value = "";
    }
  };
  reader.readAsText(file);
}

function downloadFile(filename, content, type) {
  const blob = new Blob([content], { type });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function getWeeklyKeywords(entries) {
  const counts = {};
  entries.forEach((entry) => {
    FIELD_DEFS.forEach((field) => {
      const value = entry.fields?.[field.id];
      if (!value) return;
      value.options?.forEach((option) => addCount(counts, option, 1));
      const text = value.text || "";
      KEYWORD_BANK.forEach((keyword) => {
        if (text.includes(keyword)) addCount(counts, keyword, 1);
      });
    });
  });
  return Object.entries(counts)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 10)
    .map(([keyword, count]) => `${keyword} ${count}次`);
}

function suggestNextActions(entries) {
  const actions = [];
  const recordedDays = entries.filter(entryHasAnyContent).length;
  const movementMinutes = sum(entries.map((entry) => Number(entry.fields?.movement?.metrics?.movementMinutes || 0)));
  const spiritualDays = entries.filter((entry) => hasFieldContent(entry.fields?.spiritual)).length;
  const restNumbDays = entries.filter((entry) => hasAnyOption(entry.fields?.rest, ["有点麻木", "空掉"])).length;
  const sleepLowRecoveryDays = entries.filter((entry) => hasAnyOption(entry.fields?.sleep, ["恢复感不足", "白天困倦"])).length;

  if (recordedDays < 3) {
    actions.push("先找 3 天回来记录，每天只写最想写的两项也可以。");
  }
  if (movementMinutes < 40) {
    actions.push("安排 1-2 次很短的八段锦、普拉提、散步或拉伸，每次 10-15 分钟就够。");
  }
  if (spiritualDays < 2) {
    actions.push("灵修不用追求完整，下周有一天只留一句真实的话。");
  }
  if (restNumbDays > 0) {
    actions.push("有一次娱乐前轻轻问自己：我现在更想恢复，还是只是想暂时逃开？");
  }
  if (sleepLowRecoveryDays > 1) {
    actions.push("选一个晚上提前一点收尾，让身体先得到一点照顾。");
  }

  if (!actions.length) actions.push("继续保留这个节奏，不需要额外加任务。");
  return actions.slice(0, 3);
}

function extractShortLines(fieldEntries, keywords, limit, title) {
  const snippets = [];
  fieldEntries.forEach(({ value }) => {
    const text = (value.text || "").trim();
    if (!text) return;
    const sentences = text
      .split(/[。！？!?;\n]/)
      .map((item) => item.trim())
      .filter(Boolean);
    sentences.forEach((sentence) => {
      if (snippets.length >= limit) return;
      if (!keywords.length || keywords.some((keyword) => sentence.includes(keyword))) {
        snippets.push(sentence.length > 42 ? `${sentence.slice(0, 42)}...` : sentence);
      }
    });
  });

  if (!snippets.length) return "";
  return `<p>${escapeHtml(title)}：</p>${listMarkup(snippets)}`;
}

function reviewCard(title, body) {
  return `
    <section class="review-card">
      <h3>${escapeHtml(title)}</h3>
      ${body}
    </section>
  `;
}

function listMarkup(items) {
  return `<ul>${items.map((item) => `<li>${escapeHtml(item)}</li>`).join("")}</ul>`;
}

function orderedListMarkup(items) {
  return `<ol>${items.map((item) => `<li>${escapeHtml(item)}</li>`).join("")}</ol>`;
}

function countOptions(values) {
  const counts = {};
  values.forEach((value) => {
    value.options?.forEach((option) => addCount(counts, option, 1));
  });
  return counts;
}

function addCount(counts, key, amount) {
  counts[key] = (counts[key] || 0) + amount;
}

function numericMetrics(fieldEntries, metricId) {
  return fieldEntries
    .map(({ value }) => Number(value.metrics?.[metricId]))
    .filter((number) => Number.isFinite(number) && number > 0);
}

function formatMetricLine(field, metrics = {}) {
  const parts = [];
  field.metrics?.forEach((metric) => {
    const value = metrics[metric.id];
    if (value === "" || value === undefined || value === null) return;
    parts.push(`${metric.label}：${value}`);
  });
  return parts.length ? parts.join("；") : "";
}

function hasFieldContent(value) {
  if (!value) return false;
  if (value.text && value.text.trim()) return true;
  if (value.options && value.options.length) return true;
  if (value.metrics) {
    return Object.values(value.metrics).some((metric) => metric !== "" && metric !== null && metric !== undefined && Number(metric) > 0);
  }
  return false;
}

function fieldsHaveAnyContent(fields) {
  return FIELD_DEFS.some((field) => hasFieldContent(fields?.[field.id]));
}

function entryHasAnyContent(entry) {
  if (!entry) return false;
  return FIELD_DEFS.some((field) => hasFieldContent(entry.fields?.[field.id]));
}

function hasAnyOption(value, options) {
  return Boolean(value?.options?.some((option) => options.includes(option)));
}

function average(numbers) {
  return numbers.length ? sum(numbers) / numbers.length : 0;
}

function sum(numbers) {
  return numbers.reduce((total, number) => total + Number(number || 0), 0);
}

function roundOne(number) {
  return Math.round(number * 10) / 10;
}

function showSaveMessage(message, timeout = 1800) {
  window.clearTimeout(saveMessageTimer);
  elements.saveMessage.textContent = message;
  saveMessageTimer = window.setTimeout(() => {
    elements.saveMessage.textContent = "";
  }, timeout);
}

function toDateKey(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function shiftDateKey(dateKey, amount) {
  const date = parseDateKey(dateKey);
  date.setDate(date.getDate() + amount);
  return toDateKey(date);
}

function parseDateKey(dateKey) {
  const [year, month, day] = dateKey.split("-").map(Number);
  return new Date(year, month - 1, day);
}

function getRecentDateKeys(dayCount) {
  const today = new Date();
  return Array.from({ length: dayCount }, (_, index) => {
    const date = new Date(today);
    date.setDate(today.getDate() - index);
    return toDateKey(date);
  });
}

function formatDateTitle(dateKey) {
  return parseDateKey(dateKey).toLocaleDateString("zh-CN", {
    month: "long",
    day: "numeric",
    weekday: "long",
  });
}

function formatDateTime(date) {
  return date.toLocaleString("zh-CN", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function formatDuration(totalSeconds) {
  const seconds = Math.max(0, Math.round(totalSeconds || 0));
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  if (hours > 0) return `${hours}小时${minutes}分钟`;
  if (minutes > 0) return `${minutes}分钟`;
  return seconds > 0 ? "少于1分钟" : "0分钟";
}

function createId() {
  if (window.crypto?.randomUUID) return window.crypto.randomUUID();
  return `${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function escapeAttribute(value) {
  return escapeHtml(value);
}

function registerServiceWorker() {
  if (!("serviceWorker" in navigator)) return;
  navigator.serviceWorker.register("./sw.js").catch(() => {
    // The app still works without offline caching.
  });
}
