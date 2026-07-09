/**
 * FarmDirect - SPA Controller & Orchestrator (2026 Style)
 */

class FarmDirectApp {
  constructor() {
    this.apiUrl = 'https://full-stack-farmer-to-consumer-agri-ba6x.onrender.com';
    this.user = JSON.parse(localStorage.getItem('fd_user')) || null;
    this.token = localStorage.getItem('fd_token') || null;
    this.cart = { items: [] };
    this.wishlist = [];
    this.activeView = 'home';
    this.activeRegTab = 'customer';
    
    // Testimonial State
    this.activeTestimonialIdx = 0;
    
    // Marketplace state
    this.marketFilters = {
      search: '',
      category: '',
      sort: 'newest',
      isOrganic: false,
      nearby: false,
      price: 1000,
      page: 1,
      lat: null,
      lng: null
    };
    this.searchTimeout = null;

    // AI Chat history
    this.chatOpen = false;

    // Initialize
    window.addEventListener('hashchange', () => this.handleRouting());
    window.addEventListener('load', () => {
      this.handleRouting();
      this.initNavbarScroll();
      this.initTheme();
      this.checkAuthState();
      this.loadGlobalData();
      this.startTestimonialSlider();
      lucide.createIcons();
    });
  }

  // ============================================
  // GLOBAL HELPERS
  // ============================================
  async apiCall(endpoint, options = {}) {
    const url = `${this.apiUrl}${endpoint}`;
    
    // Set headers
    const headers = options.headers || {};
    if (this.token) {
      headers['Authorization'] = `Bearer ${this.token}`;
    }
    
    if (!(options.body instanceof FormData) && !headers['Content-Type']) {
      headers['Content-Type'] = 'application/json';
    }

    const config = {
      ...options,
      headers
    };

    try {
      const response = await fetch(url, config);
      
      if (response.status === 401) {
        this.handleLogout(false);
        this.showToast('Session expired or unauthorized. Please login again.', 'danger');
        throw new Error('Unauthorized or Session Expired');
      }
      
      const data = await response.json();
      
      if (!response.ok) {
        throw new Error(data.message || `Error ${response.status}: Server Error`);
      }
      return data;
    } catch (error) {
      console.error(`API Call failed (${endpoint}):`, error);
      if (error.message === 'Failed to fetch') {
        this.showToast('Network error: Please check your internet connection.', 'danger');
      } else if (error.message.includes('Unauthorized') || error.message.includes('Session Expired')) {
        // Already handled
      } else {
        this.showToast(error.message || 'An error occurred while communicating with the server.', 'danger');
      }
      throw error;
    }
  }

  showToast(message, type = 'success') {
    const container = document.getElementById('toast-container');
    if (!container) return;

    const toast = document.createElement('div');
    toast.style.cssText = `
      background-color: ${type === 'success' ? 'var(--primary)' : type === 'danger' ? 'var(--danger)' : 'var(--warning)'};
      color: #fff;
      padding: 14px 24px;
      border-radius: var(--radius-md);
      box-shadow: var(--shadow-hover);
      font-weight: 600;
      font-size: 0.9rem;
      pointer-events: auto;
      animation: toastIn 0.3s cubic-bezier(0.16, 1, 0.3, 1) forwards;
      display: flex;
      align-items: center;
      gap: 10px;
    `;
    
    // Custom keyframes if not defined
    const styleSheet = document.styleSheets[0];
    try {
      styleSheet.insertRule(`
        @keyframes toastIn {
          from { opacity: 0; transform: translateY(20px) scale(0.9); }
          to { opacity: 1; transform: translateY(0) scale(1); }
        }
      `, styleSheet.cssRules.length);
    } catch(e) {}

    const icon = type === 'success' ? 'check-circle' : type === 'danger' ? 'alert-triangle' : 'info';
    toast.innerHTML = `<i data-lucide="${icon}" style="width: 18px; height: 18px;"></i> <span>${message}</span>`;
    
    container.appendChild(toast);
    lucide.createIcons();

    setTimeout(() => {
      toast.style.animation = 'toastOut 0.3s forwards';
      setTimeout(() => toast.remove(), 300);
    }, 4000);
  }

  // ============================================
  // ROUTING & VIEW CONTROLLER
  // ============================================
  handleRouting() {
    const hash = window.location.hash || '#home';
    const viewName = hash.split('?')[0].replace('#', '');
    
    const views = ['home', 'marketplace', 'farmers', 'about', 'contact', 'dashboard'];
    if (!views.includes(viewName)) {
      window.location.hash = '#home';
      return;
    }

    // Hide all views
    views.forEach(v => {
      const el = document.getElementById(`view-${v}`);
      if (el) el.style.display = 'none';
    });

    // Show active view
    const activeEl = document.getElementById(`view-${viewName}`);
    if (activeEl) {
      activeEl.style.display = 'block';
      this.activeView = viewName;
    }

    // Update Nav links active states
    document.querySelectorAll('.nav-links a').forEach(a => {
      a.classList.remove('active');
      if (a.getAttribute('data-route') === viewName) {
        a.classList.add('active');
      }
    });

    window.scrollTo({ top: 0, behavior: 'smooth' });

    // Handle view-specific initializations
    if (viewName === 'marketplace') {
      // Parse optional category query from hash
      const params = new URLSearchParams(hash.split('?')[1] || '');
      const catParam = params.get('category');
      if (catParam) {
        this.marketFilters.category = catParam;
        const catSelect = document.getElementById('market-filter-category');
        if (catSelect) catSelect.value = catParam;
      } else {
        this.marketFilters.category = '';
        const catSelect = document.getElementById('market-filter-category');
        if (catSelect) catSelect.value = '';
      }
      this.loadMarketplace();
    } else if (viewName === 'farmers') {
      this.loadFarmersDirectory();
    } else if (viewName === 'dashboard') {
      if (!this.user) {
        this.showToast('Please login to access dashboard', 'warning');
        window.location.hash = '#home';
      } else {
        this.loadDashboard();
      }
    } else if (viewName === 'home') {
      this.loadFeaturedProducts();
      this.revealStatsCounters();
    }
  }

  // ============================================
  // NAVBAR & THEME INITIALIZATION
  // ============================================
  initNavbarScroll() {
    const navbar = document.getElementById('main-navbar');
    window.addEventListener('scroll', () => {
      if (window.scrollY > 50) {
        navbar.classList.add('scrolled');
      } else {
        navbar.classList.remove('scrolled');
      }
    });
  }

  initTheme() {
    const themeToggle = document.getElementById('theme-toggle');
    const savedTheme = localStorage.getItem('fd_theme') || 'light';
    
    document.documentElement.setAttribute('data-theme', savedTheme);
    this.updateThemeIcon(savedTheme);

    themeToggle.addEventListener('click', () => {
      const currentTheme = document.documentElement.getAttribute('data-theme');
      const nextTheme = currentTheme === 'light' ? 'dark' : 'light';
      
      document.documentElement.setAttribute('data-theme', nextTheme);
      localStorage.setItem('fd_theme', nextTheme);
      this.updateThemeIcon(nextTheme);
    });
  }

  updateThemeIcon(theme) {
    const icon = theme === 'light' ? 'moon' : 'sun';
    const toggleBtn = document.getElementById('theme-toggle');
    toggleBtn.innerHTML = `<i data-lucide="${icon}" style="width: 20px; height: 20px;"></i>`;
    lucide.createIcons();
  }

  // ============================================
  // AUTHENTICATION & SESSION STATE
  // ============================================
  checkAuthState() {
    const authActions = document.getElementById('auth-actions');
    const navLinks = document.querySelector('.nav-links');
    
    // Remove any existing dashboard link first to avoid duplicates
    const existingDash = document.getElementById('nav-dash-link');
    if (existingDash) existingDash.remove();

    if (this.user && this.token) {
      // User is logged in, show dropdown profile
      authActions.innerHTML = `
        <div style="position: relative; display: inline-block;" id="profile-dropdown-wrapper">
          <button class="btn btn-secondary" style="display: flex; align-items: center; gap: 8px; padding: 8px 18px;" onclick="app.toggleProfileDropdown()">
            <i data-lucide="user" style="width: 16px;"></i> ${this.user.name.split(' ')[0]} <i data-lucide="chevron-down" style="width: 14px;"></i>
          </button>
          <div id="profile-dropdown-menu" style="display: none; position: absolute; top: 110%; right: 0; background-color: var(--surface); border: 1px solid var(--border); border-radius: var(--radius-md); box-shadow: var(--shadow-hover); width: 180px; z-index: 100; flex-direction: column; overflow: hidden;">
            <a href="#dashboard" style="padding: 12px 16px; font-weight: 500; font-size: 0.9rem;" onclick="app.toggleProfileDropdown(false)">Dashboard</a>
            <hr style="border: 0; border-top: 1px solid var(--border); margin: 0;">
            <a href="javascript:void(0)" style="padding: 12px 16px; font-weight: 500; font-size: 0.9rem; color: var(--danger);" onclick="app.handleLogout()">Logout</a>
          </div>
        </div>
      `;
      
      // Inject Dashboard link in navbar
      if (navLinks) {
        const dashLi = document.createElement('li');
        dashLi.id = 'nav-dash-link';
        dashLi.innerHTML = `<a href="#dashboard" class="nav-link" data-route="dashboard">Dashboard</a>`;
        navLinks.appendChild(dashLi);
      }

      this.loadCart(); // Fetch user cart items
      this.loadWishlist(); // Fetch user wishlist
    } else {
      authActions.innerHTML = `
        <button class="btn btn-secondary" style="padding: 8px 18px; font-size: 0.9rem;" onclick="app.showModal('login')">Login</button>
        <button class="btn btn-primary" style="padding: 8px 18px; font-size: 0.9rem; margin-left: 10px;" onclick="app.showModal('register')">Register</button>
      `;
      this.updateCartCount(0);
      this.wishlist = [];
    }
    lucide.createIcons();
  }

  toggleProfileDropdown(forceState) {
    const menu = document.getElementById('profile-dropdown-menu');
    if (!menu) return;
    if (forceState !== undefined) {
      menu.style.display = forceState ? 'flex' : 'none';
    } else {
      menu.style.display = menu.style.display === 'none' ? 'flex' : 'none';
    }
  }

  handleLogout(notify = true) {
    this.user = null;
    this.token = null;
    localStorage.removeItem('fd_user');
    localStorage.removeItem('fd_token');
    this.cart = { items: [] };
    if (notify) this.showToast('Logged out successfully', 'success');
    this.checkAuthState();
    window.location.hash = '#home';
  }

  // ============================================
  // REGISTER TAB & ORGANIC TOGGLE
  // ============================================
  toggleRegisterTab(tab) {
    this.activeRegTab = tab;
    
    const custTabBtn = document.getElementById('tab-register-customer');
    const farmTabBtn = document.getElementById('tab-register-farmer');
    const custForm = document.getElementById('register-customer-form');
    const farmForm = document.getElementById('register-farmer-form');
    
    if (tab === 'customer') {
      custTabBtn.style.borderBottomColor = 'var(--primary)';
      custTabBtn.style.color = 'var(--primary)';
      farmTabBtn.style.borderBottomColor = 'transparent';
      farmTabBtn.style.color = 'var(--text-muted)';
      custForm.style.display = 'flex';
      farmForm.style.display = 'none';
    } else {
      farmTabBtn.style.borderBottomColor = 'var(--primary)';
      farmTabBtn.style.color = 'var(--primary)';
      custTabBtn.style.borderBottomColor = 'transparent';
      custTabBtn.style.color = 'var(--text-muted)';
      farmForm.style.display = 'flex';
      custForm.style.display = 'none';
    }
  }

  showForgotPassword() {
    this.hideModal('login-modal');
    this.showModal('forgot-password-modal');
  }

  toggleAuthModals(showTarget) {
    if (showTarget === 'register') {
      this.hideModal('login-modal');
      this.showModal('register-modal');
    } else {
      this.hideModal('register-modal');
      this.showModal('login-modal');
    }
  }

  showModal(modalId) {
    const overlay = document.getElementById(`${modalId}-modal`);
    if (overlay) overlay.classList.add('active');
    
    // Add tab specific checkbox listners
    if (modalId === 'register') {
      const organicCheckbox = document.getElementById('reg-farm-certified');
      const uploadWrapper = document.getElementById('organic-upload-wrapper');
      organicCheckbox.onchange = (e) => {
        uploadWrapper.style.display = e.target.checked ? 'flex' : 'none';
      };
    }
  }

  hideModal(overlayId) {
    const overlay = document.getElementById(overlayId);
    if (overlay) overlay.classList.remove('active');
  }

  // ============================================
  // API FORMS HANDLERS (AUTH)
  // ============================================
  async handleLogin(event) {
    event.preventDefault();
    const email = document.getElementById('login-email').value;
    const password = document.getElementById('login-password').value;

    try {
      const res = await this.apiCall('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email, password })
      });

      this.user = res.user;
      this.token = res.token;
      localStorage.setItem('fd_user', JSON.stringify(res.user));
      localStorage.setItem('fd_token', res.token);
      
      this.hideModal('login-modal');
      this.showToast('Login successful', 'success');
      this.checkAuthState();
      window.location.hash = '#dashboard';
    } catch (err) {
      if (err.message.includes('OTP')) {
        this.hideModal('login-modal');
        this.showModal('otp-modal');
        // Store email on form temporarily
        document.getElementById('otp-form').setAttribute('data-email', email);
        this.showToast(err.message, 'warning');
      } else {
        this.showToast(err.message, 'danger');
      }
    }
  }

  async handleRegisterCustomer(event) {
    event.preventDefault();
    const name = document.getElementById('reg-cust-name').value;
    const email = document.getElementById('reg-cust-email').value;
    const password = document.getElementById('reg-cust-password').value;

    try {
      const res = await this.apiCall('/api/auth/register-customer', {
        method: 'POST',
        body: JSON.stringify({ name, email, password })
      });

      this.user = res.user;
      this.token = res.token;
      localStorage.setItem('fd_user', JSON.stringify(res.user));
      localStorage.setItem('fd_token', res.token);

      this.hideModal('register-modal');
      this.showToast('Registration and login successful!', 'success');
      this.checkAuthState();
      window.location.hash = '#dashboard';
    } catch (err) {
      this.showToast(err.message, 'danger');
    }
  }

  async handleRegisterFarmer(event) {
    event.preventDefault();
    
    const formData = new FormData();
    formData.append('name', document.getElementById('reg-farm-name').value);
    formData.append('email', document.getElementById('reg-farm-email').value);
    formData.append('password', document.getElementById('reg-farm-password').value);
    formData.append('phone', document.getElementById('reg-farm-phone').value);
    formData.append('village', document.getElementById('reg-farm-village').value);
    formData.append('address', document.getElementById('reg-farm-address').value);
    formData.append('experience', document.getElementById('reg-farm-exp').value);
    formData.append('farmSize', document.getElementById('reg-farm-size').value);
    formData.append('bio', document.getElementById('reg-farm-bio').value);
    
    const lat = document.getElementById('reg-farm-lat').value;
    const lng = document.getElementById('reg-farm-lng').value;
    if (lat) formData.append('latitude', lat);
    if (lng) formData.append('longitude', lng);
    
    const certified = document.getElementById('reg-farm-certified').checked;
    formData.append('organicCertified', certified);
    
    const certFile = document.getElementById('reg-farm-cert-file').files[0];
    if (certified && certFile) {
      formData.append('image', certFile); // Matches multer upload single 'image' field
    }

    try {
      const res = await this.apiCall('/api/auth/register-farmer', {
        method: 'POST',
        body: formData
      });

      this.user = res.user;
      this.token = res.token;
      localStorage.setItem('fd_user', JSON.stringify(res.user));
      localStorage.setItem('fd_token', res.token);
      if (res.farmerProfile) {
        localStorage.setItem('fd_farmer_profile', JSON.stringify(res.farmerProfile));
      }

      this.hideModal('register-modal');
      this.showToast('Farmer registration and login successful!', 'success');
      this.checkAuthState();
      window.location.hash = '#dashboard';
    } catch (err) {
      this.showToast(err.message, 'danger');
    }
  }

  async handleVerifyOtp(event) {
    event.preventDefault();
    const email = document.getElementById('otp-form').getAttribute('data-email');
    const otp = document.getElementById('otp-code').value;

    try {
      const res = await this.apiCall('/api/auth/verify-otp', {
        method: 'POST',
        body: JSON.stringify({ email, otp })
      });

      this.user = res.user;
      this.token = res.token;
      localStorage.setItem('fd_user', JSON.stringify(res.user));
      localStorage.setItem('fd_token', res.token);

      this.hideModal('otp-modal');
      this.showToast('Account successfully verified!', 'success');
      this.checkAuthState();
      window.location.hash = '#dashboard';
    } catch (err) {
      this.showToast(err.message, 'danger');
    }
  }

  async handleForgotPassword(event) {
    event.preventDefault();
    const email = document.getElementById('forgot-email').value;

    try {
      const res = await this.apiCall('/api/auth/forgot-password', {
        method: 'POST',
        body: JSON.stringify({ email })
      });
      this.hideModal('forgot-password-modal');
      this.showToast(res.message, 'success');
    } catch (err) {
      this.showToast(err.message, 'danger');
    }
  }

  // ============================================
  // DATA LOADERS
  // ============================================
  async loadGlobalData() {
    try {
      const catRes = await this.apiCall('/api/categories');
      
      // Populate Marketplace Category Dropdown Filter
      const catSelect = document.getElementById('market-filter-category');
      if (catSelect) {
        catSelect.innerHTML = `<option value="">All Categories</option>` + catRes.data.map(
          c => `<option value="${c.slug}">${c.name}</option>`
        ).join('');
      }

      // Populate Home categories grid
      const catGrid = document.getElementById('home-categories-list');
      if (catGrid) {
        catGrid.innerHTML = catRes.data.map(c => `
          <div class="category-card" onclick="window.location.hash = '#marketplace?category=${c.slug}'">
            <img src="${c.image || 'https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&w=300&q=80'}" alt="${c.name}" class="category-img">
            <div class="category-overlay">
              <div class="category-title"><i data-lucide="check" style="width:16px;"></i> ${c.name}</div>
            </div>
          </div>
        `).join('');
      }
      lucide.createIcons();
    } catch (err) {
      console.error('Failed loading initial categories data:', err);
    }
  }

  async loadFeaturedProducts() {
    const featGrid = document.getElementById('home-featured-products');
    if (!featGrid) return;
    
    try {
      const res = await this.apiCall('/api/products?limit=6');
      if (res.data.length === 0) {
        featGrid.innerHTML = `<div class="text-muted" style="grid-column:1/-1;text-align:center;">No fresh crops listed yet. Check back soon!</div>`;
        return;
      }

      featGrid.innerHTML = res.data.map(p => this.renderProductCardHtml(p)).join('');
      lucide.createIcons();
    } catch (err) {
      featGrid.innerHTML = `<div class="text-muted" style="grid-column:1/-1;text-align:center;">Could not retrieve products. Verify your backend connection.</div>`;
    }
  }

  async loadFarmersDirectory() {
    const grid = document.getElementById('farmers-list-grid');
    if (!grid) return;

    grid.innerHTML = `<div class="skeleton-card" style="grid-column: 1/-1;"></div>`;

    try {
      const res = await this.apiCall('/api/farmers');
      if (res.data.length === 0) {
        grid.innerHTML = `<div class="text-muted" style="grid-column: 1/-1; text-align: center;">No farmers profiles registered yet.</div>`;
        return;
      }

      grid.innerHTML = res.data.map(f => `
        <div class="product-card" style="padding: 24px; text-align: center; align-items: center; gap: 16px; cursor: pointer;" onclick="app.showFarmerProfile('${f._id}')">
          <img src="${f.photo}" alt="${f.user.name}" style="width: 120px; height: 120px; border-radius: 50%; object-fit: cover; border: 3px solid var(--border);">
          <div>
            <h3 style="font-size: 1.25rem;">${f.user.name}</h3>
            <span style="color: var(--primary); font-weight: 600; font-size: 0.85rem; display: flex; align-items: center; gap: 4px; justify-content: center; margin-top: 4px;">
              <i data-lucide="map-pin" style="width:14px;"></i> ${f.village} Village
            </span>
          </div>
          <p class="text-muted" style="font-size: 0.9rem; line-height: 1.5; height: 60px; overflow: hidden; text-overflow: ellipsis; display: -webkit-box; -webkit-line-clamp: 3; -webkit-box-orient: vertical;">
            ${f.bio || 'Passionate farmer growing organic food products for regional consumers.'}
          </p>
          <div style="display: flex; gap: 20px; width: 100%; border-top: 1px solid var(--border); padding-top: 16px; font-size: 0.85rem;">
            <div style="flex:1;">
              <strong>${f.experience} Yrs</strong>
              <div class="text-muted">Experience</div>
            </div>
            <div style="flex:1; border-left: 1px solid var(--border); border-right: 1px solid var(--border);">
              <strong>${f.farmSize} Ac</strong>
              <div class="text-muted">Farm Size</div>
            </div>
            <div style="flex:1;">
              <strong>★ ${f.ratings}</strong>
              <div class="text-muted">${f.reviewsCount} Reviews</div>
            </div>
          </div>
        </div>
      `).join('');
      lucide.createIcons();
    } catch (err) {
      grid.innerHTML = `<div class="text-muted" style="grid-column: 1/-1; text-align: center;">Error loading directory listings.</div>`;
    }
  }

  // ============================================
  // MARKETPLACE SEARCH & INTERSECTIONS
  // ============================================
  async loadMarketplace() {
    const grid = document.getElementById('marketplace-products-grid');
    if (!grid) return;

    grid.innerHTML = `
      <div class="skeleton-card"></div>
      <div class="skeleton-card"></div>
      <div class="skeleton-card"></div>
    `;

    // Construct query parameters
    let q = `?page=${this.marketFilters.page}&limit=24&sort=${this.marketFilters.sort}`;
    
    if (this.marketFilters.search) q += `&search=${encodeURIComponent(this.marketFilters.search)}`;
    if (this.marketFilters.category) q += `&category=${this.marketFilters.category}`;
    if (this.marketFilters.isOrganic) q += `&isOrganic=true`;
    if (this.marketFilters.price < 1000) q += `&maxPrice=${this.marketFilters.price}`;
    
    if (this.marketFilters.nearby && this.marketFilters.lat && this.marketFilters.lng) {
      q += `&lat=${this.marketFilters.lat}&lng=${this.marketFilters.lng}`;
    }

    try {
      const res = await this.apiCall(`/api/products${q}`);
      
      if (res.data.length === 0) {
        grid.innerHTML = `<div class="text-muted" style="grid-column:1/-1;text-align:center;margin:60px 0;">No matching products found. Try adjusting your search query or filters.</div>`;
        this.renderPagination(0, 1);
        return;
      }

      grid.innerHTML = res.data.map(p => this.renderProductCardHtml(p)).join('');
      lucide.createIcons();

      // Render pagination
      this.renderPagination(res.total, this.marketFilters.page);
    } catch (err) {
      grid.innerHTML = `<div class="text-muted" style="grid-column:1/-1;text-align:center;margin:60px 0;">Failed loading catalog listings.</div>`;
    }
  }

  renderProductCardHtml(p) {
    const isSaved = this.wishlist && this.wishlist.includes(p._id);
    return `
      <div class="product-card">
        <div class="product-image-wrapper">
          <img src="${p.images[0]}" alt="${p.name}" class="product-img">
          ${p.isOrganic ? `<span class="badge-organic">Organic</span>` : ''}
          <button class="btn-wishlist ${isSaved ? 'active' : ''}" onclick="app.toggleWishlist('${p._id}', event)">
            <i data-lucide="heart" style="width: 18px; height: 18px;"></i>
          </button>
        </div>
        <div class="product-details-body">
          <a href="javascript:void(0)" onclick="app.showFarmerProfile('${p.farmer._id}')" class="product-farmer-link">${p.farmer.user.name}</a>
          <h3 class="product-title">${p.name}</h3>
          
          <div class="product-meta-row">
            <span class="product-rating">
              <i data-lucide="star" style="width: 14px; height: 14px; fill: currentColor;"></i> ${p.rating.toFixed(1)}
            </span>
            <span>Stock: ${p.stock} ${p.unit}s</span>
          </div>

          <div class="product-price-row">
            <div class="product-price">₹${p.price} <span>/ ${p.unit}</span></div>
            <button class="btn btn-primary" style="padding: 8px 14px; font-size: 0.85rem;" onclick="app.showProductDetails('${p._id}')">View Details</button>
          </div>
        </div>
      </div>
    `;
  }

  renderPagination(total, currentPage) {
    const parent = document.getElementById('marketplace-pagination');
    if (!parent) return;

    const totalPages = Math.ceil(total / 24);
    if (totalPages <= 1) {
      parent.innerHTML = '';
      return;
    }

    let html = `
      <button class="icon-btn" ${currentPage === 1 ? 'disabled style="opacity:0.5;cursor:default;"' : ''} onclick="app.changePage(${currentPage - 1})">
        <i data-lucide="chevron-left"></i>
      </button>
      <span style="font-weight:600;font-size:0.9rem;">Page ${currentPage} of ${totalPages}</span>
      <button class="icon-btn" ${currentPage === totalPages ? 'disabled style="opacity:0.5;cursor:default;"' : ''} onclick="app.changePage(${currentPage + 1})">
        <i data-lucide="chevron-right"></i>
      </button>
    `;
    
    parent.innerHTML = html;
    lucide.createIcons();
  }

  changePage(page) {
    this.marketFilters.page = page;
    this.loadMarketplace();
  }

  // ============================================
  // FILTERS TRIGGERS
  // ============================================
  triggerFilterChange() {
    this.marketFilters.search = document.getElementById('market-search').value;
    this.marketFilters.category = document.getElementById('market-filter-category').value;
    this.marketFilters.sort = document.getElementById('market-sort').value;
    this.marketFilters.isOrganic = document.getElementById('market-filter-organic').checked;
    this.marketFilters.page = 1; // reset page
    this.loadMarketplace();
  }

  updatePriceSliderValue(val) {
    document.getElementById('price-slider-value').innerText = val;
    this.marketFilters.price = parseInt(val, 10);
  }

  async triggerNearbyFarmerFilter(e) {
    const isChecked = e.target.checked;
    const coordsDisplay = document.getElementById('coords-display');

    if (isChecked) {
      if (navigator.geolocation) {
        coordsDisplay.style.display = 'block';
        coordsDisplay.innerText = 'Detecting location parameters...';
        
        navigator.geolocation.getCurrentPosition(
          (pos) => {
            this.marketFilters.lat = pos.coords.latitude;
            this.marketFilters.lng = pos.coords.longitude;
            coordsDisplay.innerHTML = `<i data-lucide="map-pin" style="width:14px;vertical-align:middle;"></i> Detected: [${pos.coords.latitude.toFixed(4)}, ${pos.coords.longitude.toFixed(4)}]`;
            this.marketFilters.nearby = true;
            this.marketFilters.page = 1;
            this.loadMarketplace();
            lucide.createIcons();
          },
          (err) => {
            coordsDisplay.innerText = 'Location permission denied. Using default coordinates.';
            this.marketFilters.lat = 12.9716;
            this.marketFilters.lng = 77.5946;
            this.marketFilters.nearby = true;
            this.marketFilters.page = 1;
            this.loadMarketplace();
          }
        );
      } else {
        coordsDisplay.style.display = 'block';
        coordsDisplay.innerText = 'Geolocation not supported by browser.';
        e.target.checked = false;
      }
    } else {
      coordsDisplay.style.display = 'none';
      this.marketFilters.nearby = false;
      this.marketFilters.lat = null;
      this.marketFilters.lng = null;
      this.marketFilters.page = 1;
      this.loadMarketplace();
    }
  }

  triggerRealtimeSearch(e) {
    const val = e.target.value;
    
    // Clear previous timeouts
    clearTimeout(this.searchTimeout);

    // Dynamic autocomplete suggestion panel
    this.searchTimeout = setTimeout(async () => {
      this.marketFilters.search = val;
      this.marketFilters.page = 1;
      this.loadMarketplace();
      
      // Fetch Smart AI autocompletes
      const autocompletePanel = document.getElementById('smart-search-suggestions');
      if (val.trim().length > 1) {
        try {
          const res = await this.apiCall(`/api/products/suggestions?q=${val}`);
          if (res.data.length > 0) {
            autocompletePanel.innerHTML = res.data.map(item => `
              <div style="padding: 10px 16px; cursor: pointer; display: flex; align-items: center; gap: 10px; font-size: 0.9rem;" onclick="app.selectSearchSuggestion('${item.text}', '${item.type}')">
                <i data-lucide="${item.type === 'category' ? 'layers' : 'search'}" style="width: 14px; color: var(--primary);"></i>
                <span>${item.text}</span>
              </div>
            `).join('');
            autocompletePanel.style.display = 'block';
            lucide.createIcons();
          } else {
            autocompletePanel.style.display = 'none';
          }
        } catch (err) {
          autocompletePanel.style.display = 'none';
        }
      } else {
        autocompletePanel.style.display = 'none';
      }
    }, 400); // 400ms debounce
  }

  selectSearchSuggestion(text, type) {
    document.getElementById('market-search').value = text;
    document.getElementById('smart-search-suggestions').style.display = 'none';
    if (type === 'category') {
      this.marketFilters.category = text.toLowerCase().replace(/[^a-z0-9]+/g, '-');
      const catSelect = document.getElementById('market-filter-category');
      if (catSelect) catSelect.value = this.marketFilters.category;
    }
    this.triggerFilterChange();
  }

  async showSeasonalOnly() {
    const grid = document.getElementById('marketplace-products-grid');
    grid.innerHTML = `<div class="skeleton-card"></div>`;

    try {
      const res = await this.apiCall('/api/products/seasonal');
      
      // Update Title
      const titleBox = document.getElementById('seasonal-box-title');
      if (titleBox) titleBox.innerHTML = `AI Suggested Seasonal Crop Recommendations [${res.season.toUpperCase()}]`;

      grid.innerHTML = res.data.map(p => this.renderProductCardHtml(p)).join('');
      lucide.createIcons();
      this.renderPagination(res.data.length, 1);
    } catch (err) {
      this.showToast('Could not fetch seasonal products', 'danger');
    }
  }

  // ============================================
  // PRODUCT DETAILS & DIALOGS
  // ============================================
  async showProductDetails(id) {
    const modalContent = document.getElementById('product-detail-modal-content');
    modalContent.innerHTML = `<div class="skeleton-card" style="height: 300px;"></div>`;
    this.showModal('product-detail');

    try {
      const res = await this.apiCall(`/api/products/${id}`);
      const p = res.data;

      // Fetch suggested recommendations
      const recRes = await this.apiCall(`/api/products/${id}/recommendations`);
      const suggestionsHtml = recRes.data.map(item => `
        <div style="border: 1px solid var(--border); border-radius: var(--radius-md); overflow: hidden; cursor: pointer; display: flex; flex-direction: column; height: 180px;" onclick="app.showProductDetails('${item._id}')">
          <img src="${item.images[0]}" style="width: 100%; height: 90px; object-fit: cover;">
          <div style="padding: 10px; font-size: 0.8rem; display: flex; flex-direction: column; gap: 4px; flex-grow:1;">
            <strong style="font-size:0.85rem; height: 32px; overflow:hidden;">${item.name}</strong>
            <span style="color:var(--primary); font-weight:700; margin-top:auto;">₹${item.price}</span>
          </div>
        </div>
      `).join('');

      modalContent.innerHTML = `
        <div class="product-detail-grid">
          <div>
            <img src="${p.images[0]}" class="product-detail-image" alt="${p.name}">
            <div style="margin-top: 20px; display: grid; grid-template-columns: 1fr 1fr; gap: 12px; font-size: 0.8rem; border-top:1px solid var(--border); padding-top:16px;">
              <div><strong>Category:</strong> ${p.category.name}</div>
              <div><strong>Rating:</strong> ★ ${p.rating.toFixed(1)}</div>
              <div><strong>Status:</strong> ${p.stock > 0 ? 'In Stock' : 'Out of Stock'}</div>
              <div><strong>Farmer Code:</strong> ${p.farmer._id.substring(18)}</div>
            </div>
          </div>
          
          <div style="display: flex; flex-direction: column; gap: 14px;">
            <div>
              ${p.isOrganic ? `<span class="badge-organic" style="position:static; margin-bottom: 8px; display:inline-block;">Certified Organic</span>` : ''}
              <h2 class="text-h2" style="margin-bottom:4px; font-size: 1.75rem;">${p.name}</h2>
              <a href="javascript:void(0)" onclick="app.showFarmerProfile('${p.farmer._id}')" style="color: var(--primary); font-weight: 600; font-size: 0.85rem;">
                <i data-lucide="map-pin" style="width:14px; vertical-align:middle;"></i> ${p.farmer.user.name} (${p.farmer.village})
              </a>
            </div>
            
            <div class="product-price" style="font-size: 1.5rem;">₹${p.price} <span style="font-size: 1rem;">/ ${p.unit}</span></div>
            
            <p class="text-muted" style="font-size: 0.9rem;">${p.description}</p>
            
            ${p.nutritionInfo ? `
              <div style="background-color: var(--bg); padding: 12px; border-radius: var(--radius-md); font-size: 0.8rem;">
                <strong>Nutrition Info:</strong> ${p.nutritionInfo}
              </div>
            ` : ''}

            <div style="display: flex; gap: 16px; align-items: center; margin-top: auto; padding-top: 16px; border-top: 1px solid var(--border);">
              <div class="quantity-selector">
                <button class="qty-btn" onclick="app.adjustModalQty(-1)">-</button>
                <input type="number" class="qty-input" id="modal-qty" value="1" min="1" max="${p.stock}" readonly>
                <button class="qty-btn" onclick="app.adjustModalQty(1, ${p.stock})">+</button>
              </div>
              <button class="btn btn-primary" style="flex-grow: 1;" onclick="app.addFromModalToCart('${p._id}')">
                Add To Cart <i data-lucide="shopping-cart" style="width:16px;"></i>
              </button>
            </div>
          </div>
        </div>

        <div style="margin-top: 40px; border-top: 1px solid var(--border); padding-top: 24px;">
          <h4 style="font-weight:700; margin-bottom:16px; font-family:var(--font-headings); display:flex; align-items:center; gap:8px;">
            <i data-lucide="sparkles" style="color:var(--primary);"></i> AI Recommended Similar Products
          </h4>
          <div style="display: grid; grid-template-columns: repeat(4, 1fr); gap: 16px;">
            ${suggestionsHtml || '<div class="text-muted" style="grid-column:1/-1;">No recommendations found</div>'}
          </div>
        </div>
      `;
      lucide.createIcons();
    } catch (err) {
      modalContent.innerHTML = `<div style="text-align:center; color: var(--danger);">Failed loading details.</div>`;
    }
  }

  adjustModalQty(change, maxStock = 999) {
    const input = document.getElementById('modal-qty');
    if (!input) return;
    let val = parseInt(input.value, 10) + change;
    if (val < 1) val = 1;
    if (val > maxStock) val = maxStock;
    input.value = val;
  }

  async addFromModalToCart(productId) {
    const qty = parseInt(document.getElementById('modal-qty').value, 10);
    this.hideModal('product-detail-modal');
    await this.addToCart(productId, qty);
  }

  // ============================================
  // FARMER PROFILE DISPLAY & DIRECT CONTACT
  // ============================================
  async showFarmerProfile(farmerId) {
    const modalContent = document.getElementById('farmer-profile-modal-content');
    modalContent.innerHTML = `<div class="skeleton-card" style="height: 300px;"></div>`;
    this.showModal('farmer-profile');

    try {
      const res = await this.apiCall(`/api/farmers/${farmerId}`);
      const f = res.data;

      // Get farmer products
      const prodRes = await this.apiCall(`/api/products?farmer=${farmerId}`);
      const productsHtml = prodRes.data.map(p => `
        <div style="border: 1px solid var(--border); border-radius: var(--radius-md); overflow: hidden; display: flex; align-items: center; padding: 12px; gap: 12px; cursor:pointer;" onclick="app.showProductDetails('${p._id}')">
          <img src="${p.images[0]}" style="width: 50px; height: 50px; object-fit:cover; border-radius:var(--radius-sm);">
          <div>
            <h5 style="font-weight:600; margin-bottom: 2px;">${p.name}</h5>
            <span style="color:var(--primary); font-weight:700; font-size:0.85rem;">₹${p.price}/${p.unit}</span>
          </div>
        </div>
      `).join('');

      // Coordinates for mock Map
      const lat = f.location.coordinates[1];
      const lng = f.location.coordinates[0];

      modalContent.innerHTML = `
        <div style="display: grid; grid-template-columns: 1fr 1.2fr; gap: 40px;">
          <!-- Profile Panel -->
          <div style="display:flex; flex-direction:column; gap:16px; align-items:center; text-align:center;">
            <img src="${f.photo}" style="width:140px; height:140px; border-radius:50%; object-fit:cover; border:4px solid var(--border);">
            <div>
              <h2 class="text-h2" style="margin-bottom:4px; font-size: 1.6rem;">${f.user.name}</h2>
              <span class="story-pill" style="margin-bottom:0;">Approved Farmer</span>
            </div>
            
            <div style="display:grid; grid-template-columns: 1fr 1fr; gap: 12px; width: 100%; border-top:1px solid var(--border); border-bottom:1px solid var(--border); padding: 16px 0; font-size:0.85rem;">
              <div><strong>Village:</strong> ${f.village}</div>
              <div><strong>Experience:</strong> ${f.experience} Yrs</div>
              <div><strong>Farm Size:</strong> ${f.farmSize} Acres</div>
              <div><strong>Organic:</strong> ${f.organicCertified ? 'Yes ✓' : 'No'}</div>
            </div>

            <div style="width:100%; border: 1px solid var(--border); border-radius: var(--radius-md); overflow:hidden; height:160px;">
              <iframe 
                width="100%" 
                height="100%" 
                frameborder="0" 
                scrolling="no" 
                marginheight="0" 
                marginwidth="0" 
                src="https://maps.google.com/maps?q=${lat},${lng}&hl=en&z=12&output=embed"
                style="border:0;"
              ></iframe>
            </div>
            <span style="font-size:0.75rem; color:var(--text-muted);">Farm geolocation coordinates: [${lat.toFixed(4)}, ${lng.toFixed(4)}]</span>
          </div>

          <!-- Catalog / Contact Panel -->
          <div style="display:flex; flex-direction:column; gap:20px;">
            <div>
              <h3 class="text-h3" style="margin-bottom:8px;">Farmer Biography</h3>
              <p class="text-muted" style="font-size:0.9rem;">${f.bio || 'Growing healthy organic seasonal vegetables and millet grains utilizing natural manure. Dedicated to fair trading.'}</p>
            </div>
            
            <div>
              <h3 class="text-h3" style="margin-bottom:12px;">Listed Fresh Crops (${prodRes.data.length})</h3>
              <div style="display:grid; grid-template-columns: 1fr 1fr; gap: 12px; max-height: 200px; overflow-y:auto; padding-right:6px;">
                ${productsHtml || '<div class="text-muted">No products listed by this farmer.</div>'}
              </div>
            </div>

            <div style="background-color:var(--bg); border: 1px solid var(--border); padding: 20px; border-radius:var(--radius-md); margin-top:auto;">
              <h4 style="font-weight:700; margin-bottom:8px;">Contact Farmer</h4>
              <p class="text-muted" style="font-size:0.8rem; margin-bottom: 12px;">Reach out directly to arrange farm visits or query organic practices.</p>
              <div style="display:grid; grid-template-columns:1fr 1fr; gap:10px; font-size:0.85rem;">
                <a href="tel:${f.phone}" class="btn btn-secondary" style="padding: 10px; font-size:0.8rem;"><i data-lucide="phone" style="width:14px;"></i> Call Farmer</a>
                <a href="mailto:${f.user.email}" class="btn btn-secondary" style="padding: 10px; font-size:0.8rem;"><i data-lucide="mail" style="width:14px;"></i> Email Farmer</a>
              </div>
            </div>
          </div>
        </div>
      `;
      lucide.createIcons();
    } catch (err) {
      modalContent.innerHTML = `<div style="text-align:center; color: var(--danger);">Failed loading farmer profile.</div>`;
    }
  }

  // ============================================
  // WISHLIST MANAGEMENT
  // ============================================
  async loadWishlist() {
    if (!this.user || !this.token) return;
    try {
      const res = await this.apiCall('/api/wishlist');
      this.wishlist = (res.data.products || []).map(p => p._id);
    } catch (err) {
      console.error('Error loading wishlist:', err);
    }
  }

  async toggleWishlist(productId, event) {
    if (event) event.stopPropagation();
    if (!this.user || !this.token) {
      this.showToast('Please login to manage your wishlist', 'warning');
      this.showModal('login');
      return;
    }

    const btn = event ? event.currentTarget : null;
    if (!this.wishlist) this.wishlist = [];

    const isAlreadyInWishlist = this.wishlist.includes(productId);

    try {
      if (isAlreadyInWishlist) {
        // Remove from wishlist
        await this.apiCall(`/api/wishlist/${productId}`, {
          method: 'DELETE'
        });
        this.wishlist = this.wishlist.filter(id => id !== productId);
        if (btn) btn.classList.remove('active');
        this.showToast('Removed from wishlist', 'success');
      } else {
        // Add to wishlist
        await this.apiCall('/api/wishlist', {
          method: 'POST',
          body: JSON.stringify({ productId })
        });
        this.wishlist.push(productId);
        if (btn) btn.classList.add('active');
        this.showToast('Added to wishlist', 'success');
      }

      // If we are currently on the wishlist tab of the dashboard, reload the view to reflect changes
      const activeTab = document.querySelector('.dashboard-nav-item.active');
      if (activeTab && activeTab.getAttribute('onclick') && activeTab.getAttribute('onclick').includes('wishlist')) {
        this.setDashboardView('wishlist');
      }
    } catch (err) {
      this.showToast(err.message, 'danger');
    }
  }

  async removeFromWishlist(productId, event) {
    if (event) event.stopPropagation();
    try {
      await this.apiCall(`/api/wishlist/${productId}`, {
        method: 'DELETE'
      });
      if (this.wishlist) {
        this.wishlist = this.wishlist.filter(id => id !== productId);
      }
      this.showToast('Removed from wishlist', 'success');
      
      // If we are currently on the wishlist tab of the dashboard, reload the view to reflect changes
      const activeTab = document.querySelector('.dashboard-nav-item.active');
      if (activeTab && activeTab.getAttribute('onclick') && activeTab.getAttribute('onclick').includes('wishlist')) {
        this.setDashboardView('wishlist');
      }
    } catch (err) {
      this.showToast(err.message, 'danger');
    }
  }

  // ============================================
  // SHOPPING CART MANAGEMENT
  // ============================================
  async loadCart() {
    if (!this.user) return;
    try {
      const res = await this.apiCall('/api/cart');
      this.cart = res.data;
      this.updateCartCount(this.cart.items.reduce((sum, item) => sum + item.quantity, 0));
      this.renderCartDrawer();
    } catch (err) {
      console.error('Failed fetching cart:', err);
    }
  }

  updateCartCount(count) {
    const badge = document.getElementById('cart-count');
    if (badge) {
      badge.innerText = count;
      badge.style.display = count > 0 ? 'flex' : 'none';
    }
  }

  async addToCart(productId, quantity = 1) {
    if (!this.user) {
      this.showToast('Please login to purchase items', 'warning');
      this.showModal('login');
      return;
    }

    try {
      const res = await this.apiCall('/api/cart', {
        method: 'POST',
        body: JSON.stringify({ productId, quantity })
      });
      this.cart = res.data;
      this.updateCartCount(this.cart.items.reduce((sum, item) => sum + item.quantity, 0));
      this.renderCartDrawer();
      this.showToast('Product added to cart', 'success');
    } catch (err) {
      this.showToast(err.message, 'danger');
    }
  }

  async updateCartQty(productId, qty) {
    try {
      const res = await this.apiCall(`/api/cart/${productId}`, {
        method: 'PUT',
        body: JSON.stringify({ quantity: qty })
      });
      this.cart = res.data;
      this.updateCartCount(this.cart.items.reduce((sum, item) => sum + item.quantity, 0));
      this.renderCartDrawer();
    } catch (err) {
      this.showToast(err.message, 'danger');
    }
  }

  async removeCartItem(productId) {
    try {
      const res = await this.apiCall(`/api/cart/${productId}`, {
        method: 'DELETE'
      });
      this.cart = res.data;
      this.updateCartCount(this.cart.items.reduce((sum, item) => sum + item.quantity, 0));
      this.renderCartDrawer();
      this.showToast('Removed from cart', 'success');
    } catch (err) {
      this.showToast(err.message, 'danger');
    }
  }

  renderCartDrawer() {
    const drawerItems = document.getElementById('cart-drawer-items');
    const drawerTotal = document.getElementById('cart-drawer-total');
    
    if (!drawerItems || !drawerTotal) return;

    if (!this.cart || this.cart.items.length === 0) {
      drawerItems.innerHTML = `<div class="text-muted" style="text-align: center; margin-top: 40px;">Your cart is empty.</div>`;
      drawerTotal.innerText = '₹0.00';
      return;
    }

    let subtotal = 0;
    
    drawerItems.innerHTML = this.cart.items.map(item => {
      const p = item.product;
      const cost = p.price * item.quantity;
      subtotal += cost;

      return `
        <div style="display: flex; gap: 16px; align-items: center; border-bottom: 1px solid var(--border); padding-bottom: 16px;">
          <img src="${p.images[0]}" style="width: 60px; height: 60px; object-fit: cover; border-radius: var(--radius-sm); background-color: var(--border);">
          <div style="flex-grow: 1;">
            <h4 style="font-size: 0.95rem; font-weight: 600; line-height: 1.3;">${p.name}</h4>
            <div style="font-size: 0.8rem; color: var(--text-muted); margin: 2px 0 6px 0;">Farmer: ${p.farmer.user.name}</div>
            
            <div style="display: flex; justify-content: space-between; align-items: center;">
              <div class="quantity-selector" style="transform: scale(0.85); transform-origin: left center;">
                <button class="qty-btn" style="padding: 6px 10px;" onclick="app.updateCartQty('${p._id}', ${item.quantity - 1})">-</button>
                <input type="text" class="qty-input" value="${item.quantity}" readonly style="width:30px;">
                <button class="qty-btn" style="padding: 6px 10px;" onclick="app.updateCartQty('${p._id}', ${item.quantity + 1})">+</button>
              </div>
              <strong style="font-size: 0.95rem; color: var(--primary);">₹${cost}</strong>
            </div>
          </div>
          <button class="icon-btn" style="color: var(--danger);" onclick="app.removeCartItem('${p._id}')">
            <i data-lucide="trash-2" style="width: 16px;"></i>
          </button>
        </div>
      `;
    }).join('');

    drawerTotal.innerText = `₹${subtotal.toFixed(2)}`;
    lucide.createIcons();
  }

  startCheckout() {
    if (!this.user || !this.token) {
      this.hideModal('cart-drawer-modal');
      this.showToast('Please login to checkout', 'warning');
      this.showModal('login');
      return;
    }
    this.hideModal('cart-drawer-modal');
    this.showModal('checkout');
    
    // Auto-fill address details if customer addresses exist
    this.apiCall('/api/users/addresses')
      .then(res => {
        if (res.data.length > 0) {
          const def = res.data.find(a => a.isDefault) || res.data[0];
          const form = document.getElementById('checkout-form');
          form.elements['name'].value = def.name;
          form.elements['phone'].value = def.phone;
          form.elements['street'].value = def.street;
          form.elements['city'].value = def.city;
          form.elements['state'].value = def.state;
          form.elements['zipCode'].value = def.zipCode;
        }
      })
      .catch(() => {});
  }

  async submitCheckout(event) {
    event.preventDefault();
    const form = document.getElementById('checkout-form');
    
    const deliveryAddress = {
      name: form.elements['name'].value,
      phone: form.elements['phone'].value,
      street: form.elements['street'].value,
      city: form.elements['city'].value,
      state: form.elements['state'].value,
      zipCode: form.elements['zipCode'].value,
    };
    
    const paymentMethod = form.querySelector('input[name="paymentMethod"]:checked').value;

    try {
      const res = await this.apiCall('/api/orders', {
        method: 'POST',
        body: JSON.stringify({ deliveryAddress, paymentMethod })
      });

      this.hideModal('checkout-modal');

      if (paymentMethod === 'cod') {
        this.showToast('Order placed successfully! Cash on Delivery confirmed.', 'success');
        this.loadCart();
        window.location.hash = '#dashboard';
      } else {
        // Razorpay checkout
        const rzData = res.razorpay;
        const dbOrder = res.data;

        if (rzData.isMock) {
          // Open simulated checkout flow for developers
          this.openMockRazorpayCheckout(rzData, dbOrder);
        } else {
          // Open real Razorpay popup
          const options = {
            key: rzData.key,
            amount: rzData.amount,
            currency: 'INR',
            name: 'FarmDirect',
            description: 'Direct Farm Marketplace Transaction',
            order_id: rzData.id,
            handler: async (response) => {
              try {
                const verifyRes = await this.apiCall('/api/payments/verify', {
                  method: 'POST',
                  body: JSON.stringify({
                    orderId: dbOrder._id,
                    razorpayOrderId: response.razorpay_order_id,
                    razorpayPaymentId: response.razorpay_payment_id,
                    razorpaySignature: response.razorpay_signature,
                  })
                });
                this.showToast('Razorpay payment verified successfully!', 'success');
                this.loadCart();
                window.location.hash = '#dashboard';
              } catch (verifyErr) {
                this.showToast('Payment verification failed.', 'danger');
              }
            },
            prefill: {
              name: this.user.name,
              email: this.user.email,
            },
            theme: {
              color: '#2E7D32',
            },
          };
          const rzp1 = new Razorpay(options);
          rzp1.open();
        }
      }
    } catch (err) {
      this.showToast(err.message, 'danger');
    }
  }

  openMockRazorpayCheckout(rzData, dbOrder) {
    // Inject a simulated Razorpay payment gateway modal
    const mockModal = document.createElement('div');
    mockModal.id = 'mock-rzp-overlay';
    mockModal.className = 'modal-overlay active';
    mockModal.style.zIndex = '300';
    mockModal.innerHTML = `
      <div class="modal-container" style="max-width: 400px; padding: 30px; text-align: center; border: 2px solid var(--primary);">
        <h3 class="text-h3" style="color:var(--primary); margin-bottom: 8px;">Razorpay Simulator</h3>
        <p class="text-muted" style="font-size:0.85rem; margin-bottom: 24px;">Testing payment gateway Integration in developmental sandbox mode.</p>
        
        <div style="background-color:var(--bg); border:1px solid var(--border); padding: 16px; border-radius:var(--radius-md); text-align:left; font-size:0.9rem; margin-bottom: 24px;">
          <div><strong>Order ID:</strong> ${dbOrder.orderId}</div>
          <div><strong>Simulated Cost:</strong> ₹${dbOrder.totalAmount}</div>
          <div style="color:var(--primary); font-weight:700; margin-top:8px;">Simulator Status: ACTIVE</div>
        </div>

        <div style="display:flex; flex-direction:column; gap:12px;">
          <button class="btn btn-primary" onclick="app.submitMockPayment('${dbOrder._id}', '${rzData.id}', true)">Simulate Payment Success</button>
          <button class="btn btn-secondary" onclick="app.submitMockPayment('${dbOrder._id}', '${rzData.id}', false)">Simulate Payment Failure</button>
        </div>
      </div>
    `;
    document.body.appendChild(mockModal);
  }

  async submitMockPayment(orderId, razorpayOrderId, isSuccess) {
    document.getElementById('mock-rzp-overlay').remove();

    if (!isSuccess) {
      this.showToast('Simulated Razorpay transaction failed.', 'danger');
      return;
    }

    try {
      const res = await this.apiCall('/api/payments/verify', {
        method: 'POST',
        body: JSON.stringify({
          orderId,
          razorpayOrderId,
          razorpayPaymentId: `pay_mock_${Date.now()}`,
          razorpaySignature: 'mock_verified_signature_2026',
          isMock: true,
        })
      });
      this.showToast(res.message, 'success');
      this.loadCart();
      window.location.hash = '#dashboard';
    } catch (err) {
      this.showToast(err.message, 'danger');
    }
  }

  // ============================================
  // DASHBOARDS ORCHESTRATION
  // ============================================
  async loadDashboard() {
    const greeting = document.getElementById('dashboard-user-greeting');
    const badge = document.getElementById('dashboard-role-badge');
    const menu = document.getElementById('dashboard-menu');
    const workarea = document.getElementById('dashboard-workarea');

    greeting.innerText = `Welcome, ${this.user.name}`;
    badge.innerText = `Role: ${this.user.role.toUpperCase()} PROFILE`;

    // Render Side Menu based on Role
    let menuHtml = '';
    if (this.user.role === 'customer') {
      menuHtml = `
        <div class="dashboard-nav-item active" onclick="app.setDashboardView('overview')"><i data-lucide="grid"></i> Overview</div>
        <div class="dashboard-nav-item" onclick="app.setDashboardView('orders')"><i data-lucide="package"></i> My Orders</div>
        <div class="dashboard-nav-item" onclick="app.setDashboardView('wishlist')"><i data-lucide="heart"></i> Wishlist</div>
        <div class="dashboard-nav-item" onclick="app.setDashboardView('addresses')"><i data-lucide="map-pin"></i> Addresses</div>
        <div class="dashboard-nav-item" onclick="app.setDashboardView('notifications')"><i data-lucide="bell"></i> Notifications</div>
        <div class="dashboard-nav-item" onclick="app.setDashboardView('settings')"><i data-lucide="settings"></i> Profile Settings</div>
      `;
    } else if (this.user.role === 'farmer') {
      menuHtml = `
        <div class="dashboard-nav-item active" onclick="app.setDashboardView('farmer-overview')"><i data-lucide="grid"></i> Analytics</div>
        <div class="dashboard-nav-item" onclick="app.setDashboardView('farmer-products')"><i data-lucide="sprout"></i> My Products</div>
        <div class="dashboard-nav-item" onclick="app.setDashboardView('farmer-orders')"><i data-lucide="shopping-bag"></i> Received Orders</div>
        <div class="dashboard-nav-item" onclick="app.setDashboardView('notifications')"><i data-lucide="bell"></i> Notifications</div>
        <div class="dashboard-nav-item" onclick="app.setDashboardView('farmer-settings')"><i data-lucide="settings"></i> Farm Settings</div>
      `;
    } else if (this.user.role === 'admin') {
      menuHtml = `
        <div class="dashboard-nav-item active" onclick="app.setDashboardView('admin-overview')"><i data-lucide="shield"></i> Admin Analytics</div>
        <div class="dashboard-nav-item" onclick="app.setDashboardView('admin-farmers')"><i data-lucide="users"></i> Farmers Directory</div>
        <div class="dashboard-nav-item" onclick="app.setDashboardView('admin-orders')"><i data-lucide="package"></i> All Orders</div>
        <div class="dashboard-nav-item" onclick="app.setDashboardView('admin-categories')"><i data-lucide="layers"></i> Categories Seeding</div>
      `;
    }

    menu.innerHTML = menuHtml;
    lucide.createIcons();

    // Default load initial dashboard workarea view
    const defaultView = this.user.role === 'farmer' ? 'farmer-overview' : this.user.role === 'admin' ? 'admin-overview' : 'overview';
    this.setDashboardView(defaultView);
  }

  setDashboardView(viewKey) {
    // Set active link in side menu
    document.querySelectorAll('.dashboard-nav-item').forEach(item => {
      item.classList.remove('active');
      if (item.getAttribute('onclick').includes(viewKey)) {
        item.classList.add('active');
      }
    });

    const workarea = document.getElementById('dashboard-workarea');
    workarea.innerHTML = `<div class="skeleton" style="height: 300px;"></div>`;

    this.apiCall('/api/dashboard')
      .then(res => {
        this.renderDashboardWorkarea(viewKey, res, workarea);
      })
      .catch(err => {
        workarea.innerHTML = `<div class="text-danger">Failed to load dashboard metrics. Check console logs.</div>`;
      });
  }

  renderDashboardWorkarea(viewKey, dbData, container) {
    if (viewKey === 'overview') {
      // CUSTOMER OVERVIEW
      const metrics = dbData.metrics;
      container.innerHTML = `
        <h3 class="text-h3" style="margin-bottom:24px;">Account Overview</h3>
        <div class="stats-grid">
          <div class="stat-card">
            <div class="text-muted">Total Orders Placed</div>
            <div class="stat-number">${metrics.ordersCount}</div>
          </div>
          <div class="stat-card">
            <div class="text-muted">Saved in Wishlist</div>
            <div class="stat-number">${metrics.wishlistCount}</div>
          </div>
          <div class="stat-card">
            <div class="text-muted">Verified Spent</div>
            <div class="stat-number">₹${metrics.totalSpent}</div>
          </div>
        </div>

        <h4 style="font-weight:700; margin-bottom:16px; font-family:var(--font-headings);">Recent Orders</h4>
        <div style="overflow-x:auto;">
          <table style="width:100%; border-collapse:collapse; text-align:left; font-size:0.9rem;">
            <thead>
              <tr style="border-bottom: 2px solid var(--border); padding-bottom:8px;">
                <th style="padding:12px 6px;">Order ID</th>
                <th>Date</th>
                <th>Total Cost</th>
                <th>Status</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              ${dbData.latestOrders.map(o => `
                <tr style="border-bottom:1px solid var(--border);">
                  <td style="padding:14px 6px; font-weight:600;">${o.orderId}</td>
                  <td>${new Date(o.createdAt).toLocaleDateString()}</td>
                  <td style="color:var(--primary); font-weight:700;">₹${o.totalAmount}</td>
                  <td><span style="background-color:${o.status === 'delivered' ? 'rgba(67,160,71,0.1)' : 'rgba(249,168,37,0.1)'}; color:${o.status === 'delivered' ? 'var(--success)' : 'var(--warning)'}; padding:4px 10px; border-radius:50px; font-size:0.8rem; font-weight:600;">${o.status.toUpperCase()}</span></td>
                  <td><button class="btn btn-secondary" style="padding: 6px 12px; font-size: 0.8rem;" onclick="app.trackOrderTimeline('${o._id}')">Track</button></td>
                </tr>
              `).join('') || `<tr><td colspan="5" class="text-muted" style="text-align:center; padding:20px;">No recent orders. <a href="#marketplace" style="color:var(--primary);font-weight:600;">Start Shopping!</a></td></tr>`}
            </tbody>
          </table>
        </div>
      `;
    } else if (viewKey === 'orders') {
      // CUSTOMER ORDERS LISTING
      this.apiCall('/api/orders/my-orders')
        .then(res => {
          container.innerHTML = `
            <h3 class="text-h3" style="margin-bottom:24px;">Order History</h3>
            <div style="display:flex; flex-direction:column; gap:20px;">
              ${res.data.map(o => `
                <div style="border:1px solid var(--border); border-radius:var(--radius-md); padding:20px;">
                  <div style="display:flex; justify-content:space-between; flex-wrap:wrap; gap:10px; margin-bottom:16px; border-bottom:1px solid var(--border); padding-bottom:12px;">
                    <div>
                      <strong style="font-size:1.05rem;">Order: ${o.orderId}</strong>
                      <div class="text-muted" style="font-size:0.8rem; margin-top:2px;">Placed on: ${new Date(o.createdAt).toLocaleString()}</div>
                    </div>
                    <div style="text-align:right;">
                      <span style="background-color:rgba(46,125,50,0.05); color:var(--primary); padding:4px 12px; border-radius:50px; font-size:0.8rem; font-weight:700; text-transform:uppercase;">${o.status}</span>
                    </div>
                  </div>
                  <div style="display:flex; flex-direction:column; gap:12px; margin-bottom:16px;">
                    ${o.products.map(item => {
                      const prodName = item.product ? item.product.name : 'Unknown Crop (Deleted)';
                      const prodUnit = item.product ? item.product.unit : 'unit';
                      return `
                        <div style="display:flex; justify-content:space-between; align-items:center; font-size:0.9rem;">
                          <div>
                            <strong>${prodName}</strong> 
                            <span class="text-muted">x ${item.quantity} ${prodUnit}s</span>
                          </div>
                          <strong>₹${item.price * item.quantity}</strong>
                        </div>
                      `;
                    }).join('')}
                  </div>
                  <div style="display:flex; justify-content:space-between; align-items:center; border-top:1px solid var(--border); padding-top:12px; font-size:0.95rem;">
                    <div><strong>Payment Method:</strong> ${o.paymentMethod.toUpperCase()} (${o.paymentStatus.toUpperCase()})</div>
                    <div style="font-size:1.1rem;">Total: <strong style="color:var(--primary);">₹${o.totalAmount}</strong></div>
                  </div>
                  <div style="display:flex; justify-content:flex-end; gap:10px; margin-top:16px;">
                    <button class="btn btn-secondary" style="padding:8px 16px; font-size:0.8rem;" onclick="app.trackOrderTimeline('${o._id}')">Track Delivery Timeline</button>
                    ${o.status === 'delivered' && o.products[0] && o.products[0].product ? `<button class="btn btn-primary" style="padding:8px 16px; font-size:0.8rem;" onclick="app.showReviewForm('${o.products[0].product._id}')">Review Items</button>` : ''}
                  </div>
                </div>
              `).join('') || `<div class="text-muted" style="text-align:center;">No orders placed yet.</div>`}
            </div>
          `;
          lucide.createIcons();
        });
    } else if (viewKey === 'wishlist') {
      // CUSTOMER WISHLIST LISTING
      this.apiCall('/api/wishlist')
        .then(res => {
          const products = res.data.products || [];
          container.innerHTML = `
            <h3 class="text-h3" style="margin-bottom:24px;">My Wishlist</h3>
            <div style="display:grid; grid-template-columns: repeat(auto-fill, minmax(280px, 1fr)); gap: 20px;">
              ${products.map(p => {
                if (!p) return '';
                const images = p.images && p.images.length > 0 ? p.images : ['https://images.unsplash.com/photo-1610348725511-8238257078a1?auto=format&fit=crop&w=300&q=80'];
                const farmerName = p.farmer && p.farmer.user ? p.farmer.user.name : 'Unknown Farmer';
                const farmerId = p.farmer ? p.farmer._id : '';
                return `
                  <div class="product-card" style="border: 1px solid var(--border); border-radius: var(--radius-md); overflow: hidden; display: flex; flex-direction: column;">
                    <div class="product-image-wrapper" style="position: relative; height: 180px;">
                      <img src="${images[0]}" class="product-img" alt="${p.name}" style="width: 100%; height: 100%; object-fit: cover;">
                      ${p.isOrganic ? `<span class="badge-organic">Organic</span>` : ''}
                    </div>
                    <div class="product-details-body" style="padding: 16px; flex-grow: 1;">
                      ${farmerId ? `<a href="javascript:void(0)" onclick="app.showFarmerProfile('${farmerId}')" class="product-farmer-link">${farmerName}</a>` : `<span class="product-farmer-link">${farmerName}</span>`}
                      <h4 class="product-title" style="font-size: 1.05rem; font-weight: 600; margin-bottom: 8px; margin-top: 4px;">${p.name}</h4>
                      <div class="product-price-row" style="margin-top: 12px; display: flex; justify-content: space-between; align-items: center;">
                        <div class="product-price" style="font-weight:700; color:var(--primary);">₹${p.price} <span style="font-size:0.8rem; font-weight:400; color:var(--text-muted);">/ ${p.unit}</span></div>
                      </div>
                    </div>
                    <div style="display: flex; gap: 8px; padding: 0 16px 16px 16px;">
                      <button class="btn btn-secondary" style="flex: 1; padding: 8px; font-size: 0.8rem;" onclick="app.showProductDetails('${p._id}')">View Crop</button>
                      <button class="btn btn-danger" style="padding: 8px 12px; font-size: 0.8rem; background-color: var(--danger); color: #fff; border: none; border-radius: var(--radius-md); cursor: pointer;" onclick="app.removeFromWishlist('${p._id}', event)">
                        <i data-lucide="trash-2" style="width:16px; height:16px;"></i>
                      </button>
                    </div>
                  </div>
                `;
              }).join('') || `<div class="text-muted" style="grid-column: 1/-1; text-align: center; padding: 40px 0;">Your wishlist is empty. <a href="#marketplace" style="color:var(--primary); font-weight:600;">Explore Marketplace</a></div>`}
            </div>
          `;
          lucide.createIcons();
        });
    } else if (viewKey === 'addresses') {
      // CUSTOMER ADDRESS LISTING
      this.apiCall('/api/users/addresses')
        .then(res => {
          container.innerHTML = `
            <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:24px;">
              <h3 class="text-h3">Manage Delivery Addresses</h3>
              <button class="btn btn-primary" style="padding: 8px 16px; font-size:0.85rem;" onclick="app.showAddAddressForm()">Add New Address</button>
            </div>
            
            <div style="display:grid; grid-template-columns:1fr 1fr; gap:20px;" id="addresses-cards-grid">
              ${res.data.map(a => `
                <div style="border:1px solid var(--border); border-radius:var(--radius-md); padding:20px; position:relative; background-color:${a.isDefault ? 'rgba(46,125,50,0.02)' : 'var(--surface)'}; border-color:${a.isDefault ? 'var(--primary)' : 'var(--border)'};">
                  ${a.isDefault ? `<span style="background-color:var(--primary); color:#fff; font-size:0.7rem; font-weight:700; padding:2px 8px; border-radius:50px; position:absolute; top:12px; right:12px;">DEFAULT</span>` : ''}
                  <h4 style="font-weight:600; margin-bottom:8px;">${a.name}</h4>
                  <p class="text-muted" style="font-size:0.9rem; line-height:1.5; margin-bottom:12px;">
                    ${a.street}, ${a.city}, ${a.state} - ${a.zipCode}, ${a.country}
                  </p>
                  <div style="font-size:0.85rem; font-weight:500;">Phone: ${a.phone}</div>
                  <button class="icon-btn" style="color:var(--danger); position:absolute; bottom:12px; right:12px;" onclick="app.deleteAddress('${a._id}')">
                    <i data-lucide="trash-2" style="width:16px;"></i>
                  </button>
                </div>
              `).join('') || `<div class="text-muted" style="grid-column:1/-1;">No delivery addresses saved.</div>`}
            </div>
          `;
          lucide.createIcons();
        });
    } else if (viewKey === 'notifications') {
      // CUSTOMER/FARMER NOTIFICATIONS LIST
      this.apiCall('/api/users/notifications')
        .then(res => {
          container.innerHTML = `
            <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:24px;">
              <h3 class="text-h3">In-app Alerts & Notifications</h3>
              <button class="btn btn-secondary" style="padding: 8px 16px; font-size:0.85rem;" onclick="app.markNotificationsRead()">Mark all as read</button>
            </div>
            <div style="display:flex; flex-direction:column; gap:12px;">
              ${res.data.map(n => `
                <div style="background-color:${n.read ? 'var(--surface)' : 'rgba(46,125,50,0.03)'}; border:1px solid var(--border); padding:16px; border-radius:var(--radius-md); display:flex; gap:16px; align-items:start; border-left:4px solid ${n.read ? 'var(--border)' : 'var(--primary)'};">
                  <div style="background-color:rgba(46,125,50,0.05); color:var(--primary); padding:8px; border-radius:50%; display:flex; align-items:center;">
                    <i data-lucide="${n.type === 'order' ? 'shopping-cart' : n.type === 'shipping' ? 'truck' : 'bell'}" style="width:18px;"></i>
                  </div>
                  <div>
                    <h4 style="font-weight:600; font-size:0.95rem; margin-bottom:4px;">${n.title}</h4>
                    <p class="text-muted" style="font-size:0.85rem; line-height:1.4;">${n.message}</p>
                    <span style="font-size:0.75rem; color:var(--text-muted); display:block; margin-top:6px;">${new Date(n.createdAt).toLocaleString()}</span>
                  </div>
                </div>
              `).join('') || `<div class="text-muted" style="text-align:center;">No notifications yet.</div>`}
            </div>
          `;
          lucide.createIcons();
        });
    } else if (viewKey === 'settings') {
      // CUSTOMER/FARMER PROFILE EDIT
      container.innerHTML = `
        <h3 class="text-h3" style="margin-bottom:24px;">Profile Settings</h3>
        <form onsubmit="app.submitProfileSettings(event)" style="max-width:440px;">
          <div style="display:flex; flex-direction:column; gap:16px;">
            <div>
              <label style="font-size:0.85rem; font-weight:600; display:block; margin-bottom:6px;">Full Name</label>
              <input type="text" class="input-field" id="settings-name" value="${this.user.name}" required>
            </div>
            <div>
              <label style="font-size:0.85rem; font-weight:600; display:block; margin-bottom:6px;">Email Address</label>
              <input type="email" class="input-field" id="settings-email" value="${this.user.email}" required>
            </div>
            <button type="submit" class="btn btn-primary" style="width:fit-content; margin-top:8px;">Save Settings</button>
          </div>
        </form>
      `;
    } else if (viewKey === 'farmer-overview') {
      // FARMER DASHBOARD METRICS
      const metrics = dbData.metrics;
      container.innerHTML = `
        <h3 class="text-h3" style="margin-bottom:24px;">Farm Analytics</h3>
        
        <div class="stats-grid">
          <div class="stat-card">
            <div class="text-muted">Total Earnings</div>
            <div class="stat-number">₹${metrics.totalRevenue}</div>
          </div>
          <div class="stat-card">
            <div class="text-muted">Total Crops Listed</div>
            <div class="stat-number">${metrics.productsCount}</div>
          </div>
          <div class="stat-card">
            <div class="text-muted">Crops Sold (Qty)</div>
            <div class="stat-number">${metrics.itemsSold}</div>
          </div>
          <div class="stat-card">
            <div class="text-muted">Pending Orders</div>
            <div class="stat-number">${metrics.pendingOrders}</div>
          </div>
        </div>

        <div style="display:grid; grid-template-columns:1.2fr 0.8fr; gap:32px;">
          <div>
            <h4 style="font-weight:700; margin-bottom:16px; font-family:var(--font-headings);">Recent Customer Ratings</h4>
            <div style="display:flex; flex-direction:column; gap:12px;">
              ${dbData.latestReviews.map(r => `
                <div style="border:1px solid var(--border); border-radius:var(--radius-md); padding:16px; font-size:0.85rem;">
                  <div style="display:flex; justify-content:space-between; margin-bottom:6px;">
                    <strong>${r.user.name} - <span style="color:var(--primary);">${r.product.name}</span></strong>
                    <span style="color:var(--warning);">★ ${r.rating}</span>
                  </div>
                  <p class="text-muted" style="line-height:1.4;">"${r.comment}"</p>
                </div>
              `).join('') || `<div class="text-muted">No ratings received yet.</div>`}
            </div>
          </div>
          
          <div>
            <h4 style="font-weight:700; margin-bottom:16px; font-family:var(--font-headings);">Stock Warnings</h4>
            <div style="display:flex; flex-direction:column; gap:10px;">
              ${dbData.lowStockProducts.map(p => `
                <div style="background-color:rgba(211,47,47,0.04); border:1px solid rgba(211,47,47,0.1); border-radius:var(--radius-sm); padding:12px; display:flex; justify-content:space-between; align-items:center; font-size:0.85rem;">
                  <span><strong>${p.name}</strong></span>
                  <span style="color:var(--danger); font-weight:700;">Stock: ${p.stock} left</span>
                </div>
              `).join('') || `<div class="text-muted" style="font-size:0.85rem; color:var(--success);">All products have healthy stock levels.</div>`}
            </div>
          </div>
        </div>
      `;
    } else if (viewKey === 'farmer-products') {
      // FARMER PRODUCTS CRUD
      this.apiCall('/api/products')
        .then(res => {
          // Filter products for this farmer
          const farmerId = dbData.metrics.productsCount > 0 ? 'owner' : '';
          const list = res.data.filter(p => p.farmer.user._id === this.user.id);
          
          container.innerHTML = `
            <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:24px;">
              <h3 class="text-h3">My Products Catalog</h3>
              <button class="btn btn-primary" style="padding: 8px 16px; font-size:0.85rem;" onclick="app.showAddProductForm()">Add New Product</button>
            </div>
            
            <div style="display:grid; grid-template-columns:1fr 1fr; gap:20px;">
              ${list.map(p => `
                <div style="border:1px solid var(--border); border-radius:var(--radius-md); padding:16px; display:flex; gap:16px; align-items:center; position:relative;">
                  <img src="${p.images[0]}" style="width:80px; height:80px; object-fit:cover; border-radius:var(--radius-sm); background-color:var(--border);">
                  <div style="flex-grow:1;">
                    <h4 style="font-weight:600; font-size:1.05rem;">${p.name}</h4>
                    <span style="font-size:0.85rem; color:var(--primary); font-weight:700; display:block; margin:2px 0 6px 0;">₹${p.price} / ${p.unit}</span>
                    <div style="font-size:0.8rem; color:var(--text-muted);">Stock available: ${p.stock} ${p.unit}s</div>
                  </div>
                  <div style="display:flex; flex-direction:column; gap:6px; position:absolute; right:16px; top:16px;">
                    <button class="icon-btn" onclick="app.showEditProductForm('${p._id}')"><i data-lucide="edit-3" style="width:16px; color:var(--primary);"></i></button>
                    <button class="icon-btn" onclick="app.deleteFarmerProduct('${p._id}')"><i data-lucide="trash-2" style="width:16px; color:var(--danger);"></i></button>
                  </div>
                </div>
              `).join('') || `<div class="text-muted" style="grid-column:1/-1;">No products created yet. <a href="javascript:void(0)" onclick="app.showAddProductForm()" style="color:var(--primary);font-weight:600;">Click here to list a crop!</a></div>`}
            </div>
          `;
          lucide.createIcons();
        });
    } else if (viewKey === 'farmer-orders') {
      // FARMER RECEIVED ORDERS
      this.apiCall('/api/orders/farmer-orders')
        .then(res => {
          container.innerHTML = `
            <h3 class="text-h3" style="margin-bottom:24px;">Received Purchases</h3>
            <div style="display:flex; flex-direction:column; gap:20px;">
              ${res.data.map(o => `
                <div style="border:1px solid var(--border); border-radius:var(--radius-md); padding:20px;">
                  <div style="display:flex; justify-content:space-between; border-bottom:1px solid var(--border); padding-bottom:12px; margin-bottom:12px; flex-wrap:wrap; gap:10px;">
                    <div>
                      <strong style="font-size:1.05rem;">Order: ${o.orderId}</strong>
                      <div class="text-muted" style="font-size:0.8rem;">Placed by: ${o.customer.name} (${o.customer.email})</div>
                    </div>
                    <div>
                      <select class="input-field" style="padding:6px 12px; font-size:0.85rem;" onchange="app.updateFarmerOrderStatus('${o._id}', this.value)">
                        <option value="pending" ${o.status === 'pending' ? 'selected' : ''}>Pending Verification</option>
                        <option value="accepted" ${o.status === 'accepted' ? 'selected' : ''}>Accepted</option>
                        <option value="packed" ${o.status === 'packed' ? 'selected' : ''}>Packed</option>
                        <option value="shipped" ${o.status === 'shipped' ? 'selected' : ''}>Shipped</option>
                        <option value="delivered" ${o.status === 'delivered' ? 'selected' : ''}>Delivered</option>
                        <option value="cancelled" ${o.status === 'cancelled' ? 'selected' : ''}>Cancelled</option>
                      </select>
                    </div>
                  </div>

                  <div style="display:flex; flex-direction:column; gap:10px; margin-bottom:16px;">
                    ${o.products.map(item => {
                      const prodName = item.product ? item.product.name : 'Unknown Crop (Deleted)';
                      const prodUnit = item.product ? item.product.unit : 'unit';
                      return `
                        <div style="display:flex; justify-content:space-between; font-size:0.9rem;">
                          <span>${prodName} <strong>x ${item.quantity} ${prodUnit}s</strong></span>
                          <strong>₹${item.price * item.quantity}</strong>
                        </div>
                      `;
                    }).join('')}
                  </div>

                  <div style="background-color:var(--bg); border:1px solid var(--border); padding:12px; border-radius:var(--radius-sm); font-size:0.85rem; line-height:1.4;">
                    <strong>Delivery Location:</strong> ${o.deliveryAddress.street}, ${o.deliveryAddress.city}, ${o.deliveryAddress.state} - ${o.deliveryAddress.zipCode}
                    <div style="margin-top:4px;"><strong>Contact Phone:</strong> ${o.deliveryAddress.phone}</div>
                  </div>
                </div>
              `).join('') || `<div class="text-muted" style="text-align:center;">No received orders.</div>`}
            </div>
          `;
          lucide.createIcons();
        });
    } else if (viewKey === 'farmer-settings') {
      // FARMER PROFILE CONFIG
      this.apiCall('/api/auth/me')
        .then(res => {
          const profile = res.farmerProfile || {};
          
          container.innerHTML = `
            <h3 class="text-h3" style="margin-bottom:24px;">Farm details Settings</h3>
            <form onsubmit="app.submitFarmerProfileSettings(event)" style="max-width:540px;" enctype="multipart/form-data">
              <div style="display:flex; flex-direction:column; gap:16px;">
                <div style="display:grid; grid-template-columns:1fr 1fr; gap:16px;">
                  <div>
                    <label style="font-size:0.85rem; font-weight:600; display:block; margin-bottom:6px;">Village Name</label>
                    <input type="text" class="input-field" id="farm-settings-village" value="${profile.village || ''}" required>
                  </div>
                  <div>
                    <label style="font-size:0.85rem; font-weight:600; display:block; margin-bottom:6px;">Contact Phone</label>
                    <input type="tel" class="input-field" id="farm-settings-phone" value="${profile.phone || ''}" required>
                  </div>
                </div>

                <div style="display:grid; grid-template-columns:1fr 1fr; gap:16px;">
                  <div>
                    <label style="font-size:0.85rem; font-weight:600; display:block; margin-bottom:6px;">Farming Experience (Years)</label>
                    <input type="number" class="input-field" id="farm-settings-exp" value="${profile.experience || 0}" required>
                  </div>
                  <div>
                    <label style="font-size:0.85rem; font-weight:600; display:block; margin-bottom:6px;">Farm Size (Acres)</label>
                    <input type="number" class="input-field" id="farm-settings-size" value="${profile.farmSize || 0}" required>
                  </div>
                </div>

                <div>
                  <label style="font-size:0.85rem; font-weight:600; display:block; margin-bottom:6px;">Farm Street Address</label>
                  <input type="text" class="input-field" id="farm-settings-address" value="${profile.address || ''}" required>
                </div>

                <div>
                  <label style="font-size:0.85rem; font-weight:600; display:block; margin-bottom:6px;">Profile Photo (Image File)</label>
                  <input type="file" id="farm-settings-photo" accept="image/*" class="input-field" style="padding:8px;">
                </div>

                <div>
                  <label style="font-size:0.85rem; font-weight:600; display:block; margin-bottom:6px;">Farmer Bio</label>
                  <textarea class="input-field" id="farm-settings-bio" rows="3">${profile.bio || ''}</textarea>
                </div>

                <button type="submit" class="btn btn-primary" style="width:fit-content; margin-top:8px;">Save Farm details</button>
              </div>
            </form>
          `;
        });
    } else if (viewKey === 'admin-overview') {
      // ADMIN PANEL OVERVIEW
      const metrics = dbData.metrics;
      container.innerHTML = `
        <h3 class="text-h3" style="margin-bottom:24px;">Global System Analytics</h3>
        
        <div class="stats-grid">
          <div class="stat-card">
            <div class="text-muted">Total Direct Income</div>
            <div class="stat-number">₹${metrics.totalRevenue}</div>
          </div>
          <div class="stat-card">
            <div class="text-muted">Customers Registered</div>
            <div class="stat-number">${metrics.customersCount}</div>
          </div>
          <div class="stat-card">
            <div class="text-muted">Farmers Onboarded</div>
            <div class="stat-number">${metrics.farmersCount}</div>
          </div>
          <div class="stat-card">
            <div class="text-muted">Marketplace Products</div>
            <div class="stat-number">${metrics.productsCount}</div>
          </div>
        </div>

        <div style="display:grid; grid-template-columns:1.2fr 0.8fr; gap:32px;">
          <div>
            <h4 style="font-weight:700; margin-bottom:16px; font-family:var(--font-headings);">System Transaction Orders</h4>
            <div style="overflow-x:auto;">
              <table style="width:100%; border-collapse:collapse; text-align:left; font-size:0.85rem;">
                <thead>
                  <tr style="border-bottom: 2px solid var(--border);">
                    <th style="padding:10px 4px;">Order ID</th>
                    <th>Customer</th>
                    <th>Price</th>
                    <th>Payment Status</th>
                  </tr>
                </thead>
                <tbody>
                  ${dbData.latestOrders.map(o => `
                    <tr style="border-bottom:1px solid var(--border);">
                      <td style="padding:10px 4px; font-weight:600;">${o.orderId}</td>
                      <td>${o.customer.name}</td>
                      <td style="font-weight:700; color:var(--primary);">₹${o.totalAmount}</td>
                      <td>${o.paymentStatus}</td>
                    </tr>
                  `).join('')}
                </tbody>
              </table>
            </div>
          </div>

          <div>
            <h4 style="font-weight:700; margin-bottom:16px; font-family:var(--font-headings);">Demand-based Top Sales</h4>
            <div style="display:flex; flex-direction:column; gap:10px;">
              ${dbData.topSelling.map(p => `
                <div style="border:1px solid var(--border); border-radius:var(--radius-sm); padding:10px; display:flex; align-items:center; gap:10px; font-size:0.85rem;">
                  <img src="${p._id.images[0]}" style="width:36px; height:36px; object-fit:cover; border-radius:4px;">
                  <div style="flex-grow:1;">
                    <strong style="display:block; max-height:18px; overflow:hidden;">${p._id.name}</strong>
                    <span style="font-size:0.75rem; color:var(--text-muted);">Sold quantity: ${p.soldQty} ${p._id.unit}s</span>
                  </div>
                  <div style="color:var(--primary); font-weight:700;">₹${p.revenue}</div>
                </div>
              `).join('') || `<div class="text-muted">No transactions registered.</div>`}
            </div>
          </div>
        </div>
      `;
    } else if (viewKey === 'admin-categories') {
      // ADMIN SEEDING PANEL
      container.innerHTML = `
        <h3 class="text-h3" style="margin-bottom:16px;">Seed / Configure Categories</h3>
        <p class="text-muted" style="margin-bottom:24px;">Verify global categories. You can force seed categories dynamically if empty.</p>
        
        <div style="background-color:var(--bg); border:1px solid var(--border); padding:20px; border-radius:var(--radius-md); max-width:480px;">
          <h4 style="font-weight:600; margin-bottom:8px;">Database Auto-seeding</h4>
          <p class="text-muted" style="font-size:0.85rem; margin-bottom:16px;">Our backend includes automated triggers. But you can execute manually here to reset defaults.</p>
          <button class="btn btn-primary" onclick="app.executeCategoriesSeeder()">Reset & Seed Categories</button>
        </div>
      `;
    }
  }

  // ============================================
  // ADDRESS / PROFILE MANAGEMENT (PUT/POST/DELETE)
  // ============================================
  showAddAddressForm() {
    // Inject address input forms
    const grid = document.getElementById('addresses-cards-grid');
    const form = document.createElement('div');
    form.style.cssText = `
      border: 1px dashed var(--primary);
      border-radius: var(--radius-md);
      padding: 20px;
      grid-column: 1/-1;
    `;
    form.innerHTML = `
      <h4 style="font-weight:700; margin-bottom:16px; color:var(--primary);">Add New Address</h4>
      <form onsubmit="app.submitNewAddress(event)">
        <div style="display:grid; grid-template-columns:1fr 1fr; gap:12px; margin-bottom:12px;">
          <input type="text" class="input-field" placeholder="Contact Name" name="name" required style="background:var(--surface);">
          <input type="tel" class="input-field" placeholder="Contact Phone" name="phone" required style="background:var(--surface);">
        </div>
        <input type="text" class="input-field" placeholder="Street Location details" name="street" required style="background:var(--surface); margin-bottom:12px;">
        <div style="display:grid; grid-template-columns:1fr 1fr 1fr; gap:12px; margin-bottom:12px;">
          <input type="text" class="input-field" placeholder="City" name="city" required style="background:var(--surface);">
          <input type="text" class="input-field" placeholder="State" name="state" required style="background:var(--surface);">
          <input type="text" class="input-field" placeholder="Zip Code" name="zipCode" required style="background:var(--surface);">
        </div>
        <div style="display:flex; justify-content:space-between; align-items:center;">
          <label style="display:flex; align-items:center; gap:8px; font-size:0.85rem; font-weight:600; cursor:pointer;">
            <input type="checkbox" name="isDefault" style="accent-color:var(--primary);"> Set Default Location
          </label>
          <div style="display:flex; gap:8px;">
            <button type="button" class="btn btn-secondary" style="padding:6px 12px; font-size:0.8rem;" onclick="app.setDashboardView('addresses')">Cancel</button>
            <button type="submit" class="btn btn-primary" style="padding:6px 12px; font-size:0.8rem;">Save Address</button>
          </div>
        </div>
      </form>
    `;
    grid.appendChild(form);
  }

  async submitNewAddress(event) {
    event.preventDefault();
    const form = event.target;
    
    const body = {
      name: form.elements['name'].value,
      phone: form.elements['phone'].value,
      street: form.elements['street'].value,
      city: form.elements['city'].value,
      state: form.elements['state'].value,
      zipCode: form.elements['zipCode'].value,
      isDefault: form.elements['isDefault'].checked,
    };

    try {
      await this.apiCall('/api/users/addresses', {
        method: 'POST',
        body: JSON.stringify(body)
      });
      this.showToast('Address added successfully', 'success');
      this.setDashboardView('addresses');
    } catch (err) {
      this.showToast(err.message, 'danger');
    }
  }

  async deleteAddress(addressId) {
    if (!confirm('Are you sure you want to remove this delivery address?')) return;
    try {
      await this.apiCall(`/api/users/addresses/${addressId}`, {
        method: 'DELETE'
      });
      this.showToast('Address deleted', 'success');
      this.setDashboardView('addresses');
    } catch (err) {
      this.showToast(err.message, 'danger');
    }
  }

  async markNotificationsRead() {
    try {
      await this.apiCall('/api/users/notifications/read', { method: 'PUT' });
      this.showToast('All notifications marked as read', 'success');
      this.setDashboardView('notifications');
    } catch (err) {
      this.showToast(err.message, 'danger');
    }
  }

  async submitProfileSettings(event) {
    event.preventDefault();
    const name = document.getElementById('settings-name').value;
    const email = document.getElementById('settings-email').value;

    try {
      const res = await this.apiCall('/api/users/profile', {
        method: 'PUT',
        body: JSON.stringify({ name, email })
      });
      
      // Update local storage
      this.user.name = res.data.name;
      this.user.email = res.data.email;
      localStorage.setItem('fd_user', JSON.stringify(this.user));
      
      this.showToast('Profile settings saved successfully', 'success');
      this.checkAuthState();
      this.setDashboardView('settings');
    } catch (err) {
      this.showToast(err.message, 'danger');
    }
  }

  // ============================================
  // FARMER PRODUCT CRUD FORMS
  // ============================================
  async showAddProductForm() {
    const workarea = document.getElementById('dashboard-workarea');
    
    // Fetch categories
    const catRes = await this.apiCall('/api/categories');
    
    workarea.innerHTML = `
      <h3 class="text-h3" style="margin-bottom:24px;">List Fresh Crop / Product</h3>
      <form onsubmit="app.submitNewProduct(event)" enctype="multipart/form-data" style="max-width:540px;">
        <div style="display:flex; flex-direction:column; gap:16px;">
          <div>
            <label style="font-size:0.85rem; font-weight:600; display:block; margin-bottom:6px;">Product Name</label>
            <input type="text" class="input-field" placeholder="e.g. Organic Carrots, Wild Honey" id="prod-name" required>
          </div>

          <div style="display:grid; grid-template-columns:1fr 1fr; gap:16px;">
            <div>
              <label style="font-size:0.85rem; font-weight:600; display:block; margin-bottom:6px;">Category</label>
              <select class="input-field" id="prod-cat" required>
                ${catRes.data.map(c => `<option value="${c._id}">${c.name}</option>`).join('')}
              </select>
            </div>
            <div>
              <label style="font-size:0.85rem; font-weight:600; display:block; margin-bottom:6px;">Stock Unit type</label>
              <input type="text" class="input-field" placeholder="e.g. kg, Piece, Dozen" id="prod-unit" required>
            </div>
          </div>

          <div style="display:grid; grid-template-columns:1fr 1fr; gap:16px;">
            <div>
              <label style="font-size:0.85rem; font-weight:600; display:block; margin-bottom:6px;">Price per Unit (₹)</label>
              <input type="number" class="input-field" placeholder="e.g. 60" id="prod-price" required>
            </div>
            <div>
              <label style="font-size:0.85rem; font-weight:600; display:block; margin-bottom:6px;">Available Stock Quantity</label>
              <input type="number" class="input-field" placeholder="e.g. 150" id="prod-stock" required>
            </div>
          </div>

          <div>
            <label style="font-size:0.85rem; font-weight:600; display:block; margin-bottom:6px;">Upload Product Image</label>
            <input type="file" id="prod-image" accept="image/*" class="input-field" style="padding:8px;" required>
          </div>

          <div>
            <label style="font-size:0.85rem; font-weight:600; display:block; margin-bottom:6px;">Crop Description</label>
            <textarea class="input-field" placeholder="Detail nutritional standards, farming inputs used..." id="prod-desc" rows="3" required></textarea>
          </div>

          <div style="display:grid; grid-template-columns:1fr 1.2fr; gap:16px; align-items:center;">
            <label style="display:flex; align-items:center; gap:8px; font-weight:600; font-size:0.9rem; cursor:pointer;">
              <input type="checkbox" id="prod-organic" style="accent-color:var(--primary); width:18px; height:18px;"> Certified Organic Crop
            </label>
            <input type="text" class="input-field" placeholder="Nutrition (Carbs: 20g, Calories: 95)" id="prod-nutr">
          </div>

          <div style="display:flex; gap:10px; margin-top:8px;">
            <button type="button" class="btn btn-secondary" onclick="app.setDashboardView('farmer-products')">Cancel</button>
            <button type="submit" class="btn btn-primary">Add Product</button>
          </div>
        </div>
      </form>
    `;
  }

  async submitNewProduct(event) {
    event.preventDefault();
    
    const formData = new FormData();
    formData.append('name', document.getElementById('prod-name').value);
    formData.append('category', document.getElementById('prod-cat').value);
    formData.append('unit', document.getElementById('prod-unit').value);
    formData.append('price', document.getElementById('prod-price').value);
    formData.append('stock', document.getElementById('prod-stock').value);
    formData.append('description', document.getElementById('prod-desc').value);
    formData.append('isOrganic', document.getElementById('prod-organic').checked);
    formData.append('nutritionInfo', document.getElementById('prod-nutr').value);
    
    const imgFile = document.getElementById('prod-image').files[0];
    if (imgFile) {
      formData.append('image', imgFile);
    }

    try {
      await this.apiCall('/api/products', {
        method: 'POST',
        body: formData
      });
      this.showToast('Product listed successfully!', 'success');
      this.setDashboardView('farmer-products');
    } catch (err) {
      this.showToast(err.message, 'danger');
    }
  }

  async deleteFarmerProduct(productId) {
    if (!confirm('Are you sure you want to permanently delete this product?')) return;
    try {
      await this.apiCall(`/api/products/${productId}`, {
        method: 'DELETE'
      });
      this.showToast('Product deleted', 'success');
      this.setDashboardView('farmer-products');
    } catch (err) {
      this.showToast(err.message, 'danger');
    }
  }

  async updateFarmerOrderStatus(orderId, nextStatus) {
    try {
      await this.apiCall(`/api/orders/${orderId}/status`, {
        method: 'PUT',
        body: JSON.stringify({ status: nextStatus })
      });
      this.showToast(`Order status updated to: ${nextStatus.toUpperCase()}`, 'success');
      this.setDashboardView('farmer-orders');
    } catch (err) {
      this.showToast(err.message, 'danger');
    }
  }

  async submitFarmerProfileSettings(event) {
    event.preventDefault();
    
    const formData = new FormData();
    formData.append('village', document.getElementById('farm-settings-village').value);
    formData.append('phone', document.getElementById('farm-settings-phone').value);
    formData.append('experience', document.getElementById('farm-settings-exp').value);
    formData.append('farmSize', document.getElementById('farm-settings-size').value);
    formData.append('address', document.getElementById('farm-settings-address').value);
    formData.append('bio', document.getElementById('farm-settings-bio').value);
    
    const photoFile = document.getElementById('farm-settings-photo').files[0];
    if (photoFile) {
      formData.append('image', photoFile);
    }

    try {
      await this.apiCall('/api/farmers/profile', {
        method: 'PUT',
        body: formData
      });
      this.showToast('Farm settings saved successfully', 'success');
      this.setDashboardView('farmer-settings');
    } catch (err) {
      this.showToast(err.message, 'danger');
    }
  }

  // ============================================
  // ORDER TRACKING TIMELINE
  // ============================================
  async trackOrderTimeline(orderId) {
    const modalContent = document.getElementById('order-tracking-modal-content');
    modalContent.innerHTML = `<div class="skeleton" style="height:200px;"></div>`;
    this.showModal('order-tracking');

    try {
      const res = await this.apiCall(`/api/orders/${orderId}`);
      const o = res.data;

      const steps = ['pending', 'accepted', 'packed', 'shipped', 'delivered'];
      const activeIdx = steps.indexOf(o.status);

      const timelineHtml = steps.map((step, idx) => {
        const isActive = idx <= activeIdx;
        const matchingLog = o.timeline.find(log => log.status === step);
        const logTime = matchingLog ? new Date(matchingLog.timestamp).toLocaleString() : '';
        const logNote = matchingLog ? matchingLog.note : '';

        return `
          <div class="timeline-item ${isActive ? 'active' : ''}">
            <div class="timeline-dot"></div>
            <div class="timeline-title" style="color:${isActive ? 'var(--text)' : 'var(--text-muted)'}; text-transform:uppercase; font-weight:700;">${step}</div>
            ${logTime ? `<div class="timeline-time">${logTime}</div>` : ''}
            ${logNote ? `<p class="text-muted" style="font-size:0.8rem; margin-top:2px;">${logNote}</p>` : ''}
          </div>
        `;
      }).join('');

      modalContent.innerHTML = `
        <h3 class="text-h3" style="margin-bottom:8px;">Order Timeline</h3>
        <p class="text-muted" style="font-size:0.85rem;">Order reference ID: <strong>${o.orderId}</strong></p>
        
        <div class="timeline">
          ${timelineHtml}
        </div>

        <div style="background-color:var(--bg); border:1px solid var(--border); padding:16px; border-radius:var(--radius-md); font-size:0.85rem; margin-top:24px;">
          <div><strong>Payment Status:</strong> ${o.paymentStatus.toUpperCase()}</div>
          <div><strong>Total Cost:</strong> ₹${o.totalAmount}</div>
        </div>
      `;
      lucide.createIcons();
    } catch (err) {
      modalContent.innerHTML = `<div class="text-danger">Failed to track order pipeline.</div>`;
    }
  }

  // ============================================
  // REVIEWS & WRITES
  // ============================================
  showReviewForm(productId) {
    // Show review modal injection
    const modalContent = document.getElementById('product-detail-modal-content');
    modalContent.innerHTML = `
      <h3 class="text-h3" style="margin-bottom:8px;">Submit Product Review</h3>
      <p class="text-muted" style="font-size:0.85rem; margin-bottom:20px;">Your feedback helps farmers understand catalog demand.</p>
      
      <form onsubmit="app.submitReview(event, '${productId}')">
        <div style="display:flex; flex-direction:column; gap:16px;">
          <div>
            <label style="font-size:0.85rem; font-weight:600; display:block; margin-bottom:6px;">Star Rating (1 - 5)</label>
            <select class="input-field" id="rev-rating" required>
              <option value="5">★ 5 (Excellent)</option>
              <option value="4">★ 4 (Good)</option>
              <option value="3">★ 3 (Average)</option>
              <option value="2">★ 2 (Poor)</option>
              <option value="1">★ 1 (Unacceptable)</option>
            </select>
          </div>
          <div>
            <label style="font-size:0.85rem; font-weight:600; display:block; margin-bottom:6px;">Comment Feedback</label>
            <textarea class="input-field" id="rev-comment" rows="4" placeholder="Detail freshness, packaging..." required></textarea>
          </div>
          <button type="submit" class="btn btn-primary" style="width:fit-content;">Submit Review</button>
        </div>
      </form>
    `;
    this.showModal('product-detail');
  }

  async submitReview(event, productId) {
    event.preventDefault();
    const rating = document.getElementById('rev-rating').value;
    const comment = document.getElementById('rev-comment').value;

    try {
      await this.apiCall('/api/reviews', {
        method: 'POST',
        body: JSON.stringify({ productId, rating, comment })
      });
      this.hideModal('product-detail-modal');
      this.showToast('Review submitted successfully!', 'success');
      this.setDashboardView('orders');
    } catch (err) {
      this.showToast(err.message, 'danger');
    }
  }

  // ============================================
  // ADMIN FUNCTIONS
  // ============================================
  async executeCategoriesSeeder() {
    this.showToast('Force seeding categories...', 'warning');
    // Manual post triggers seeder internally
    try {
      const res = await this.apiCall('/api/categories', {
        method: 'POST',
        body: JSON.stringify({ name: 'Seeds', description: 'Organic farm seeds' })
      });
      this.showToast('Categories synced successfully', 'success');
      this.loadGlobalData();
    } catch (err) {
      // If category exists, it means seed was already completed
      this.showToast('Categories already seeded or database synced.', 'success');
    }
  }

  // ============================================
  // TESTIMONIAL SLIDER
  // ============================================
  startTestimonialSlider() {
    setInterval(() => {
      this.nextTestimonial();
    }, 8000); // Swap slides every 8s
  }

  nextTestimonial() {
    const slides = document.querySelectorAll('.testimonial-slide');
    if (slides.length === 0) return;
    
    slides[this.activeTestimonialIdx].classList.remove('active');
    this.activeTestimonialIdx = (this.activeTestimonialIdx + 1) % slides.length;
    slides[this.activeTestimonialIdx].classList.add('active');
  }

  prevTestimonial() {
    const slides = document.querySelectorAll('.testimonial-slide');
    if (slides.length === 0) return;
    
    slides[this.activeTestimonialIdx].classList.remove('active');
    this.activeTestimonialIdx = (this.activeTestimonialIdx - 1 + slides.length) % slides.length;
    slides[this.activeTestimonialIdx].classList.add('active');
  }

  // ============================================
  // STATS COUNTERS REVEAL
  // ============================================
  revealStatsCounters() {
    // Target counts
    const targets = {
      farmers: 450,
      products: 1200,
      orders: 8500,
      customers: 9800
    };

    const duration = 2000; // 2 seconds
    const steps = 50;
    const interval = duration / steps;

    let step = 0;
    const timer = setInterval(() => {
      step++;
      
      for (const key in targets) {
        const el = document.getElementById(`counter-${key}`);
        if (el) {
          const current = Math.round((targets[key] / steps) * step);
          el.innerText = current.toLocaleString() + (key === 'farmers' || key === 'products' ? '+' : '');
        }
      }

      if (step >= steps) {
        clearInterval(timer);
        // Set exact values
        for (const key in targets) {
          const el = document.getElementById(`counter-${key}`);
          if (el) el.innerText = targets[key].toLocaleString() + (key === 'farmers' || key === 'products' ? '+' : '');
        }
      }
    }, interval);
  }

  // ============================================
  // AI CHAT BOT ASSISTANT PANEL
  // ============================================
  toggleAiChatPanel(forceState) {
    const panel = document.getElementById('ai-chat-panel');
    if (!panel) return;
    if (forceState !== undefined) {
      this.chatOpen = forceState;
    } else {
      this.chatOpen = !this.chatOpen;
    }

    if (this.chatOpen) {
      panel.classList.add('active');
    } else {
      panel.classList.remove('active');
    }
  }

  handleChatKeyPress(e) {
    if (e.key === 'Enter') {
      this.submitChatMessage();
    }
  }

  async submitChatMessage() {
    const input = document.getElementById('ai-chat-text-input');
    const box = document.getElementById('ai-chat-box');
    if (!input || !box || input.value.trim() === '') return;

    const message = input.value;
    input.value = '';

    // Append User Bubble
    const userBubble = document.createElement('div');
    userBubble.className = 'chat-bubble user';
    userBubble.innerText = message;
    box.appendChild(userBubble);
    box.scrollTop = box.scrollHeight;

    // Append Typing status
    const typingBubble = document.createElement('div');
    typingBubble.className = 'chat-bubble assistant';
    typingBubble.innerHTML = `<span style="opacity: 0.6;">Thinking...</span>`;
    box.appendChild(typingBubble);
    box.scrollTop = box.scrollHeight;

    try {
      const res = await this.apiCall('/api/users/chat', {
        method: 'POST',
        body: JSON.stringify({ message })
      });

      // Remove typing bubble
      typingBubble.remove();

      // Append AI reply
      const replyBubble = document.createElement('div');
      replyBubble.className = 'chat-bubble assistant';
      
      let suggestionHtml = '';
      if (res.suggestions && res.suggestions.length > 0) {
        suggestionHtml = `
          <div class="chat-suggestions-title">AI Suggested Recommendations:</div>
          <div class="chat-suggestions-box">
            ${res.suggestions.map(s => {
              if (s.isFarmerProfile) {
                return `
                  <div class="chat-suggestion-item" onclick="app.showFarmerProfile('${s._id}')">
                    <img src="${s.images[0]}">
                    <div>
                      <strong style="display:block;">${s.name}</strong>
                      <span class="text-muted" style="font-size:0.75rem;">${s.description}</span>
                    </div>
                  </div>
                `;
              } else {
                return `
                  <div class="chat-suggestion-item" onclick="app.showProductDetails('${s._id}')">
                    <img src="${s.images[0]}">
                    <div>
                      <strong>${s.name}</strong>
                      <span class="text-muted" style="display:block; font-size:0.75rem;">₹${s.price}/${s.unit}</span>
                    </div>
                  </div>
                `;
              }
            }).join('')}
          </div>
        `;
      }

      replyBubble.innerHTML = `
        <div>${res.reply}</div>
        ${suggestionHtml}
      `;
      box.appendChild(replyBubble);
      box.scrollTop = box.scrollHeight;
      lucide.createIcons();
    } catch (err) {
      typingBubble.remove();
      const errBubble = document.createElement('div');
      errBubble.className = 'chat-bubble assistant';
      errBubble.innerText = "I am having trouble connecting to the agritech server database right now. Let me know if you would like to explore our offline mock recommendations instead!";
      box.appendChild(errBubble);
      box.scrollTop = box.scrollHeight;
    }
  }
}

// Initialise App Singleton
const app = new FarmDirectApp();

// Bind drawer buttons
document.getElementById('cart-btn').addEventListener('click', () => {
  app.showModal('cart-drawer');
});

document.getElementById('ai-chat-trigger-btn').addEventListener('click', () => {
  app.toggleAiChatPanel();
});
