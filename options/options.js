const els = {
  api_base: document.getElementById('api_base'),
  api_key: document.getElementById('api_key'),
  model: document.getElementById('model'),
  lang: document.getElementById('lang'),
  mode: document.getElementById('mode')
};

(async function init() {
  const { as_settings = {} } = await chrome.storage.local.get(["as_settings"]);
  els.api_base.value = as_settings.api_base || 'https://api.groq.com/openai/v1';
  els.api_key.value = as_settings.api_key || '';
  els.model.value = as_settings.model || 'llama-3.1-8b-instant';
  els.lang.value = as_settings.target_language || 'auto';
  els.mode.value = as_settings.default_mode || 'summarize';
})();

document.getElementById('save').onclick = async () => {
  const as_settings = {
    api_base: els.api_base.value.trim() || 'https://api.openai.com/v1',
    api_key: els.api_key.value.trim(),
    model: els.model.value.trim() || 'gpt-4o-mini',
    target_language: els.lang.value,
    default_mode: els.mode.value
  };
  await chrome.storage.local.set({ as_settings });
  alert('Saved.');
};
