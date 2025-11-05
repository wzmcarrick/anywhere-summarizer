const modeEl = document.getElementById('mode');
const langEl = document.getElementById('lang');
const modelEl = document.getElementById('model');
const lastEl = document.getElementById('last');

(async function init() {
  const { as_settings = {}, as_last_result } = await chrome.storage.local.get(["as_settings", "as_last_result"]);
  modeEl.value = as_settings.default_mode || 'summarize';
  langEl.value = as_settings.target_language || 'auto';
  modelEl.value = as_settings.model || 'gpt-4o-mini';
  if (as_last_result?.ok) {
    lastEl.textContent = as_last_result.result;
  } else if (as_last_result?.error) {
    lastEl.textContent = `[Error] ${as_last_result.error}`;
  } else {
    lastEl.textContent = '(No result yet)';
  }
})();

document.getElementById('apply').onclick = async () => {
  const { as_settings = {} } = await chrome.storage.local.get(["as_settings"]);
  const updated = { ...as_settings, default_mode: modeEl.value, target_language: langEl.value, model: modelEl.value };
  await chrome.storage.local.set({ as_settings: updated });
  alert('Saved.');
};

document.getElementById('openOptions').onclick = () => chrome.runtime.openOptionsPage();
