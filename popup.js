function syncModeUI() {
  const mode = document.getElementById("modeSelect").value;
  const isEnterOnly = mode === "enter_only";
  document.getElementById("messageGroup").style.display = isEnterOnly ? "none" : "block";
  document.getElementById("enterCheckboxRow").style.display = isEnterOnly ? "none" : "block";
}

async function loadTabs() {
  const select = document.getElementById("tabSelect");
  const tabs = await chrome.tabs.query({});
  select.replaceChildren();

  tabs.forEach((tab) => {
    if (
      !tab.url ||
      tab.url.startsWith("chrome://") ||
      tab.url.startsWith("chrome-extension://") ||
      tab.url.startsWith("about:") ||
      tab.url.startsWith("moz-extension://")
    ) {
      return;
    }
    const option = document.createElement("option");
    option.value = tab.id;
    option.dataset.url = tab.url;
    const label = tab.title ? tab.title.slice(0, 42) : tab.url;
    option.textContent = label;
    if (tab.active) {
      option.selected = true;
    }
    select.appendChild(option);
  });
}

async function cancelScheduledTask(taskId) {
  const alarmName = `typeAlarm_${taskId}`;
  await chrome.alarms.clear(alarmName);

  const data = await chrome.storage.local.get([
    "scheduledTasks",
    "history",
    "cancelledTaskIds"
  ]);

  const scheduledTasks = data.scheduledTasks || {};
  const history = data.history || [];
  const cancelledTaskIds = Array.from(
    new Set([taskId, ...(data.cancelledTaskIds || [])])
  ).slice(0, 50);

  delete scheduledTasks[taskId];

  const updatedHistory = history.map((item) =>
    item.id === taskId && item.status === "Scheduled"
      ? { ...item, status: "Cancelled" }
      : item
  );

  await chrome.storage.local.set({
    scheduledTasks,
    history: updatedHistory,
    cancelledTaskIds
  });

  const statusEl = document.getElementById("status");
  statusEl.style.color = "#b91c1c";
  statusEl.textContent = "Scheduled message cancelled.";
  await renderHistory();
}

async function renderHistory() {
  const { history = [] } = await chrome.storage.local.get("history");
  const listEl = document.getElementById("historyList");
  listEl.replaceChildren();

  if (history.length === 0) {
    const emptyLi = document.createElement("li");
    emptyLi.className = "empty";
    emptyLi.textContent = "No scheduled messages yet.";
    listEl.appendChild(emptyLi);
    return;
  }

  history.forEach((item) => {
    const li = document.createElement("li");
    li.className = "history-item";

    const metaDiv = document.createElement("div");
    metaDiv.className = "history-meta";

    const timeSpan = document.createElement("span");
    timeSpan.textContent = item.timeLabel || "";

    const actionsDiv = document.createElement("div");
    actionsDiv.className = "history-actions";

    const badgeSpan = document.createElement("span");
    if (item.status === "Sent") {
      badgeSpan.className = "badge-sent";
    } else if (item.status === "Cancelled") {
      badgeSpan.className = "badge-cancelled";
    } else {
      badgeSpan.className = "badge-pending";
    }
    badgeSpan.textContent = item.status || "Scheduled";
    actionsDiv.appendChild(badgeSpan);

    if (item.status === "Scheduled" && item.id) {
      const cancelBtn = document.createElement("button");
      cancelBtn.type = "button";
      cancelBtn.className = "cancel-item-btn";
      cancelBtn.textContent = "Cancel";
      cancelBtn.addEventListener("click", () => cancelScheduledTask(item.id));
      actionsDiv.appendChild(cancelBtn);
    }

    metaDiv.append(timeSpan, actionsDiv);

    const tabDiv = document.createElement("div");
    tabDiv.className = "history-tab";
    tabDiv.textContent = `Tab: ${item.tabTitle || "Unknown tab"}`;

    const msgDiv = document.createElement("div");
    msgDiv.className = "history-msg";
    msgDiv.textContent = item.message || "";

    li.append(metaDiv, tabDiv, msgDiv);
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
  await chrome.storage.local.set({
    history: [],
    scheduledTasks: {},
    cancelledTaskIds: []
  });
  await renderHistory();
});

document.getElementById("scheduleBtn").addEventListener("click", async () => {
  const tabSelect = document.getElementById("tabSelect");
  const tabId = Number(tabSelect.value);
  const selectedOption = tabSelect.options[tabSelect.selectedIndex];
  const tabTitle = selectedOption?.textContent || "Selected tab";
  const tabUrl = selectedOption?.dataset.url || "";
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

  const taskId = `${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
  const timeLabel = target.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });

  const data = await chrome.storage.local.get([
    "scheduledTasks",
    "history",
    "cancelledTaskIds"
  ]);

  const scheduledTasks = data.scheduledTasks || {};
  const history = data.history || [];
  const cancelledTaskIds = (data.cancelledTaskIds || []).filter((id) => id !== taskId);

  scheduledTasks[taskId] = {
    id: taskId,
    tabId,
    tabTitle,
    tabUrl,
    mode,
    message,
    pressEnter
  };

  history.unshift({
    id: taskId,
    tabTitle,
    tabUrl,
    message,
    timeLabel,
    status: "Scheduled"
  });

  await chrome.storage.local.set({
    scheduledTasks,
    history: history.slice(0, 20),
    cancelledTaskIds
  });

  await chrome.alarms.create(`typeAlarm_${taskId}`, { when: target.getTime() });

  statusEl.style.color = "#16a34a";
  statusEl.textContent = `Scheduled (${mode === "enter_only" ? "Enter only" : "Type & send"}) for ${timeLabel}.`;
  await renderHistory();
});
