/**
 * DeepTube Background Service Worker
 * Orchestrates messages between content scripts and AI services.
 */

import { generateSimpleBlogPost } from './groqService.js';

console.info('[DeepTube] Background Service Worker Initialized');

chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
    if (request.action === 'generateSummary') {
        handleInPageSummary(request, sendResponse);
        return true; // Keep channel open for async response
    }
});

/**
 * Handles the "Generate Summary" request from the in-YouTube content script.
 * @param {Object} request 
 * @param {Function} sendResponse 
 */
async function handleInPageSummary(request, sendResponse) {
    try {
        const { videoUrl, videoContext } = request;
        console.log(`[DeepTube] Generating in-page summary for: ${videoUrl}`);

        const summary = await generateSimpleBlogPost(videoUrl, videoContext);
        sendResponse({ success: true, summary });
    } catch (error) {
        console.error('[DeepTube] In-page summary error:', error);
        sendResponse({ success: false, error: error.message });
    }
}
