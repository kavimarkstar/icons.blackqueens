// Icons viewer logic

let activeCategory = 'All';
let searchQuery = '';
let filteredIcons = [];
let renderedCount = 0;
const PAGE_SIZE = 120;
let observer = null;

// Initialize the dashboard
document.addEventListener('DOMContentLoaded', () => {
  initCategories();
  filterAndReset();
  setupEventListeners();
  setupInfiniteScroll();
});

// Calculate categories and counts
function initCategories() {
  const categoryList = document.getElementById('category-list');
  if (!categoryList) return;

  let totalAllIcons = 0;
  const categoriesMap = {};

  ICONS_DATA.forEach(cat => {
    const count = cat.icons.length;
    categoriesMap[cat.category] = count;
    totalAllIcons += count;
  });

  // Set total in the header stats
  document.getElementById('total-icons-count').textContent = totalAllIcons.toLocaleString();

  // Create "All Categories" item
  const allItem = document.createElement('a');
  allItem.href = '#';
  allItem.className = 'list-group-item active';
  allItem.setAttribute('data-category', 'All');
  allItem.innerHTML = `
    <span>All Families</span>
    <span class="category-count">${totalAllIcons.toLocaleString()}</span>
  `;
  categoryList.appendChild(allItem);

  // Add individual category items
  ICONS_DATA.forEach(cat => {
    const item = document.createElement('a');
    item.href = '#';
    item.className = 'list-group-item';
    item.setAttribute('data-category', cat.category);
    
    // Format camelCase class name into readable words
    const displayCategory = cat.category.replace(/([A-Z])/g, ' $1').trim();
    
    item.innerHTML = `
      <span>${displayCategory}</span>
      <span class="category-count">${cat.icons.length}</span>
    `;
    categoryList.appendChild(item);
  });
}

// Filter icons array based on current search query and category selection
function filterAndReset() {
  filteredIcons = [];
  
  const query = searchQuery.trim().toLowerCase();
  
  ICONS_DATA.forEach(cat => {
    // Check if category matches selection
    if (activeCategory !== 'All' && cat.category !== activeCategory) {
      return;
    }
    
    cat.icons.forEach(icon => {
      // Check if search query matches name
      if (query && !icon.name.toLowerCase().includes(query)) {
        return;
      }
      
      filteredIcons.push({
        name: icon.name,
        path: icon.path,
        category: cat.category
      });
    });
  });

  // Update counters
  document.getElementById('filtered-count').textContent = filteredIcons.length.toLocaleString();
  
  // Clear grid
  const grid = document.getElementById('icons-grid');
  grid.innerHTML = '';
  renderedCount = 0;
  
  // Render first batch
  renderNextPage();

  // Show "No icons found" message if empty
  const noResults = document.getElementById('no-results');
  if (filteredIcons.length === 0) {
    noResults.classList.remove('d-none');
  } else {
    noResults.classList.add('d-none');
  }
}

// Render the next batch of icons (improves page performance)
function renderNextPage() {
  if (renderedCount >= filteredIcons.length) return;
  
  const grid = document.getElementById('icons-grid');
  const fragment = document.createDocumentFragment();
  
  const end = Math.min(renderedCount + PAGE_SIZE, filteredIcons.length);
  
  for (let i = renderedCount; i < end; i++) {
    const icon = filteredIcons[i];
    
    const card = document.createElement('div');
    card.className = 'icon-card';
    card.setAttribute('data-name', icon.name);
    card.setAttribute('data-category', icon.category);
    card.setAttribute('data-path', icon.path);
    
    const displayName = icon.name.replace(/_/g, ' ');
    const dartCode = `${icon.category}.${icon.name}`;

    card.innerHTML = `
      <div class="copy-badge"></div>
      <div class="icon-preview-box">
        <img src="${icon.path}" alt="${icon.name}" loading="lazy" onerror="this.src='data:image/svg+xml;utf8,<svg xmlns=%22http://www.w3.org/2000/svg%22 width=%2224%22 height=%2224%22 viewBox=%220 0 24 24%22 fill=%22none%22 stroke=%22%23555%22 stroke-width=%222%22><circle cx=%2212%22 cy=%2212%22 r=%2210%22/><line x1=%2212%22 y1=%228%22 x2=%2212%22 y2=%2212%22/><line x1=%2212%22 y1=%2216%22 x2=%2212.01%22 y2=%2216%22/></svg>'">
      </div>
      <span class="icon-card-label" title="${dartCode}">${displayName}</span>
    `;

    // LEFT CLICK → instantly copy Dart code
    card.addEventListener('click', () => {
      navigator.clipboard.writeText(dartCode).then(() => {
        card.classList.add('copied');
        setTimeout(() => card.classList.remove('copied'), 900);
      }).catch(() => {
        // fallback: open modal if clipboard fails
        showIconDetails(icon);
      });
    });

    // RIGHT CLICK → open detail modal
    card.addEventListener('contextmenu', (e) => {
      e.preventDefault();
      showIconDetails(icon);
    });
    
    fragment.appendChild(card);
  }
  
  grid.appendChild(fragment);
  renderedCount = end;
}

// Set up infinite scroll using Intersection Observer
function setupInfiniteScroll() {
  const sentinel = document.getElementById('sentinel');
  if (!sentinel) return;

  observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting && renderedCount < filteredIcons.length) {
        renderNextPage();
      }
    });
  }, {
    rootMargin: '100px',
  });

  observer.observe(sentinel);
}

// Setup Event Listeners
function setupEventListeners() {
  // Category selection click
  const categoryList = document.getElementById('category-list');
  categoryList.addEventListener('click', (e) => {
    e.preventDefault();
    const target = e.target.closest('[data-category]');
    if (!target) return;

    // Reset active class
    categoryList.querySelectorAll('.list-group-item').forEach(item => {
      item.classList.remove('active');
    });
    target.classList.add('active');

    activeCategory = target.getAttribute('data-category');
    
    // On mobile, collapse sidebar or scroll to top
    if (window.innerWidth <= 768) {
      document.getElementById('icons-grid').scrollIntoView({ behavior: 'smooth' });
    }
    
    filterAndReset();
  });

  // Search input change
  const searchInput = document.getElementById('search-input');
  const clearBtn = document.getElementById('clear-search-btn');

  searchInput.addEventListener('input', (e) => {
    searchQuery = e.target.value;
    if (searchQuery.trim().length > 0) {
      clearBtn.style.display = 'block';
    } else {
      clearBtn.style.display = 'none';
    }
    filterAndReset();
  });

  // Clear search button click
  clearBtn.addEventListener('click', () => {
    searchInput.value = '';
    searchQuery = '';
    clearBtn.style.display = 'none';
    searchInput.focus();
    filterAndReset();
  });





  // Keyboard navigation / escape modal + Cmd/Ctrl+K to focus search
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      const modal = bootstrap.Modal.getInstance(document.getElementById('iconDetailModal'));
      if (modal) modal.hide();
    }
    if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
      e.preventDefault();
      document.getElementById('search-input').focus();
    }
  });

  // Scroll detection for back-to-top — use the main-content scroller, not window
  const mainContent = document.querySelector('.main-content');
  if (mainContent) {
    const backToTop = document.getElementById('back-to-top');
    mainContent.addEventListener('scroll', () => {
      if (mainContent.scrollTop > 400) {
        backToTop.classList.add('show');
      } else {
        backToTop.classList.remove('show');
      }
    });
    document.getElementById('back-to-top').addEventListener('click', (e) => {
      e.preventDefault();
      mainContent.scrollTo({ top: 0, behavior: 'smooth' });
    });
  }
}

// Show Icon details in Modal
function showIconDetails(icon) {
  const modalTitle    = document.getElementById('modalIconTitle');
  const modalCategory = document.getElementById('modalIconCategory');
  const modalPreview  = document.getElementById('modalIconPreview');
  const dartSnippet   = document.getElementById('dartSnippet');
  const pathSnippet   = document.getElementById('pathSnippet');
  const htmlSnippet   = document.getElementById('htmlSnippet');

  // Readable icon title
  const displayName = icon.name.replace(/_/g, ' ');
  const displayCat  = icon.category.replace(/([A-Z])/g, ' $1').trim();

  modalTitle.textContent    = displayName;
  modalCategory.textContent = displayCat;

  // Large preview image
  modalPreview.innerHTML = `<img src="${icon.path}" alt="${icon.name}"
    onerror="this.style.opacity=0.2">`;

  // Code snippets
  const dartCode = `${icon.category}.${icon.name}`;
  const pathCode = icon.path;
  const htmlCode = `<img src="${icon.path}" width="24" height="24" />`;

  dartSnippet.textContent = dartCode;
  pathSnippet.textContent = pathCode;
  htmlSnippet.textContent = htmlCode;

  // Wire copy buttons
  setupCopyBtn('copyDartBtn', dartCode);
  setupCopyBtn('copyPathBtn', pathCode);
  setupCopyBtn('copyHtmlBtn', htmlCode);

  // Open modal
  const modal = new bootstrap.Modal(document.getElementById('iconDetailModal'));
  modal.show();
}

// Copy button helper — clones the button to avoid stacking listeners
function setupCopyBtn(btnId, textToCopy) {
  const btn = document.getElementById(btnId);
  if (!btn) return;

  const newBtn = btn.cloneNode(true);
  btn.parentNode.replaceChild(newBtn, btn);

  newBtn.addEventListener('click', () => {
    navigator.clipboard.writeText(textToCopy).then(() => {
      const orig = newBtn.textContent;
      newBtn.textContent = '✓ copied';
      newBtn.style.color = '#a78bfa';
      setTimeout(() => {
        newBtn.textContent = orig;
        newBtn.style.color = '';
      }, 1500);
    }).catch(() => {});
  });
}
