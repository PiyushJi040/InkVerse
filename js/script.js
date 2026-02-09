// API Configuration - Using Jikan API for manga/anime data
const API_BASE = 'https://api.jikan.moe/v4';

// Excluded titles from home page (case-insensitive partial match)
const EXCLUDED_TITLES = [
    'walkure romanze',
    'pink porno',
    'mikami-kun',
    'mikami kun'
];

// Sample data structure for comics, manga, and manhwa
const contentData = {
    manga: [],
    manhwa: [],
    comics: []
};

const filteredData = {
    manga: [],
    manhwa: [],
    comics: []
};

// Initialize the app
document.addEventListener('DOMContentLoaded', () => {
    initScrollToTop();
    initNavbar();
    
    if (document.getElementById('manga-grid')) {
        loadContent();
        setupHomeFilters();
    } else if (document.getElementById('detail-container')) {
        loadDetailPage();
    } else if (document.getElementById('reader-container')) {
        loadReaderPage();
    }
});

// Initialize navbar functionality
function initNavbar() {
    const logoContainer = document.querySelector('.logo-container');
    if (logoContainer) {
        logoContainer.style.cursor = 'pointer';
        logoContainer.addEventListener('click', () => {
            window.location.href = 'home.html';
        });
    }
    
    const searchBtn = document.querySelector('.search-btn');
    if (searchBtn) {
        searchBtn.addEventListener('click', () => {
            openSearchModal();
        });
    }
    
    const menuBtn = document.querySelector('.menu-btn');
    if (menuBtn) {
        menuBtn.addEventListener('click', () => {
            openSidebar();
        });
    }
    
    updateAuthSection();
}

function openSidebar() {
    document.getElementById('sidebar').classList.add('active');
    document.getElementById('sidebarOverlay').classList.add('active');
    document.body.style.overflow = 'hidden';
}

function closeSidebar() {
    document.getElementById('sidebar').classList.remove('active');
    document.getElementById('sidebarOverlay').classList.remove('active');
    document.body.style.overflow = 'auto';
}

function updateAuthSection() {
    const authSection = document.getElementById('authSection');
    if (!authSection) return;
    
    const isLoggedIn = localStorage.getItem('isLoggedIn') === 'true';
    const username = localStorage.getItem('username') || 'User';
    
    if (isLoggedIn) {
        authSection.innerHTML = `
            <div class="user-info">
                <div class="user-avatar">👤</div>
                <div class="user-name">${username}</div>
            </div>
            <button class="sidebar-link logout-btn" onclick="handleLogout()">🚪 Logout</button>
        `;
    } else {
        authSection.innerHTML = `<a href="register.html" class="sidebar-link">🔑 Login / Register</a>`;
    }
}

function handleLogout() {
    if (confirm('Are you sure you want to logout?')) {
        localStorage.removeItem('isLoggedIn');
        localStorage.removeItem('username');
        alert('Logged out successfully!');
        updateAuthSection();
        closeSidebar();
    }
}

function openSearchModal() {
    let modal = document.getElementById('searchModal');
    if (!modal) {
        modal = document.createElement('div');
        modal.id = 'searchModal';
        modal.className = 'search-modal';
        modal.innerHTML = `
            <div class="search-content">
                <button class="close-search" onclick="closeSearchModal()">×</button>
                <h2>🔍 Search InkVerse</h2>
                <input type="text" class="search-input" placeholder="Search for manga, manhwa, or comics..." id="searchInput" autofocus>
                <div id="searchResults" class="search-results"></div>
            </div>
        `;
        document.body.appendChild(modal);
        
        const searchInput = modal.querySelector('#searchInput');
        let searchTimeout;
        searchInput.addEventListener('input', (e) => {
            clearTimeout(searchTimeout);
            searchTimeout = setTimeout(() => {
                if (e.target.value.trim().length > 2) {
                    performSearch(e.target.value.trim());
                }
            }, 500);
        });
        
        modal.addEventListener('click', (e) => {
            if (e.target === modal) closeSearchModal();
        });
        
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape') closeSearchModal();
        });
    }
    
    modal.classList.add('active');
    setTimeout(() => document.getElementById('searchInput')?.focus(), 100);
}

function closeSearchModal() {
    const modal = document.getElementById('searchModal');
    if (modal) modal.classList.remove('active');
}

async function performSearch(query) {
    const resultsDiv = document.getElementById('searchResults');
    resultsDiv.innerHTML = '<div class="search-loading">Searching...</div>';
    
    try {
        const response = await fetch(`${API_BASE}/manga?q=${encodeURIComponent(query)}&limit=10`);
        const data = await response.json();
        
        if (data.data && data.data.length > 0) {
            resultsDiv.innerHTML = data.data.map(item => `
                <div class="search-result-item" onclick="goToDetailFromSearch('${item.mal_id}')">
                    <img src="${item.images.jpg.small_image_url}" alt="${item.title}">
                    <div class="search-result-info">
                        <div class="search-result-title">${item.title}</div>
                        <div class="search-result-meta">${item.type || 'Manga'} • ${item.score || 'N/A'} ⭐</div>
                    </div>
                </div>
            `).join('');
        } else {
            resultsDiv.innerHTML = '<div class="search-no-results">No results found</div>';
        }
    } catch (error) {
        resultsDiv.innerHTML = '<div class="search-error">Search failed. Please try again.</div>';
    }
}

function goToDetailFromSearch(id) {
    localStorage.setItem('selectedContent', JSON.stringify({ id, category: 'manga' }));
    window.location.href = 'detail.html';
}

// Setup home page filters
function setupHomeFilters() {
    document.querySelectorAll('.filter-btn-home').forEach(btn => {
        btn.addEventListener('click', (e) => {
            const category = e.target.dataset.category;
            const filter = e.target.dataset.filter;
            
            // Update active state for this category
            document.querySelectorAll(`.filter-btn-home[data-category="${category}"]`).forEach(b => {
                b.classList.remove('active');
            });
            e.target.classList.add('active');
            
            // Apply filter
            applyHomeFilter(category, filter);
        });
    });
}

// Apply filter on home page
function applyHomeFilter(category, filter) {
    let items = contentData[category];
    
    if (filter !== 'all') {
        items = items.filter(item => {
            const genres = item.genres?.map(g => g.name.toLowerCase()) || [];
            return genres.some(g => g.includes(filter));
        });
    }
    
    filteredData[category] = items;
    renderContent(`${category}-grid`, items, category);
}

// Scroll to top functionality
function initScrollToTop() {
    const scrollBtn = document.getElementById('scrollToTop');
    if (!scrollBtn) return;

    window.addEventListener('scroll', () => {
        if (window.pageYOffset > 300) {
            scrollBtn.classList.add('show');
        } else {
            scrollBtn.classList.remove('show');
        }
    });

    scrollBtn.addEventListener('click', () => {
        window.scrollTo({ top: 0, behavior: 'smooth' });
    });
}

// Load content for home page
async function loadContent() {
    showLoading(true);
    
    try {
        // Fetch manga
        const mangaResponse = await fetch(`${API_BASE}/manga?order_by=popularity&limit=12`);
        const mangaData = await mangaResponse.json();
        contentData.manga = mangaData.data;
        filteredData.manga = mangaData.data;
        renderContent('manga-grid', contentData.manga, 'manga');
        
        await sleep(1000);
        
        // Fetch manhwa
        const manhwaResponse = await fetch(`${API_BASE}/manga?type=manhwa&order_by=popularity&limit=12`);
        const manhwaData = await manhwaResponse.json();
        contentData.manhwa = manhwaData.data;
        filteredData.manhwa = manhwaData.data;
        renderContent('manhwa-grid', contentData.manhwa, 'manhwa');
        
        await sleep(1000);
        
        // Fetch comics and filter out excluded titles
        const comicsResponse = await fetch(`${API_BASE}/manga?order_by=score&limit=25`);
        const comicsData = await comicsResponse.json();
        contentData.comics = comicsData.data.filter(item => {
            const title = item.title.toLowerCase();
            const titleEnglish = (item.title_english || '').toLowerCase();
            return !EXCLUDED_TITLES.some(excluded => 
                title.includes(excluded) || titleEnglish.includes(excluded)
            );
        }).slice(0, 12);
        filteredData.comics = contentData.comics;
        renderContent('comics-grid', contentData.comics, 'comics');
        
    } catch (error) {
        console.error('Error loading content:', error);
        alert('Failed to load content. Please refresh the page.');
    }
    
    showLoading(false);
}

// Render content cards
function renderContent(gridId, items, category) {
    const grid = document.getElementById(gridId);
    if (!grid) return;
    
    grid.innerHTML = items.map(item => `
        <div class="content-card" onclick="goToDetail('${item.mal_id}', '${category}')">
            <img src="${item.images.jpg.large_image_url}" alt="${item.title}" onerror="this.src='https://via.placeholder.com/200x280?text=No+Image'">
            <div class="content-card-info">
                <div class="content-card-title">${item.title}</div>
                <div class="content-card-meta">
                    ${item.chapters ? `${item.chapters} chapters` : 'Ongoing'} • ${item.score || 'N/A'} ⭐
                </div>
            </div>
        </div>
    `).join('');
}

// Navigate to detail page
function goToDetail(id, category) {
    localStorage.setItem('selectedContent', JSON.stringify({ id, category }));
    window.location.href = 'detail.html';
}

// Load detail page
async function loadDetailPage() {
    const selected = JSON.parse(localStorage.getItem('selectedContent'));
    if (!selected) {
        window.location.href = 'home.html';
        return;
    }
    
    showLoading(true);
    
    try {
        const response = await fetch(`${API_BASE}/manga/${selected.id}/full`);
        const data = await response.json();
        const item = data.data;
        
        renderDetailPage(item, selected.category);
    } catch (error) {
        console.error('Error loading detail:', error);
        alert('Failed to load details. Redirecting to home.');
        window.location.href = 'home.html';
    }
    
    showLoading(false);
}

// Render detail page
function renderDetailPage(item, category) {
    const container = document.getElementById('detail-container');
    if (!container) return;
    
    const totalChapters = item.chapters || 50; // Default to 50 if not specified
    
    container.innerHTML = `
        <div class="detail-header">
            <img src="${item.images.jpg.large_image_url}" alt="${item.title}" class="detail-cover" onerror="this.src='https://via.placeholder.com/300x420?text=No+Image'">
            <div class="detail-info">
                <h1 class="detail-title">${item.title}</h1>
                <div class="detail-meta"><strong>Type:</strong> ${item.type || 'N/A'}</div>
                <div class="detail-meta"><strong>Status:</strong> ${item.status || 'N/A'}</div>
                <div class="detail-meta"><strong>Chapters:</strong> ${totalChapters}</div>
                <div class="detail-meta"><strong>Score:</strong> ${item.score || 'N/A'} ⭐</div>
                <div class="detail-meta"><strong>Authors:</strong> ${item.authors?.map(a => a.name).join(', ') || 'N/A'}</div>
                <div class="detail-description">
                    <strong>Synopsis:</strong><br>
                    ${item.synopsis || 'No description available.'}
                </div>
                <div class="action-buttons">
                    <button class="btn btn-primary" onclick="readChapter(1)">Read Chapter 1</button>
                    <button class="btn btn-secondary" onclick="readChapter(${totalChapters})">Read Latest Chapter</button>
                </div>
            </div>
        </div>
        
        <div class="chapters-section">
            <h2 class="chapters-title">All Chapters</h2>
            <div class="chapters-list" id="chapters-list"></div>
        </div>
    `;
    
    // Generate chapter list
    const chaptersList = document.getElementById('chapters-list');
    let chaptersHTML = '';
    for (let i = 1; i <= totalChapters; i++) {
        chaptersHTML += `<div class="chapter-item" onclick="readChapter(${i})">Chapter ${i}</div>`;
    }
    chaptersList.innerHTML = chaptersHTML;
    
    // Store item data for reader
    localStorage.setItem('currentItem', JSON.stringify(item));
}

// Navigate to reader
function readChapter(chapterNum) {
    localStorage.setItem('currentChapter', chapterNum);
    window.location.href = 'reader.html';
}

// Load reader page
function loadReaderPage() {
    const item = JSON.parse(localStorage.getItem('currentItem'));
    const chapterNum = parseInt(localStorage.getItem('currentChapter'));
    
    if (!item || !chapterNum) {
        window.location.href = 'home.html';
        return;
    }
    
    renderReaderPage(item, chapterNum);
}

// Render reader page
function renderReaderPage(item, chapterNum) {
    const container = document.getElementById('reader-container');
    if (!container) return;
    
    const totalChapters = item.chapters || 50;
    const prevChapter = chapterNum > 1 ? chapterNum - 1 : null;
    const nextChapter = chapterNum < totalChapters ? chapterNum + 1 : null;
    
    // Generate sample pages (in real app, these would come from API)
    const pages = generateSamplePages(chapterNum);
    
    container.innerHTML = `
        <div class="reader-header">
            <h1 class="reader-title">${item.title}</h1>
            <h2>Chapter ${chapterNum}</h2>
        </div>
        
        <div class="reader-navigation">
            ${prevChapter ? `<button class="btn btn-secondary" onclick="readChapter(${prevChapter})">← Previous</button>` : ''}
            <button class="btn btn-primary" onclick="window.location.href='detail.html'">Back to Details</button>
            ${nextChapter ? `<button class="btn btn-secondary" onclick="readChapter(${nextChapter})">Next →</button>` : ''}
        </div>
        
        <div class="reader-pages">
            ${pages.map((page, idx) => `
                <img src="${page}" alt="Page ${idx + 1}" onerror="this.src='https://via.placeholder.com/800x1200?text=Page+${idx + 1}'">
            `).join('')}
        </div>
        
        <div class="reader-navigation">
            ${prevChapter ? `<button class="btn btn-secondary" onclick="readChapter(${prevChapter})">← Previous</button>` : ''}
            <button class="btn btn-primary" onclick="window.location.href='detail.html'">Back to Details</button>
            ${nextChapter ? `<button class="btn btn-secondary" onclick="readChapter(${nextChapter})">Next →</button>` : ''}
        </div>
    `;
}

// Generate sample pages (placeholder - in real app, fetch from API)
function generateSamplePages(chapterNum) {
    const pageCount = 15 + Math.floor(Math.random() * 10);
    const pages = [];
    
    for (let i = 1; i <= pageCount; i++) {
        // Using placeholder images - in real app, these would be actual manga pages
        pages.push(`https://picsum.photos/800/1200?random=${chapterNum * 100 + i}`);
    }
    
    return pages;
}

// Utility functions
function showLoading(show) {
    const loading = document.getElementById('loading');
    if (loading) {
        loading.style.display = show ? 'block' : 'none';
    }
}

function sleep(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
}
