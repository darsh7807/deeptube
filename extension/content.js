/**
 * DeepTube Content Script
 * Injects "Summary" buttons into the YouTube UI and handles modal interactions.
 */

class DeepTubeManager {
    constructor() {
        this.injectedElements = new WeakMap();
        this.selectors = {
            videoContainers: [
                'ytd-rich-item-renderer',
                'ytd-video-renderer',
                'ytd-grid-video-renderer',
                'ytd-compact-video-renderer',
                'ytd-rich-grid-media'
            ],
            titleLink: '#video-title-link, #video-title, .yt-lockup-metadata-view-model__heading-reset a'
        };
    }

    /**
     * Initializes the observer and injection loop.
     */
    init() {
        console.info('[DeepTube] Content Script Mounted');

        // Initial injection
        this.scanAndInject();

        // Observe dynamic changes (lazy loading, SPA navigation)
        const observer = new MutationObserver(() => this.scanAndInject());
        observer.observe(document.body, { childList: true, subtree: true });

        // Fallback polling for stubborn SPA state changes
        setInterval(() => this.scanAndInject(), 2500);
    }

    /**
     * Scans the DOM for video elements and attaches the summary button.
     */
    scanAndInject() {
        const containerSelector = this.selectors.videoContainers.join(', ');
        const videoElements = document.querySelectorAll(containerSelector);

        videoElements.forEach(video => {
            if (this.injectedElements.has(video) || video.querySelector('.deeptube-summary-btn')) return;

            const titleLink = video.querySelector(this.selectors.titleLink);
            if (!titleLink) return;

            const anchorPoint = titleLink.closest('h3') || titleLink.parentElement;
            if (!anchorPoint) return;

            this.createButton(video, titleLink, anchorPoint);
        });
    }

    /**
     * Creates and attaches the ✨ Summary button.
     */
    createButton(video, titleLink, anchorPoint) {
        const btn = document.createElement('button');
        btn.className = 'deeptube-summary-btn';
        btn.innerHTML = '✨ Summary';
        btn.title = 'Create DeepTube Summary';

        btn.onclick = (e) => {
            e.preventDefault();
            e.stopPropagation();
            this.handleSummaryRequest(video, titleLink);
        };

        anchorPoint.prepend(btn);
        this.injectedElements.set(video, true);
    }

    /**
     * Handles the summary request, showing the modal and communicating with background.
     */
    async handleSummaryRequest(videoEl, titleEl) {
        const videoTitle = (titleEl.innerText || titleEl.textContent).trim();
        const linkEl = videoEl.querySelector('a#thumbnail, a#video-title-link, a[href*="watch?v="]');
        const videoUrl = linkEl?.href;

        if (!videoUrl) {
            console.warn('[DeepTube] Could not resolve video URL');
            return;
        }

        const modal = this.showModal(videoTitle);

        try {
            const response = await chrome.runtime.sendMessage({
                action: 'generateSummary',
                videoUrl,
                videoContext: { title: videoTitle, description: "" }
            });

            if (response.success) {
                this.updateModal(modal, response.summary);
            } else {
                this.handleError(modal, response.error);
            }
        } catch (err) {
            this.handleError(modal, `Extension Error: ${err.message}`);
        }
    }

    /**
     * Generates and shows the reader modal.
     * @returns {HTMLElement} The modal body.
     */
    showModal(title) {
        // Remove existing if any
        document.querySelector('.deeptube-modal-overlay')?.remove();

        const overlay = document.createElement('div');
        overlay.className = 'deeptube-modal-overlay';
        overlay.innerHTML = `
      <div class="deeptube-modal">
        <div class="deeptube-modal-header">
          <h2 class="deeptube-modal-title">${title}</h2>
          <button class="deeptube-close-btn" aria-label="Close">&times;</button>
        </div>
        <div class="deeptube-modal-content deeptube-markdown-body">
          <div class="deeptube-loading-spinner">
            <div class="deeptube-spinner"></div>
            <p>Distilling video insights...</p>
          </div>
        </div>
      </div>
    `;

        document.body.appendChild(overlay);

        overlay.querySelector('.deeptube-close-btn').onclick = () => overlay.remove();
        overlay.onclick = (e) => { if (e.target === overlay) overlay.remove(); };

        return overlay.querySelector('.deeptube-modal-content');
    }

    /**
     * Updates modal content with rendered markdown.
     */
    updateModal(contentEl, markdown) {
        if (typeof marked !== 'undefined') {
            contentEl.innerHTML = marked.parse(markdown);
        } else {
            contentEl.innerText = markdown;
        }
    }

    /**
     * Handles error display inside the modal.
     */
    handleError(contentEl, message) {
        const isSetupError = message.toLowerCase().includes('api key') || message.toLowerCase().includes('missing');

        if (isSetupError) {
            contentEl.innerHTML = `
        <div class="deeptube-setup-guide">
          <h3>🛠️ Setup Required</h3>
          <p>Please click the <strong>DeepTube extension icon</strong> in your browser toolbar to save your <strong>Groq API Key</strong> first.</p>
          <p><a href="https://console.groq.com/" target="_blank">Get a free key here →</a></p>
          <button class="deeptube-retry-btn" onclick="location.reload()">Refresh Page</button>
        </div>
      `;
        } else {
            contentEl.innerHTML = `<div class="deeptube-error"><strong>Error:</strong> ${message}</div>`;
        }
    }
}

// Instantiate and launch
const deepTube = new DeepTubeManager();
deepTube.init();
