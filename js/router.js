// ===== eyeQRental - Simple SPA Router =====

const Router = {
  currentPage: 'dashboard',
  history: [],

  init() {
    // Handle nav clicks
    document.querySelectorAll('.nav-item').forEach(btn => {
      btn.addEventListener('click', () => {
        const page = btn.dataset.page;
        this.navigate(page);
      });
    });

    // Handle back button
    document.getElementById('btn-back').addEventListener('click', () => {
      this.goBack();
    });

    // Load initial page
    const urlParams = new URLSearchParams(window.location.search);
    const page = urlParams.get('page') || 'dashboard';
    this.navigate(page, false);
  },

  navigate(page, addToHistory = true) {
    if (addToHistory && this.currentPage !== page) {
      this.history.push(this.currentPage);
    }

    this.currentPage = page;

    // Update navigation active state
    document.querySelectorAll('.nav-item').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.page === page);
    });

    // Update back button
    const backBtn = document.getElementById('btn-back');
    if (this.history.length > 0 && !['dashboard', 'properties', 'tenants', 'billing', 'payments'].includes(page)) {
      backBtn.classList.remove('hidden');
    } else {
      backBtn.classList.add('hidden');
    }

    // Render page
    this.renderPage(page);
  },

  renderPage(page) {
    const container = document.getElementById('page-container');
    container.scrollTop = 0;

    switch (page) {
      case 'dashboard':
        DashboardPage.render(container);
        break;
      case 'properties':
        PropertiesPage.render(container);
        break;
      case 'tenants':
        TenantsPage.render(container);
        break;
      case 'billing':
        BillingPage.render(container);
        break;
      case 'payments':
        PaymentsPage.render(container);
        break;
      case 'lessors':
        LessorsPage.render(container);
        break;
      case 'rentals':
        RentalsPage.render(container);
        break;
      default:
        container.innerHTML = `<div class="empty-state"><h3>Page not found</h3></div>`;
    }
  },

  goBack() {
    if (this.history.length > 0) {
      const prevPage = this.history.pop();
      this.navigate(prevPage, false);
    }
  },

  refresh() {
    this.renderPage(this.currentPage);
  }
};
