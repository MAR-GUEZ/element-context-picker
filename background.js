const FILE = "content.js";

async function toggle(tab) {
  if (!tab || !tab.id) return;
  try {
    await chrome.tabs.sendMessage(tab.id, { type: "ECP_TOGGLE" });
  } catch {
    try {
      await chrome.scripting.executeScript({ target: { tabId: tab.id }, files: [FILE] });
      await chrome.tabs.sendMessage(tab.id, { type: "ECP_TOGGLE" });
    } catch (e) {
      console.warn("ECP: cannot run on this page", e);
    }
  }
}

chrome.action.onClicked.addListener(toggle);

chrome.commands.onCommand.addListener(async (cmd) => {
  if (cmd !== "toggle-picker") return;
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (tab) toggle(tab);
});
