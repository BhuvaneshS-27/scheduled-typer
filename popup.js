function syncModeUI() {
  const mode = document.getElementById("modeSelect").value;
  const isEnterOnly = mode === "enter_only";
  document.getElementById("messageGroup").style.display = isEnterOnly ? "none" : "block";
  document.getElementById("enterCheckboxRow").style.display = isEnterOnly ? "none" : "block";
}

async function loadTabs() {
  const select = document.getElementById("tabSelect");
  const tabs = await chrome.tabs.query({});
  select.innerHTML = "";

  tabs.forEach((tab) => {
    if (!tab.url || tab.url.startsWith("chrome://") || tab.url.startsWith("chrome-extension://")) {
      return;
    }
    const option = document.createElement("option");
    option.value = tab.id;
    const label = tab.title ? tab.title.slice(0, 42) : tab.url;
    option.textContent = label;
    if (tab.active) {
      option.selected = true;
    }
    select.appendChild(option);
  });
}

async function renderHistory() {
  const { history = [] } = await chrome.storage.local.get("history");
  const listEl = document.getElementById("historyList");
  listEl.innerHTML = "";

  if (history.length === 0) {
    listEl.innerHTML = '<li class="empty">No scheduled messages yet.</li>';
    return;
  }

  history.forEach((item) => {
    const li = document.createElement("li");
    li.className = "history-item";
    const statusClass = item.status === "Sent" ? "badge-sent" : "badge-pending";
    const safeMsg = item.message.replace(/</g, "&lt;").replace(/>/g, "&gt;");
    const safeTab = (item.tabTitle || "Unknown tab").replace(/</g, "&lt;").replace(/>/g, "&gt;");
    li.innerHTML = `
      <div class="history-meta">
        <span>${item.timeLabel}</span>
        <span class="${statusClass}">${item.status}</span>
      </div>
      <div class="history-tab">Tab: ${safeTab}</div>
      <div class="history-msg">${safeMsg}</div>
    `;
    listEl.appendChild(li);
  });
}

document.addEventListener("DOMContentLoaded", () => {
  document.getElementById("modeSelect").addEventListener("change", syncModeUI);
  syncModeUI();
  loadTabs();
  renderHistory();
});

document.getElementById("clearHistory").addEventListener("click", async () => {
  const alarms = await chrome.alarms.getAll();
  for (const alarm of alarms) {
    if (alarm.name.startsWith("typeAlarm_")) {
      await chrome.alarms.clear(alarm.name);
    }
  }
  await chrome.storage.local.set({ history: [], scheduledTasks: {} });
  renderHistory();
});

document.getElementById("scheduleBtn").addEventListener("click", async () => {
  const tabSelect = document.getElementById("tabSelect");
  const tabId = Number(tabSelect.value);
  const tabTitle = tabSelect.options[tabSelect.selectedIndex]?.textContent || "Selected tab";
  const mode = document.getElementById("modeSelect").value;
  const message = mode === "enter_only" ? "[Enter only]" : document.getElementById("message").value;
  const timeVal = document.getElementById("time").value;
  const pressEnter = mode === "enter_only" ? true : document.getElementById("pressEnter").checked;
  const statusEl = document.getElementById("status");

  if (!tabId || !timeVal || (mode !== "enter_only" && !message)) {
    statusEl.style.color = "#dc2626";
    statusEl.textContent = "Please select a tab, time, and message.";
    return;
  }

  const [hours, minutes] = timeVal.split(":").map(Number);
  const target = new Date();
  target.setHours(hours, minutes, 0, 0);

  if (target <= new Date()) {
    target.setDate(target.getDate() + 1);
  }

  const taskId = Date.now().toString();
  const timeLabel = target.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });

  const { scheduledTasks = {}, history = [] } = await chrome.storage.local.get([
    "scheduledTasks",
    "history"
  ]);

  scheduledTasks[taskId] = {
    id: taskId,
    tabId,
    tabTitle,
    mode,
    message,
    pressEnter
  };

  history.unshift({
    id: taskId,
    tabTitle,
    message,
    timeLabel,
    status: "Scheduled"
  });

  await chrome.storage.local.set({
    scheduledTasks,
    history: history.slice(0, 20)
  });

  chrome.alarms.create(`typeAlarm_${taskId}`, { when: target.getTime() });

  statusEl.style.color = "#16a34a";
  statusEl.textContent = `Scheduled (${mode === "enter_only" ? "Enter only" : "Type & send"}) for ${timeLabel}.`;
  renderHistory();
});
