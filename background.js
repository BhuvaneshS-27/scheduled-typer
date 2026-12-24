chrome.alarms.onAlarm.addListener(async (alarm) => {
  if (!alarm.name.startsWith("typeAlarm_")) return;

  const taskId = alarm.name.replace("typeAlarm_", "");
  const initialData = await chrome.storage.local.get([
    "scheduledTasks",
    "history",
    "cancelledTaskIds"
  ]);

  const scheduledTasks = initialData.scheduledTasks || {};
  const history = initialData.history || [];
  const cancelledSet = new Set(initialData.cancelledTaskIds || []);

  if (cancelledSet.has(taskId)) {
    await chrome.alarms.clear(alarm.name);
    return;
  }

  const task = scheduledTasks[taskId];
  if (!task) return;

  const { tabId, mode = "type_and_send", message, pressEnter } = task;

  try {
    await chrome.tabs.get(tabId);

    await chrome.scripting.executeScript({
      target: { tabId },
      func: async (actionMode, text, send) => {
        const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

        const input =
          document.querySelector('[contenteditable="true"]') ||
          document.querySelector("textarea") ||
          document.activeElement;

        if (!input) {
          throw new Error("No editable input found on target tab.");
        }

        input.focus();

        if (actionMode !== "enter_only") {
          if (input.isContentEditable) {
            const inserted = document.execCommand("insertText", false, text);
            if (!inserted) {
              input.textContent = text;
            }
          } else {
            const proto =
              input.tagName === "TEXTAREA"
                ? window.HTMLTextAreaElement.prototype
                : window.HTMLInputElement.prototype;
            const setter = Object.getOwnPropertyDescriptor(proto, "value")?.set;
            if (setter) {
              setter.call(input, text);
            } else {
              input.value = text;
            }
          }
          input.dispatchEvent(new Event("input", { bubbles: true }));
          input.dispatchEvent(new Event("change", { bubbles: true }));
        }

        const shouldSend = actionMode === "enter_only" || send;
        if (!shouldSend) return;

        await sleep(200);

        const keyOpts = {
          key: "Enter",
          code: "Enter",
          keyCode: 13,
          which: 13,
          bubbles: true,
          cancelable: true
        };
        input.dispatchEvent(new KeyboardEvent("keydown", keyOpts));
        input.dispatchEvent(new KeyboardEvent("keypress", keyOpts));
        input.dispatchEvent(new KeyboardEvent("keyup", keyOpts));

        await sleep(120);

        const composer =
          input.closest("form") ||
          input.closest('[data-testid*="composer" i]') ||
          document;

        const sendBtn =
          composer.querySelector('button[aria-label*="Send" i]:not([disabled])') ||
          composer.querySelector('button[data-testid*="send" i]:not([disabled])') ||
          composer.querySelector('button[type="submit"]:not([disabled])') ||
          document.querySelector('button[aria-label*="Send" i]:not([disabled])') ||
          document.querySelector('button[data-testid*="send" i]:not([disabled])');

        if (sendBtn) {
          sendBtn.click();
        }
      },
      args: [mode, message, pressEnter]
    });

    const latest = await chrome.storage.local.get([
      "scheduledTasks",
      "history",
      "cancelledTaskIds"
    ]);
    if (new Set(latest.cancelledTaskIds || []).has(taskId)) {
      return;
    }

    const nextTasks = latest.scheduledTasks || {};
    delete nextTasks[taskId];

    const nextHistory = (latest.history || []).map((item) =>
      item.id === taskId ? { ...item, status: "Sent" } : item
    );

    await chrome.storage.local.set({
      scheduledTasks: nextTasks,
      history: nextHistory
    });
  } catch (err) {
    console.error("Scheduled Typer execution failed:", err);
    const latest = await chrome.storage.local.get(["scheduledTasks", "history"]);
    const nextTasks = latest.scheduledTasks || {};
    delete nextTasks[taskId];

    const nextHistory = (latest.history || []).map((item) =>
      item.id === taskId && item.status === "Scheduled"
        ? { ...item, status: "Failed" }
        : item
    );

    await chrome.storage.local.set({
      scheduledTasks: nextTasks,
      history: nextHistory
    });
  }
});
