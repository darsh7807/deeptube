/**
 * DeepTube Groq Service
 * Handles all AI logic, topic extraction, and synthesis using Groq Llama-3 models.
 */

/** @enum {string} */
export const AppStatus = {
  IDLE: 'idle',
  RESEARCHING: 'researching',
  EXTRACTING_TOPICS: 'extracting_topics',
  SYNTHESIZING: 'synthesizing',
  COMPLETED: 'completed',
  ERROR: 'error'
};

/** @enum {string} */
export const ResearchMode = {
  SIMPLE: 'simple',
  DEEP: 'deep'
};

const CONFIG = {
  API_URL: "https://api.groq.com/openai/v1/chat/completions",
  MODEL: "llama-3.3-70b-versatile",
  STORAGE_KEY: 'groq_api_key'
};

/**
 * Cache for API Key to avoid redundant storage hits.
 * @type {string}
 */
let cachedApiKey = '';

/**
 * Saves the Groq API Key to local storage.
 * @param {string} key 
 */
export async function setApiKey(key) {
  // Aggressive sanitization: trim and remove any non-printable/hidden characters
  const sanitizedKey = key.trim().replace(/[^\x20-\x7E]/g, '');
  cachedApiKey = sanitizedKey;
  await chrome.storage.local.set({ [CONFIG.STORAGE_KEY]: sanitizedKey });
}

/**
 * Retrieves the Groq API Key from storage.
 * @returns {Promise<string>}
 */
export async function getApiKey() {
  return new Promise((resolve) => {
    chrome.storage.local.get([CONFIG.STORAGE_KEY], (result) => {
      cachedApiKey = result[CONFIG.STORAGE_KEY] || '';
      resolve(cachedApiKey);
    });
  });
}

/**
 * Internal helper to make calls to the Groq API.
 * @param {Array<Object>} messages - OpenAI style message array.
 * @param {boolean} [jsonMode=false] - Whether to force JSON output.
 * @returns {Promise<string>}
 */
async function performGroqInference(messages, jsonMode = false) {
  const apiKey = await getApiKey();

  if (!apiKey) {
    throw new Error("Missing Groq API Key. Please configure it in the extension settings.");
  }

  const payload = {
    model: CONFIG.MODEL,
    messages: messages,
    temperature: 0.6,
    ...(jsonMode && { response_format: { type: "json_object" } })
  };

  const response = await fetch(CONFIG.API_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "Authorization": `Bearer ${apiKey}`
    },
    body: JSON.stringify(payload)
  });

  if (!response.ok) {
    const errorBody = await response.json().catch(() => ({}));
    const message = errorBody.error?.message || `API error (${response.status})`;
    throw new Error(message);
  }

  const data = await response.json();
  return data.choices[0].message.content;
}

/**
 * Extracts key technical topics from a video's context.
 * @param {string} videoUrl 
 * @param {Object} context - Metadata like title and description.
 */
export async function extractTopics(videoUrl, context) {
  const systemPrompt = `You are an expert technical curator. 
  Extract 3-5 distinct, complex technical topics that this video likely discusses.
  Output JSON format: { "topics": [{"title": "topic name", "description": "concise objective"}] }`;

  const userPrompt = `Video Title: ${context.title}\nDescription: ${context.description}\nURL: ${videoUrl}`;

  try {
    const response = await performGroqInference([
      { role: "system", content: systemPrompt },
      { role: "user", content: userPrompt }
    ], true);

    const parsed = JSON.parse(response);
    return parsed.topics || [];
  } catch (error) {
    console.error('[GroqService] Extraction failed:', error);
    return [{ title: "General Overview", description: "Standard summary of the content." }];
  }
}

/**
 * Synthesizes research into a high-quality technical article.
 * @param {string} title 
 * @param {Array} topics 
 * @param {Array} researchData 
 */
export async function synthesizeBlogPost(title, topics, researchData) {
  const dataString = researchData.map(r => `## ${r.topic}\n${r.content}`).join('\n\n');

  const systemPrompt = `You are a world-class technical journalist. 
  Synthesize the provided research into a polished, engaging blog post in Markdown. 
  Focus on clarity, depth, and actionable takeaways. Use H1 for title, blockquotes for key insights.`;

  const userPrompt = `Main Title: ${title}\n\nResearch Data:\n${dataString}`;

  return performGroqInference([
    { role: "system", content: systemPrompt },
    { role: "user", content: userPrompt }
  ]);
}

/**
 * Generates a high-quality summary (Quick Mode).
 */
export async function generateSimpleBlogPost(videoUrl, context) {
  const systemPrompt = `You are an expert summarizer. 
  Create a detailed, article-style summary of the following video context. 
  Include a "Key Takeaways" section at the end. Use clean Markdown formatting.`;

  const userPrompt = `Title: ${context.title}\nDescription: ${context.description}\nURL: ${videoUrl}`;

  return performGroqInference([
    { role: "system", content: systemPrompt },
    { role: "user", content: userPrompt }
  ]);
}

/**
 * Performs deep research on a specific topic.
 */
export async function performDeepResearch(topic, videoUrl, context) {
  const systemPrompt = `You are a specialist researcher. 
  Provide a rigorous, technical explanation of the provided topic within the context of the video title.
  Use engineering terminology and mention relevant principles.`;

  const userPrompt = `Topic: ${topic}\nVideo Reference: ${context.title}`;

  const content = await performGroqInference([
    { role: "system", content: systemPrompt },
    { role: "user", content: userPrompt }
  ]);

  return { topic, content, source: "Groq (Llama-3)" };
}
