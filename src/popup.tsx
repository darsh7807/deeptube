import React, { useState, useEffect } from 'react';
import {
  AppStatus,
  ResearchMode,
  setApiKey,
  getApiKey,
  extractTopics,
  performDeepResearch,
  synthesizeBlogPost,
  generateSimpleBlogPost
} from './groqService';

/**
 * Note: For the published extension, we use the vanilla popup.js version.
 * This React version is kept as a source reference for future build-step integration.
 */

const Popup: React.FC = () => {
  const [videoUrl, setVideoUrl] = useState('');
  const [apiKeyInput, setApiKeyInput] = useState('');
  const [status, setStatus] = useState<string>(AppStatus.IDLE);
  const [mode, setMode] = useState<string>(ResearchMode.DEEP);
  const [progress, setProgress] = useState(0);
  const [markdown, setMarkdown] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    const init = async () => {
      const key = await getApiKey();
      if (key) setApiKeyInput(key);

      if (typeof chrome !== 'undefined' && chrome.tabs) {
        const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
        if (tab?.url?.includes('youtube.com/watch')) {
          setVideoUrl(tab.url);
        }
      }
    };
    init();
  }, []);

  const handleResearch = async () => {
    if (!apiKeyInput) return setError("API Key required.");

    try {
      setStatus(AppStatus.EXTRACTING_TOPICS);
      // Logic mirrors popup.js ...
    } catch (e: any) {
      setError(e.message);
      setStatus(AppStatus.ERROR);
    }
  };

  return (
    <div className="view-container">
      <h1>DeepTube Researcher</h1>
      {/* React matching UI ... */}
    </div>
  );
};

export default Popup;
