chrome.alarms.onAlarm.addListener(async (alarm) => {
  if (!alarm.name.startsWith("typeAlarm_")) return;

  const taskId = alarm.name.replace("typeAlarm_", "");
  const { scheduledTasks = {}, history = [] } = await chrome.storage.local.get([
    "scheduledTasks",
    "history"
  ]);

  const task = scheduledTasks[taskId];
  if (!task) return;

  const { tabId, mode = "type_and_send", message, pressEnter } = task;

  try {
    await chrome.tabs.get(tabId);
    await chrome.scripting.executeScript({
      target: { tabId },
      func: (actionMode, text, send) => {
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
              input.dispatchEvent(new Event("input", { bubbles: true }));
            }
          } else {
            input.value = text;
            input.dispatchEvent(new Event("input", { bubbles: true }));
          }
        }

        const shouldSend = actionMode === "enter_only" || send;
        if (shouldSend) {
          setTimeout(() => {
            const enterEvent = new KeyboardEvent("keydown", {
              key: "Enter",
              code: "Enter",
              keyCode: 13,
              which: 13,
              bubbles: true,
              cancelable: true
            });
            input.dispatchEvent(enterEvent);

            if (actionMode === "enter_only") {
              const sendBtn =
                document.querySelector('button[aria-label*="Send" i]') ||
                document.querySelector('button[data-testid*="send" i]') ||
                document.querySelector('button[type="submit"]');
              if (sendBtn && !sendBtn.disabled) {
                sendBtn.click();
              }
            }
          }, 150);
        }
      },
      args: [mode, message, pressEnter]
    });

    delete scheduledTasks[taskId];
    const updatedHistory = history.map((item) =>
      item.id === taskId ? { ...item, status: "Sent" } : item
    );
    await chrome.storage.local.set({ scheduledTasks, history: updatedHistory });
  } catch (err) {
    console.error("Scheduled Typer execution failed:", err);
  }
});
