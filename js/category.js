// API Configuration
const API_BASE = 'https://api.jikan.moe/v4';

// State management
let currentPage = 1;
let currentCategory = '';
let allItems = [];
let filteredItems = [];
const itemsPerPage = 24;

// Initialize
document.addEventListener('DOMContentLoaded', () => {
    initScrollToTop();
    initNavbar();
    detectCategory();
    loadCategoryContent();
    setupEventListeners();
});

// Initialize navbar functionality
function initNavbar() {
    // Logo click - go to home
    const logoContainer = document.querySelector('.logo-container');
    if (logoContainer) {
        logoContainer.style.cursor = 'pointer';
        logoContainer.addEventListener('click', () => {
            window.location.href = 'home.html';
        });
    }
    
    // Search button - open search modal
    const searchBtn = document.querySelector('.search-btn');
    if (searchBtn) {
        searchBtn.addEventListener('click', () => {
            openSearchModal();
        });
    }
    
    // Menu button - toggle mobile menu
    const menuBtn = document.querySelector('.menu-btn');
    const navLinks = document.querySelector('.nav-links');
    if (menuBtn && navLinks) {
        menuBtn.addEventListener('click', () => {
            if (window.innerWidth <= 768) {
                navLinks.style.display = navLinks.style.display === 'flex' ? 'none' : 'flex';
                navLinks.style.position = 'absolute';
                navLinks.style.top = '70px';
                navLinks.style.right = '20px';
                navLinks.style.flexDirection = 'column';
                navLinks.style.background = 'rgba(10, 14, 39, 0.95)';
                navLinks.style.padding = '20px';
                navLinks.style.borderRadius = '15px';
                navLinks.style.border = '1px solid rgba(255, 255, 255, 0.1)';
                navLinks.style.zIndex = '1001';
            }
        });
    }
}

// Search modal functionality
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
                <div style="margin-top: 20px; color: rgba(255,255,255,0.6); text-align: center;">
                    Press Enter to search or Esc to close
                </div>
            </div>
        `;
        document.body.appendChild(modal);
        
        const searchInput = modal.querySelector('#searchInput');
        searchInput.addEventListener('keypress', (e) => {
            if (e.key === 'Enter' && searchInput.value.trim()) {
                performSearch(searchInput.value.trim());
            }
        });
        
        modal.addEventListener('click', (e) => {
            if (e.target === modal) closeSearchModal();
        });
        
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape') closeSearchModal();
        });
    }
    
    modal.classList.add('active');
    setTimeout(() => {
        document.getElementById('searchInput')?.focus();
    }, 100);
}

function closeSearchModal() {
    const modal = document.getElementById('searchModal');
    if (modal) modal.classList.remove('active');
}

function performSearch(query) {
    closeSearchModal();
    alert(`Searching for: "${query}"\n\nSearch functionality coming soon! 🔍`);
}

// Detect which category page we're on
function detectCategory() {
    const path = window.location.pathname;
    if (path.includes('manga.html')) {
        currentCategory = 'manga';
    } else if (path.includes('manhwa.html')) {
        currentCategory = 'manhwa';
    } else if (path.includes('comics.html')) {
        currentCategory = 'comics';
    }
}

// Setup event listeners
function setupEventListeners() {
    // Pagination
    document.getElementById('prevBtn')?.addEventListener('click', () => {
        if (currentPage > 1) {
            currentPage--;
            renderPage();
            window.scrollTo({ top: 0, behavior: 'smooth' });
        }
    });

    document.getElementById('nextBtn')?.addEventListener('click', () => {
        const totalPages = Math.ceil(filteredItems.length / itemsPerPage);
        if (currentPage < totalPages) {
            currentPage++;
            renderPage();
            window.scrollTo({ top: 0, behavior: 'smooth' });
        }
    });

    // Filter buttons
    document.querySelectorAll('.filter-btn').forEach(btn => {
        btn.addEventListener('click', (e) => {
            document.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
            e.target.classList.add('active');
            applyFilters();
        });
    });

    // Sort select
    document.getElementById('sortSelect')?.addEventListener('change', (e) => {
        sortItems(e.target.value);
    });
}

// Load category content
async function loadCategoryContent() {
    showLoading(true);
    
    try {
        // Load multiple pages to get 100+ items
        const promises = [];
        const pagesToLoad = 5; // 5 pages × 25 items = 125 items
        
        for (let i = 1; i <= pagesToLoad; i++) {
            if (currentCategory === 'manhwa') {
                promises.push(fetch(`${API_BASE}/manga?type=manhwa&page=${i}&limit=25`));
            } else if (currentCategory === 'manga') {
                promises.push(fetch(`${API_BASE}/manga?type=manga&page=${i}&limit=25`));
            } else {
                promises.push(fetch(`${API_BASE}/manga?page=${i}&limit=25`));
            }
            
            // Add delay to avoid rate limiting
            if (i < pagesToLoad) {
                await sleep(350);
            }
        }
        
        const responses = await Promise.all(promises);
        const dataPromises = responses.map(r => r.json());
        const allData = await Promise.all(dataPromises);
        
        // Combine all items
        allItems = [];
        allData.forEach(data => {
            if (data.data) {
                allItems = allItems.concat(data.data);
            }
        });
        
        filteredItems = [...allItems];
        renderPage();
        
    } catch (error) {
        console.error('Error loading content:', error);
        alert('Failed to load content. Please refresh the page.');
    }
    
    showLoading(false);
}

// Apply filters
function applyFilters() {
    const activeFilter = document.querySelector('.filter-btn.active')?.dataset.filter;
    
    if (activeFilter === 'all') {
        filteredItems = [...allItems];
    } else {
        filteredItems = allItems.filter(item => {
            const genres = item.genres?.map(g => g.name.toLowerCase()) || [];
            return genres.some(g => g.includes(activeFilter));
        });
    }
    
    currentPage = 1;
    renderPage();
}

// Sort items
function sortItems(sortBy) {
    switch(sortBy) {
        case 'popularity':
            filteredItems.sort((a, b) => (a.popularity || 999999) - (b.popularity || 999999));
            break;
        case 'score':
            filteredItems.sort((a, b) => (b.score || 0) - (a.score || 0));
            break;
        case 'title':
            filteredItems.sort((a, b) => a.title.localeCompare(b.title));
            break;
    }
    
    currentPage = 1;
    renderPage();
}

// Render current page
function renderPage() {
    const grid = document.getElementById('collection-grid');
    if (!grid) return;
    
    const startIdx = (currentPage - 1) * itemsPerPage;
    const endIdx = startIdx + itemsPerPage;
    const pageItems = filteredItems.slice(startIdx, endIdx);
    
    grid.innerHTML = pageItems.map(item => `
        <div class="content-card" onclick="goToDetail('${item.mal_id}', '${currentCategory}')">
            <img src="${item.images.jpg.large_image_url}" alt="${item.title}" onerror="this.src='https://via.placeholder.com/220x320?text=No+Image'">
            <div class="content-card-info">
                <div class="content-card-title">${item.title}</div>
                <div class="content-card-meta">
                    ${item.chapters ? `${item.chapters} chapters` : 'Ongoing'} • ${item.score || 'N/A'} ⭐
                </div>
            </div>
        </div>
    `).join('');
    
    updatePagination();
}

// Update pagination UI
function updatePagination() {
    const totalPages = Math.ceil(filteredItems.length / itemsPerPage);
    const pageInfo = document.getElementById('pageInfo');
    const prevBtn = document.getElementById('prevBtn');
    const nextBtn = document.getElementById('nextBtn');
    
    if (pageInfo) {
        pageInfo.textContent = `Page ${currentPage} of ${totalPages}`;
    }
    
    if (prevBtn) {
        prevBtn.disabled = currentPage === 1;
        prevBtn.style.opacity = currentPage === 1 ? '0.5' : '1';
    }
    
    if (nextBtn) {
        nextBtn.disabled = currentPage === totalPages;
        nextBtn.style.opacity = currentPage === totalPages ? '0.5' : '1';
    }
}

// Navigate to detail page
function goToDetail(id, category) {
    localStorage.setItem('selectedContent', JSON.stringify({ id, category }));
    window.location.href = 'detail.html';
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
