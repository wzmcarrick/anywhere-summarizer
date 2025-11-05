// background.js (MV3 service worker)

const DEFAULT_MODEL = "gpt-4o-mini"; // 可在 options 页面更改
const SYSTEM_PROMPT = `You are Anywhere Summarizer, a concise, structured assistant.
- Keep outputs compact but clear.
- Use Chinese or English to match user target_language.
- For "simplify", rewrite to CEFR B1 level English unless Chinese target.
- For "professional", rewrite to professional, polite tone suitable for email.
- Prefer bullet points and short paragraphs.
`;

const CONTEXT_MENU_ID = {
  summarize: "as_summarize",
  translate: "as_translate",
  simplify: "as_simplify",
  expand: "as_expand",
  professional: "as_professional"
};

// Create context menus on install/activate
chrome.runtime.onInstalled.addListener(() => {
  chrome.contextMenus.create({ id: CONTEXT_MENU_ID.summarize, title: "🔎 Summarize", contexts: ["selection"] });
  chrome.contextMenus.create({ id: CONTEXT_MENU_ID.translate, title: "🌐 Translate ↔ 翻译", contexts: ["selection"] });
  chrome.contextMenus.create({ id: CONTEXT_MENU_ID.simplify, title: "🎯 Simplify", contexts: ["selection"] });
  chrome.contextMenus.create({ id: CONTEXT_MENU_ID.expand, title: "➕ Expand", contexts: ["selection"] });
  chrome.contextMenus.create({ id: CONTEXT_MENU_ID.professional, title: "💼 Professional tone", contexts: ["selection"] });
});

// Keyboard command → summarize selection
chrome.commands.onCommand.addListener(async (command) => {
  if (command !== "summarize_selection") return;
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (!tab?.id) return;
  chrome.tabs.sendMessage(tab.id, { type: "AS_GET_SELECTION" });
});

// Context menu click handler
chrome.contextMenus.onClicked.addListener(async (info, tab) => {
  if (!tab?.id || !info.selectionText) return;
  const mode = Object.keys(CONTEXT_MENU_ID).find(k => CONTEXT_MENU_ID[k] === info.menuItemId) || "summarize";
  handleSelection({ tabId: tab.id, text: info.selectionText, mode });
});

// Receive selection from content script (for keyboard path)
chrome.runtime.onMessage.addListener((msg, sender) => {
  if (msg?.type === "AS_SELECTION_TEXT") {
    handleSelection({ tabId: sender.tab.id, text: msg.text, mode: msg.mode || "summarize" });
  }
});

async function handleSelection({ tabId, text, mode }) {
  const settings = await loadSettings();
  const targetLanguage = settings.target_language || "auto"; // "auto" | "zh" | "en"
  const model = settings.model || DEFAULT_MODEL;

  // Store last request for popup display
  await chrome.storage.local.set({ as_last_request: { text, mode, ts: Date.now() } });

  try {
    const content = buildUserPrompt(text, mode, targetLanguage);
    const result = await callOpenAI({ model, system: SYSTEM_PROMPT, content, apiBase: settings.api_base, apiKey: settings.api_key });

    const payload = { ok: true, mode, input: text, result, targetLanguage };

    // Save last result for popup
    await chrome.storage.local.set({ as_last_result: payload });

    // Send to content script to show panel
    chrome.tabs.sendMessage(tabId, { type: "AS_SHOW_RESULT", payload });
  } catch (err) {
    const errorMsg = (err?.message || String(err));
    const payload = { ok: false, mode, input: text, error: errorMsg };
    await chrome.storage.local.set({ as_last_result: payload });
    chrome.tabs.sendMessage(tabId, { type: "AS_SHOW_RESULT", payload });
  }
}

function buildUserPrompt(text, mode, targetLanguage) {
  const tl = targetLanguage === "auto" ? "match the input language (Chinese/English)" : (targetLanguage === "zh" ? "Chinese" : "English");
  const base = `Target language: ${tl}.`;
  switch (mode) {
    case "translate":
      return `${base}\nTranslate the following text naturally and preserve key terms.\n---\n${text}`;
    case "simplify":
      return `${base}\nSimplify the following text for a general audience (B1 level if English). Keep key facts.\n---\n${text}`;
    case "expand":
      return `${base}\nExpand the following text with helpful details/examples, keeping it concise and structured.\n---\n${text}`;
    case "professional":
      return `${base}\nRewrite the following into a professional, polite tone suitable for email.\n---\n${text}`;
    case "summarize":
    default:
      return `${base}\nSummarize the following into bullet points and a 1-sentence takeaway.\n---\n${text}`;
  }
}

async function loadSettings() {
  const { as_settings = {} } = await chrome.storage.local.get(["as_settings"]);
  return as_settings;
}

async function callOpenAI({ model, system, content, apiBase, apiKey }) {
  if (!apiKey) throw new Error("Missing API Key. Please set it in Options page.");
  const base = apiBase || "https://api.openai.com/v1";
  const url = `${base}/chat/completions`;

  const body = {
    model,
    messages: [
      { role: "system", content: system },
      { role: "user", content }
    ],
    temperature: 0.3
  };

  const res = await fetch(url, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "Authorization": `Bearer ${apiKey}`
    },
    body: JSON.stringify(body)
  });

  if (!res.ok) {
    const text = await res.text();
    throw new Error(`API ${res.status}: ${text}`);
  }

  const data = await res.json();
  return data.choices?.[0]?.message?.content?.trim() || "(No content)";
}
