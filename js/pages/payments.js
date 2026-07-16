// ===== eyeQRental - Payments Page =====

const PaymentsPage = {
  async render(container) {
    const payments = await DB.getEnrichedPayments();

    container.innerHTML = `
      <div class="page-title">Payments</div>
      <p class="page-subtitle">Payment history & records</p>

      <div class="tabs">
        <button class="tab active" onclick="PaymentsPage.filterTab('all', this)">All</button>
        <button class="tab" onclick="PaymentsPage.filterTab('today', this)">Today</button>
        <button class="tab" onclick="PaymentsPage.filterTab('week', this)">This Week</button>
        <button class="tab" onclick="PaymentsPage.filterTab('month', this)">This Month</button>
      </div>

      <div class="card" style="margin-bottom: 16px;">
        <div class="flex-between">
          <div>
            <div class="text-muted" style="font-size: 0.75rem;">Total Collected</div>
            <div style="font-size: 1.2rem; font-weight: 700; color: var(--success);">
              ${Utils.formatCurrency(payments.reduce((s, p) => s + p.amount, 0))}
            </div>
          </div>
          <div style="text-align: right;">
            <div class="text-muted" style="font-size: 0.75rem;">Transactions</div>
            <div style="font-size: 1.2rem; font-weight: 700;">${payments.length}</div>
          </div>
        </div>
      </div>

      <div id="payments-list">
        ${this.renderList(payments)}
      </div>
    `;
  },


  renderList(payments) {
    if (payments.length === 0) {
      return `<div class="empty-state">
        <svg width="64" height="64" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1">
          <line x1="12" y1="1" x2="12" y2="23"/>
          <path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/>
        </svg>
        <h3>No Payments Yet</h3>
        <p>Payments will appear here once recorded</p>
      </div>`;
    }

    return payments.map(p => `
      <div class="list-item" onclick="PaymentsPage.showDetails(${p.id})">
        <div class="list-avatar" style="background: var(--success);">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <polyline points="20,6 9,17 4,12"/>
          </svg>
        </div>
        <div class="list-info">
          <div class="list-title">${p.lesseeName}</div>
          <div class="list-desc">${Utils.formatDate(p.paymentDate)} | ${p.method || 'cash'} ${p.billingPeriod !== 'N/A' ? '| ' + p.billingPeriod : ''}</div>
        </div>
        <div style="font-weight: 700; color: var(--success); font-size: 0.9rem;">
          ${Utils.formatCurrency(p.amount)}
        </div>
      </div>
    `).join('');
  },

  async filterTab(period, btn) {
    document.querySelectorAll('.tabs .tab').forEach(t => t.classList.remove('active'));
    btn.classList.add('active');

    let payments = await DB.getEnrichedPayments();
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    if (period === 'today') {
      const todayStr = today.toISOString().split('T')[0];
      payments = payments.filter(p => p.paymentDate === todayStr);
    } else if (period === 'week') {
      const weekAgo = new Date(today);
      weekAgo.setDate(weekAgo.getDate() - 7);
      const weekStr = weekAgo.toISOString().split('T')[0];
      payments = payments.filter(p => p.paymentDate >= weekStr);
    } else if (period === 'month') {
      const monthStr = today.toISOString().substring(0, 7);
      payments = payments.filter(p => p.paymentDate && p.paymentDate.startsWith(monthStr));
    }

    document.getElementById('payments-list').innerHTML = this.renderList(payments);
  },

  async showDetails(id) {
    const payment = await DB.getPayment(id);
    if (!payment) return;

    const lessee = await DB.getLessee(payment.lesseeId);
    const billing = payment.billingId ? await DB.getBilling(payment.billingId) : null;

    const html = `
      <div style="text-align: center; margin-bottom: 20px;">
        <div style="font-size: 2rem; font-weight: 700; color: var(--success);">
          ${Utils.formatCurrency(payment.amount)}
        </div>
        <p class="text-muted">Payment Received</p>
      </div>

      <div class="card" style="padding: 12px;">
        <p style="font-size: 0.85rem;"><strong>Tenant:</strong> ${lessee ? lessee.name : 'N/A'}</p>
        <p style="font-size: 0.85rem;"><strong>Date:</strong> ${Utils.formatDate(payment.paymentDate)}</p>
        <p style="font-size: 0.85rem;"><strong>Method:</strong> ${payment.method || 'Cash'}</p>
        ${payment.reference ? `<p style="font-size: 0.85rem;"><strong>Reference:</strong> ${payment.reference}</p>` : ''}
        ${billing ? `<p style="font-size: 0.85rem;"><strong>For Period:</strong> ${billing.billingPeriod}</p>` : ''}
        ${payment.notes ? `<p style="font-size: 0.85rem;"><strong>Notes:</strong> ${payment.notes}</p>` : ''}
        <p style="font-size: 0.75rem; color: var(--text-muted); margin-top: 8px;">
          Recorded: ${Utils.formatDate(payment.createdAt)}
        </p>
      </div>

      <div style="display: flex; gap: 8px; margin-top: 20px;">
        <button class="btn btn-danger btn-sm btn-block" onclick="PaymentsPage.delete(${id})">Delete Payment</button>
      </div>
    `;

    Modal.show('Payment Details', html);
  },

  async delete(id) {
    if (Utils.confirm('Delete this payment record? The billing status will be recalculated.')) {
      await DB.deletePayment(id);
      Toast.success('Payment deleted');
      Modal.hide();
      Router.refresh();
    }
  }
};
