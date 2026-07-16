// ===== eyeQRental - Dashboard Page =====

const DashboardPage = {
  async render(container) {
    container.innerHTML = `
      <div class="page-title">Dashboard</div>
      <p class="page-subtitle">Rental monitoring overview</p>
      <div id="dashboard-content">
        <div class="empty-state"><p>Loading...</p></div>
      </div>
    `;

    // Update overdue status
    await DB.updateOverdueStatus();

    const stats = await DB.getDashboardStats();
    const content = document.getElementById('dashboard-content');

    content.innerHTML = `
      <!-- Stats Grid -->
      <div class="stats-grid">
        <div class="stat-card info">
          <div class="stat-value">${stats.activeRentals}</div>
          <div class="stat-label">Active Rentals</div>
        </div>
        <div class="stat-card danger">
          <div class="stat-value">${stats.overdueCount}</div>
          <div class="stat-label">Overdue</div>
        </div>
        <div class="stat-card success">
          <div class="stat-value">${Utils.formatCurrency(stats.totalRevenue)}</div>
          <div class="stat-label">Total Collected</div>
        </div>
        <div class="stat-card warning">
          <div class="stat-value">${Utils.formatCurrency(stats.totalOverdue)}</div>
          <div class="stat-label">Total Overdue</div>
        </div>
      </div>

      <!-- Quick Stats -->
      <div class="card">
        <div class="card-header">
          <span class="card-title">Quick Summary</span>
        </div>
        <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 12px;">
          <div>
            <div class="text-muted" style="font-size: 0.75rem;">Lessors</div>
            <div style="font-weight: 700;">${stats.lessors}</div>
          </div>
          <div>
            <div class="text-muted" style="font-size: 0.75rem;">Lessees</div>
            <div style="font-weight: 700;">${stats.lessees}</div>
          </div>
          <div>
            <div class="text-muted" style="font-size: 0.75rem;">Properties</div>
            <div style="font-weight: 700;">${stats.properties}</div>
          </div>
          <div>
            <div class="text-muted" style="font-size: 0.75rem;">Pending Amount</div>
            <div style="font-weight: 700; color: var(--warning);">${Utils.formatCurrency(stats.totalPending)}</div>
          </div>
        </div>
      </div>

      <!-- Quick Actions -->
      <div class="section-header">
        <span class="section-title">Quick Actions</span>
      </div>
      <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 8px; margin-bottom: 20px;">
        <button class="btn btn-primary btn-sm" onclick="DashboardPage.autoGenerate()">Auto-Generate Bills</button>
        <button class="btn btn-outline btn-sm" onclick="Router.navigate('rentals')">Lease Agreements</button>
        <button class="btn btn-outline btn-sm" onclick="Router.navigate('lessors')">Manage Lessors</button>
        <button class="btn btn-outline btn-sm" onclick="Router.navigate('billing')">View Billings</button>
      </div>

      <!-- Overdue Section -->
      <div class="section-header">
        <span class="section-title">Overdue Tenants</span>
        <button class="section-action" onclick="Router.navigate('billing')">View All</button>
      </div>
      <div id="overdue-list">
        ${await this.renderOverdueList(stats.overdueBillings)}
      </div>
    `;
  },

  async renderOverdueList(overdueBillings) {
    if (!overdueBillings || overdueBillings.length === 0) {
      return `<div class="card" style="text-align: center; color: var(--success);">
        <p>No overdue billings! All caught up.</p>
      </div>`;
    }

    let html = '';
    for (const billing of overdueBillings.slice(0, 5)) {
      const lessee = await DB.getLessee(billing.lesseeId);
      const property = await DB.getProperty(billing.propertyId);
      const daysOverdue = Math.abs(Utils.getDaysUntilDue(billing.dueDate));
      
      html += `
        <div class="overdue-item">
          <div class="overdue-info">
            <div class="overdue-name">${lessee ? lessee.name : 'Unknown'}</div>
            <div class="overdue-detail">${property ? property.name : 'N/A'} | ${daysOverdue} days overdue</div>
          </div>
          <div class="overdue-amount">${Utils.formatCurrency(billing.amount)}</div>
        </div>
      `;
    }
    return html;
  },

  async autoGenerate() {
    const count = await DB.generateMonthlyBillings();
    if (count > 0) {
      Toast.success(`Generated ${count} billing(s) for this month!`);
    } else {
      Toast.info('No new billings to generate. All up to date.');
    }
    Router.refresh();
  }
};
