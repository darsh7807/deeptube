/**
 * DeepTube Popup Controller
 * Manages the main extension UI, API key configuration, and research workflows.
 */

import {
  AppStatus,
  ResearchMode,
  setApiKey,
  getApiKey,
  extractTopics,
  performDeepResearch,
  synthesizeBlogPost,
  generateSimpleBlogPost
} from './groqService.js';

// --- State Management ---
const state = {
  videoUrl: '',
  status: AppStatus.IDLE,
  mode: ResearchMode.DEEP,
  progress: 0,
  markdown: '',
  error: ''
};

// --- DOM References ---
const ui = {
  views: {
    start: document.getElementById('start-view'),
    loading: document.getElementById('loading-view'),
    result: document.getElementById('result-view')
  },
  inputs: {
    apiKey: document.getElementById('api-key-input'),
    saveBtn: document.getElementById('btn-save-key'),
    urlDisplay: document.getElementById('url-container')
  },
  buttons: {
    quick: document.getElementById('btn-mode-simple'),
    deep: document.getElementById('btn-mode-deep'),
    research: document.getElementById('btn-research'),
    reset: document.getElementById('btn-reset')
  },
  feedback: {
    error: document.getElementById('error-message'),
    errorText: document.getElementById('error-text'),
    progress: document.getElementById('progress-bar'),
    statusText: document.getElementById('loading-status')
  },
  output: document.getElementById('markdown-output')
};

// --- Initialization ---
document.addEventListener('DOMContentLoaded', async () => {
  await initializeAppState();
  setupListeners();
  render();
});

async function initializeAppState() {
  // 1. Load API Key
  const key = await getApiKey();
  if (key && ui.inputs.apiKey) {
    ui.inputs.apiKey.value = key;
    ui.inputs.saveBtn.textContent = "Saved";
    ui.inputs.saveBtn.classList.add('active');
  }

  // 2. Detect Video URL
  if (chrome.tabs) {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    if (tab?.url?.includes('youtube.com/watch')) {
      state.videoUrl = tab.url;
    }
  }
}

function setupListeners() {
  // Mode selection
  ui.buttons.quick.onclick = () => updateState({ mode: ResearchMode.SIMPLE });
  ui.buttons.deep.onclick = () => updateState({ mode: ResearchMode.DEEP });

  // Actions
  ui.buttons.research.onclick = handleResearchStart;
  ui.buttons.reset.onclick = () => updateState({ status: AppStatus.IDLE, progress: 0, markdown: '', error: '' });

  // API Key Saving
  ui.inputs.saveBtn.onclick = async () => {
    const key = ui.inputs.apiKey.value.trim();
    if (key) {
      await setApiKey(key);
      ui.inputs.saveBtn.textContent = "Saved";
      ui.inputs.saveBtn.classList.add('active');
    }
  };
}

// --- Logic ---

/**
 * Main researcher orchestration.
 */
async function handleResearchStart() {
  const currentKey = await getApiKey();
  if (!currentKey) {
    return updateState({ status: AppStatus.ERROR, error: "Please enter your Groq API Key first." });
  }

  try {
    const context = await extractVideoMetadata();

    if (state.mode === ResearchMode.SIMPLE) {
      updateState({ status: AppStatus.SYNTHESIZING, progress: 50 });
      const md = await generateSimpleBlogPost(state.videoUrl, context);
      updateState({ status: AppStatus.COMPLETED, markdown: md, progress: 100 });
    } else {
      updateState({ status: AppStatus.EXTRACTING_TOPICS, progress: 10 });
      const topics = await extractTopics(state.videoUrl, context);

      updateState({ status: AppStatus.RESEARCHING, progress: 30 });
      const results = [];
      for (let i = 0; i < topics.length; i++) {
        const res = await performDeepResearch(topics[i].title, state.videoUrl, context);
        results.push(res);
        updateState({ progress: 30 + Math.floor(((i + 1) / topics.length) * 60) });
      }

      updateState({ status: AppStatus.SYNTHESIZING, progress: 95 });
      const md = await synthesizeBlogPost(context.title, topics, results);
      updateState({ status: AppStatus.COMPLETED, markdown: md, progress: 100 });
    }
  } catch (err) {
    updateState({ status: AppStatus.ERROR, error: err.message });
  }
}

/**
 * Attempts to extract title/description from the active YouTube page.
 */
async function extractVideoMetadata() {
  try {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    const [{ result }] = await chrome.scripting.executeScript({
      target: { tabId: tab.id },
      func: () => ({
        title: document.title.replace(' - YouTube', ''),
        description: document.querySelector('meta[name="description"]')?.content || ""
      })
    });
    return result;
  } catch (e) {
    return { title: "YouTube Video", description: "" };
  }
}

// --- Render Engine ---

function updateState(newState) {
  Object.assign(state, newState);
  render();
}

function render() {
  // 1. View Toggling
  ui.views.start.classList.toggle('hidden', state.status !== AppStatus.IDLE && state.status !== AppStatus.ERROR);
  ui.views.loading.classList.toggle('hidden', ![AppStatus.EXTRACTING_TOPICS, AppStatus.RESEARCHING, AppStatus.SYNTHESIZING].includes(state.status));
  ui.views.result.classList.toggle('hidden', state.status !== AppStatus.COMPLETED);

  // 2. Start View Details
  ui.inputs.urlDisplay.textContent = state.videoUrl || "Open a YouTube video to start";
  ui.buttons.research.disabled = !state.videoUrl;

  ui.buttons.quick.classList.toggle('active', state.mode === ResearchMode.SIMPLE);
  ui.buttons.deep.classList.toggle('active', state.mode === ResearchMode.DEEP);

  // 3. Error State
  const hasError = state.status === AppStatus.ERROR;
  ui.feedback.error.classList.toggle('hidden', !hasError);
  if (hasError) ui.feedback.errorText.textContent = state.error;

  // 4. Loading Updates
  ui.feedback.progress.style.width = `${state.progress}%`;
  ui.feedback.statusText.textContent = getStatusMessage(state.status);

  // 5. Results
  if (state.markdown && typeof marked !== 'undefined') {
    ui.output.innerHTML = marked.parse(state.markdown);
  }
}

function getStatusMessage(status) {
  switch (status) {
    case AppStatus.EXTRACTING_TOPICS: return "Identifying key concepts...";
    case AppStatus.RESEARCHING: return "Researching deep details...";
    case AppStatus.SYNTHESIZING: return "Formatting final article...";
    default: return "Processing...";
  }
}
