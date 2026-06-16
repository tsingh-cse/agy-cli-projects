document.addEventListener('DOMContentLoaded', () => {
    // DOM Elements
    const refreshBtn = document.getElementById('refresh-btn');
    const refreshIcon = document.getElementById('refresh-icon');
    const statusBadge = document.getElementById('status-badge');
    const lastUpdatedTime = document.getElementById('last-updated-time');
    const totalNotesCount = document.getElementById('total-notes-count');
    const feedSourceType = document.getElementById('feed-source-type');
    const searchInput = document.getElementById('search-input');
    const clearSearchBtn = document.getElementById('clear-search-btn');
    
    // Category filter pills
    const filterPills = document.querySelectorAll('.filter-pill');
    
    const loadingState = document.getElementById('loading-state');
    const errorState = document.getElementById('error-state');
    const errorMessage = document.getElementById('error-message');
    const emptyState = document.getElementById('empty-state');
    const notesFeed = document.getElementById('notes-feed');
    const retryBtn = document.getElementById('retry-btn');
    
    // Modal Elements
    const tweetModal = document.getElementById('tweet-modal');
    const closeModalBtn = document.getElementById('close-modal-btn');
    const tweetTextarea = document.getElementById('tweet-textarea');
    const charCounter = document.getElementById('char-counter');
    const sendTweetBtn = document.getElementById('send-tweet-btn');
    
    // Live Preview elements
    const xPreviewText = document.getElementById('x-preview-text');
    const xLinkTitleVal = document.getElementById('x-link-title-val');
    
    // Local State
    let releaseNotes = [];
    let currentFilterText = '';
    let currentCategory = 'All';

    // Fetch Release Notes
    async function fetchReleaseNotes(forceRefresh = false) {
        setLoading(true);
        try {
            const url = `/api/release-notes${forceRefresh ? '?refresh=true' : ''}`;
            const response = await fetch(url);
            if (!response.ok) {
                throw new Error(`Server returned status ${response.status}`);
            }
            const result = await response.json();
            
            if (result.status === 'success') {
                releaseNotes = result.data;
                updateStats(result);
                renderNotes();
            } else {
                throw new Error(result.message || 'Unknown error');
            }
        } catch (error) {
            console.error('Error fetching release notes:', error);
            showError(error.message);
        } finally {
            setLoading(false);
        }
    }

    // Set UI Loading State
    function setLoading(isLoading) {
        if (isLoading) {
            refreshIcon.classList.add('spinning');
            refreshBtn.disabled = true;
            statusBadge.textContent = 'Updating...';
            statusBadge.className = 'badge loading';
            
            if (releaseNotes.length === 0) {
                loadingState.classList.remove('hidden');
                notesFeed.classList.add('hidden');
                errorState.classList.add('hidden');
                emptyState.classList.add('hidden');
            }
        } else {
            refreshIcon.classList.remove('spinning');
            refreshBtn.disabled = false;
        }
    }

    // Show Error State
    function showError(msg) {
        errorMessage.textContent = msg;
        statusBadge.textContent = 'Error';
        statusBadge.className = 'badge error';
        
        if (releaseNotes.length === 0) {
            loadingState.classList.add('hidden');
            notesFeed.classList.add('hidden');
            emptyState.classList.add('hidden');
            errorState.classList.remove('hidden');
        } else {
            alert(`Failed to refresh feed: ${msg}`);
        }
    }

    // Update Stats Card Bar
    function updateStats(result) {
        statusBadge.textContent = 'Active';
        statusBadge.className = 'badge';
        
        if (result.last_fetched) {
            const date = new Date(result.last_fetched * 1000);
            lastUpdatedTime.textContent = date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
        } else {
            lastUpdatedTime.textContent = 'N/A';
        }
        
        totalNotesCount.textContent = releaseNotes.length;
        
        let sourceText = 'GCP Feed';
        if (result.source === 'cached') sourceText = 'Cached (5m)';
        if (result.source === 'stale_fallback') sourceText = 'Stale (offline)';
        feedSourceType.textContent = sourceText;
    }

    // Format Date (e.g. "June 15, 2026")
    function formatDate(dateStr) {
        return dateStr; // The backend now provides preformatted date string like "June 15, 2026"
    }

    // Render Notes Feed Card List
    function renderNotes() {
        // Filter based on search query and selected category pill
        const filtered = releaseNotes.filter(note => {
            const q = currentFilterText.toLowerCase();
            const matchesSearch = (
                note.title.toLowerCase().includes(q) ||
                note.content.toLowerCase().includes(q)
            );
            const matchesCategory = (
                currentCategory === 'All' || 
                note.category.toLowerCase() === currentCategory.toLowerCase()
            );
            return matchesSearch && matchesCategory;
        });

        loadingState.classList.add('hidden');
        errorState.classList.add('hidden');

        if (filtered.length === 0) {
            notesFeed.classList.add('hidden');
            emptyState.classList.remove('hidden');
            return;
        }

        emptyState.classList.add('hidden');
        notesFeed.classList.remove('hidden');
        notesFeed.innerHTML = '';

        filtered.forEach((note, index) => {
            const card = document.createElement('article');
            const catClean = (note.category || 'general').toLowerCase();
            card.className = `note-card card-${catClean}`;
            card.style.animationDelay = `${Math.min(index * 0.03, 0.4)}s`;

            const cleanContent = sanitizeHTML(note.content);

            card.innerHTML = `
                <div class="card-top">
                    <span class="cat-badge badge-${catClean}">${escapeHTML(note.category)}</span>
                    <span class="date-badge">${formatDate(note.date)}</span>
                </div>
                <h2 class="card-title">${escapeHTML(note.title)}</h2>
                <div class="card-content">${cleanContent}</div>
                <div class="card-actions">
                    <a href="${escapeHTML(note.link)}" target="_blank" rel="noopener noreferrer" class="link-original">
                        <span>Original Feed Link</span>
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                            <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6M15 3h6v6M10 14L21 3" />
                        </svg>
                    </a>
                    <button class="btn btn-share" data-id="${escapeHTML(note.id || index)}">
                        <svg viewBox="0 0 24 24" fill="currentColor">
                            <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
                        </svg>
                        <span>Tweet</span>
                    </button>
                </div>
            `;

            const shareBtn = card.querySelector('.btn-share');
            shareBtn.addEventListener('click', () => {
                openTweetModal(note);
            });

            notesFeed.appendChild(card);
        });
    }

    // HTML Sanitizer to prevent XSS
    function sanitizeHTML(html) {
        if (!html) return '';
        const tempDiv = document.createElement('div');
        tempDiv.innerHTML = html;
        
        const dangerousElements = tempDiv.querySelectorAll('script, iframe, object, embed, style, link');
        dangerousElements.forEach(el => el.remove());
        
        const allElements = tempDiv.getElementsByTagName('*');
        for (let i = 0; i < allElements.length; i++) {
            const el = allElements[i];
            const attribs = Array.from(el.attributes);
            attribs.forEach(attr => {
                if (attr.name.startsWith('on')) {
                    el.removeAttribute(attr.name);
                }
            });
            if (el.tagName === 'A') {
                el.setAttribute('target', '_blank');
                el.setAttribute('rel', 'noopener noreferrer');
            }
        }
        
        return tempDiv.innerHTML;
    }

    // Escape raw HTML characters
    function escapeHTML(str) {
        if (!str) return '';
        return str
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#039;');
    }

    // Category Pill Filtering Event Listeners
    filterPills.forEach(pill => {
        pill.addEventListener('click', () => {
            filterPills.forEach(p => p.classList.remove('active'));
            pill.classList.add('active');
            currentCategory = pill.getAttribute('data-category');
            renderNotes();
        });
    });

    // Search and Filter Handling
    searchInput.addEventListener('input', (e) => {
        currentFilterText = e.target.value;
        if (currentFilterText.trim().length > 0) {
            clearSearchBtn.style.display = 'block';
        } else {
            clearSearchBtn.style.display = 'none';
        }
        renderNotes();
    });

    clearSearchBtn.addEventListener('click', () => {
        searchInput.value = '';
        currentFilterText = '';
        clearSearchBtn.style.display = 'none';
        renderNotes();
    });

    // Refresh Button Handling
    refreshBtn.addEventListener('click', () => {
        fetchReleaseNotes(true);
    });

    retryBtn.addEventListener('click', () => {
        fetchReleaseNotes(true);
    });

    // --- Tweet Modal & Simulator Logic ---
    
    // Formatter to colorize hashtags and links inside X simulation box
    function formatXPreview(text) {
        let formatted = escapeHTML(text);
        
        // Match hashtags (#hashtag) and wrap them
        formatted = formatted.replace(/(#[a-zA-Z0-9_]+)/g, '<span class="x-hashtag">$1</span>');
        
        // Match links and wrap them
        formatted = formatted.replace(/(https?:\/\/[^\s]+)/g, '<span class="x-link">$1</span>');
        
        return formatted;
    }

    function openTweetModal(note) {
        const titleText = note.title.trim();
        const dateStr = note.date;
        const link = note.link;

        // Strip HTML tags for clean text share
        const temp = document.createElement('div');
        temp.innerHTML = note.content;
        const textSummary = temp.innerText.trim();

        // Prepare Tweet Template
        const label = note.category ? `[${note.category}] ` : '';
        let tweetTemplate = `📢 BigQuery Update (${dateStr}): ${label}${titleText}\n\n`;
        
        // Allocate space for summary, tags, and link
        const baseLength = tweetTemplate.length + link.length + 30; // Spacing/Hashtag overhead
        const charsRemaining = 280 - baseLength;
        
        if (charsRemaining > 40) {
            let summaryText = textSummary.substring(0, charsRemaining - 5);
            if (textSummary.length > charsRemaining - 5) {
                summaryText += '...';
            }
            tweetTemplate += `${summaryText}\n\n`;
        }
        
        tweetTemplate += `${link}\n#BigQuery #GoogleCloud`;

        tweetTextarea.value = tweetTemplate;
        
        // Set dynamic Link Card Title preview
        xLinkTitleVal.textContent = titleText;
        
        updateCharCounterAndPreview();
        
        // Show modal
        tweetModal.classList.remove('hidden');
        document.body.style.overflow = 'hidden'; // Stop main scroll
    }

    function closeTweetModal() {
        tweetModal.classList.add('hidden');
        document.body.style.overflow = ''; // Resume scroll
    }

    function updateCharCounterAndPreview() {
        const textValue = tweetTextarea.value;
        const remaining = 280 - textValue.length;
        
        // Update Counter
        charCounter.textContent = remaining;
        charCounter.className = 'char-counter';
        
        if (remaining < 30) {
            charCounter.classList.add('warning');
        }
        if (remaining < 0) {
            charCounter.classList.add('danger');
            sendTweetBtn.disabled = true;
        } else {
            sendTweetBtn.disabled = false;
        }
        
        // Update Live Simulation text
        xPreviewText.innerHTML = formatXPreview(textValue);
    }

    // Modal Events
    closeModalBtn.addEventListener('click', closeTweetModal);
    
    tweetModal.addEventListener('click', (e) => {
        if (e.target === tweetModal) {
            closeTweetModal();
        }
    });

    tweetTextarea.addEventListener('input', updateCharCounterAndPreview);

    sendTweetBtn.addEventListener('click', () => {
        const tweetText = tweetTextarea.value;
        const twitterIntentUrl = `https://twitter.com/intent/tweet?text=${encodeURIComponent(tweetText)}`;
        
        window.open(
            twitterIntentUrl,
            'share-twitter',
            'width=550,height=420,personalbar=0,toolbar=0,scrollbars=yes,resizable=yes'
        );
        closeTweetModal();
    });

    // Start App
    fetchReleaseNotes(false);
});
