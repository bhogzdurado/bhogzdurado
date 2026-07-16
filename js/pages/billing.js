// ===== eyeQRental - Billing/SOA Page =====

const BillingPage = {
  async render(container) {
    const billings = await DB.getEnrichedBillings();

    container.innerHTML = `
      <div class="page-title">Billing & SOA</div>
      <p class="page-subtitle">Generate and manage statements</p>

      <div class="tabs">
        <button class="tab active" onclick="BillingPage.filterTab('all', this)">All</button>
        <button class="tab" onclick="BillingPage.filterTab('pending', this)">Pending</button>
        <button class="tab" onclick="BillingPage.filterTab('overdue', this)">Overdue</button>
        <button class="tab" onclick="BillingPage.filterTab('paid', this)">Paid</button>
      </div>

      <div style="display: flex; gap: 8px; margin-bottom: 16px;">
        <button class="btn btn-primary btn-sm" onclick="BillingPage.autoGenerate()">
          Auto Generate
        </button>
        <button class="btn btn-outline btn-sm" onclick="BillingPage.showManualForm()">
          Manual Billing
        </button>
      </div>

      <div id="billings-list">
        ${this.renderList(billings)}
      </div>
    `;
  },


  renderList(billings) {
    if (billings.length === 0) {
      return `<div class="empty-state">
        <svg width="64" height="64" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1">
          <rect x="2" y="4" width="20" height="16" rx="2"/>
          <line x1="2" y1="10" x2="22" y2="10"/>
        </svg>
        <h3>No Billings Yet</h3>
        <p>Generate billings from active rentals</p>
      </div>`;
    }

    return billings.map(b => `
      <div class="billing-card" onclick="BillingPage.showDetails(${b.id})">
        <div class="flex-between">
          <div>
            <div style="font-weight: 600;">${b.lesseeName}</div>
            <div class="text-muted" style="font-size: 0.8rem;">${b.propertyName}</div>
          </div>
          <span class="status-badge status-${b.status}">${b.status}</span>
        </div>
        <div class="billing-details">
          <div class="billing-detail"><strong>Amount:</strong> ${Utils.formatCurrency(b.amount)}</div>
          <div class="billing-detail"><strong>Paid:</strong> ${Utils.formatCurrency(b.totalPaid)}</div>
          <div class="billing-detail"><strong>Balance:</strong> ${Utils.formatCurrency(b.balance)}</div>
          <div class="billing-detail"><strong>Due:</strong> ${Utils.formatDate(b.dueDate)}</div>
        </div>
        <div class="billing-actions">
          <button class="btn btn-sm btn-outline" onclick="event.stopPropagation(); BillingPage.shareBilling(${b.id})">Share</button>
          <button class="btn btn-sm btn-outline" onclick="event.stopPropagation(); BillingPage.emailBilling(${b.id})">Email</button>
          <button class="btn btn-sm btn-primary" onclick="event.stopPropagation(); BillingPage.postPayment(${b.id})">Pay</button>
        </div>
      </div>
    `).join('');
  },


  async filterTab(status, btn) {
    document.querySelectorAll('.tabs .tab').forEach(t => t.classList.remove('active'));
    btn.classList.add('active');

    let billings = await DB.getEnrichedBillings();
    if (status !== 'all') {
      billings = billings.filter(b => b.status === status);
    }
    document.getElementById('billings-list').innerHTML = this.renderList(billings);
  },

  async autoGenerate() {
    const count = await DB.generateMonthlyBillings();
    if (count > 0) {
      Toast.success(`Generated ${count} new billing(s)!`);
      Router.refresh();
    } else {
      Toast.info('No new billings to generate.');
    }
  },

  async showManualForm() {
    const rentals = await DB.getEnrichedRentals();
    const activeRentals = rentals.filter(r => r.status === 'active');

    if (activeRentals.length === 0) {
      Toast.warning('No active rentals. Create a rental first.');
      return;
    }

    const rentalOptions = activeRentals.map(r =>
      `<option value="${r.id}">${r.lesseeName} - ${r.propertyName}</option>`
    ).join('');

    const today = new Date().toISOString().split('T')[0];
    const formHtml = `
      <form id="billing-form">
        <div class="form-group">
          <label class="form-label">Rental *</label>
          <select name="rentalId" class="form-select" required>
            <option value="">Select rental...</option>
            ${rentalOptions}
          </select>
        </div>
        <div class="form-group">
          <label class="form-label">Amount (PHP) *</label>
          <input type="number" name="amount" class="form-input" min="0" step="0.01" placeholder="Leave blank to use rental rate">
        </div>
        <div class="form-group">
          <label class="form-label">Due Date *</label>
          <input type="date" name="dueDate" class="form-input" value="${today}" required>
        </div>
        <div class="form-group">
          <label class="form-label">Description</label>
          <input type="text" name="description" class="form-input" placeholder="e.g. Rent for July 2025">
        </div>
        <button type="submit" class="btn btn-primary btn-block mt-16">Generate Billing</button>
      </form>
    `;

    Modal.show('Manual Billing', formHtml, {
      onSubmit: async (formData) => {
        if (!formData.rentalId) {
          Toast.error('Please select a rental');
          return;
        }
        const rental = await DB.getRental(parseInt(formData.rentalId));
        const amount = formData.amount || rental.rate;

        await DB.addBilling({
          rentalId: rental.id,
          lesseeId: rental.lesseeId,
          propertyId: rental.propertyId,
          amount: parseFloat(amount),
          dueDate: formData.dueDate,
          billingPeriod: formData.dueDate.substring(0, 7),
          description: formData.description || `Manual billing`,
          status: 'pending'
        });

        Toast.success('Billing created!');
        Modal.hide();
        Router.refresh();
      }
    });
  },


  async showDetails(id) {
    const billing = await DB.getBilling(id);
    if (!billing) return;

    const lessee = await DB.getLessee(billing.lesseeId);
    const property = await DB.getProperty(billing.propertyId);
    const payments = await DB.getPaymentsByBilling(id);
    const totalPaid = payments.reduce((sum, p) => sum + p.amount, 0);
    const balance = billing.amount - totalPaid;
    const dueStatus = Utils.getDueStatus(billing.dueDate);

    const html = `
      <div style="text-align: center; margin-bottom: 16px;">
        <div class="billing-amount">${Utils.formatCurrency(billing.amount)}</div>
        <span class="status-badge status-${billing.status}">${billing.status}</span>
        <p class="${dueStatus.class}" style="font-size: 0.8rem; margin-top: 8px;">${dueStatus.text}</p>
      </div>

      <div class="card" style="padding: 12px;">
        <p style="font-size: 0.85rem;"><strong>Tenant:</strong> ${lessee ? lessee.name : 'N/A'}</p>
        <p style="font-size: 0.85rem;"><strong>Property:</strong> ${property ? property.name : 'N/A'}</p>
        <p style="font-size: 0.85rem;"><strong>Period:</strong> ${billing.billingPeriod}</p>
        <p style="font-size: 0.85rem;"><strong>Due Date:</strong> ${Utils.formatDate(billing.dueDate)}</p>
        <p style="font-size: 0.85rem;"><strong>Total Paid:</strong> <span class="text-success">${Utils.formatCurrency(totalPaid)}</span></p>
        <p style="font-size: 0.85rem;"><strong>Balance:</strong> <span class="${balance > 0 ? 'text-danger' : 'text-success'}">${Utils.formatCurrency(balance)}</span></p>
      </div>

      ${payments.length > 0 ? `
        <div class="section-header"><span class="section-title">Payments</span></div>
        ${payments.map(p => `
          <div class="card" style="padding: 10px; font-size: 0.8rem;">
            <div class="flex-between">
              <div>
                <div>${Utils.formatDate(p.paymentDate)}</div>
                <div class="text-muted">${p.method || 'cash'} ${p.reference ? '| Ref: ' + p.reference : ''}</div>
              </div>
              <div style="font-weight: 700; color: var(--success);">${Utils.formatCurrency(p.amount)}</div>
            </div>
          </div>
        `).join('')}
      ` : ''}

      <div style="display: flex; gap: 8px; margin-top: 20px; flex-wrap: wrap;">
        <button class="btn btn-primary btn-sm" onclick="BillingPage.postPayment(${id})">Post Payment</button>
        <button class="btn btn-outline btn-sm" onclick="BillingPage.shareBilling(${id})">Share SOA</button>
        <button class="btn btn-outline btn-sm" onclick="BillingPage.emailBilling(${id})">Email</button>
        <button class="btn btn-danger btn-sm" onclick="BillingPage.delete(${id})">Delete</button>
      </div>
    `;

    Modal.show('Billing Details', html);
  },


  async postPayment(billingId) {
    const billing = await DB.getBilling(billingId);
    if (!billing) return;

    const totalPaid = await DB.getTotalPaymentsForBilling(billingId);
    const balance = billing.amount - totalPaid;

    const methodOptions = Utils.paymentMethods.map(m =>
      `<option value="${m.value}">${m.label}</option>`
    ).join('');

    const today = new Date().toISOString().split('T')[0];
    const formHtml = `
      <form id="payment-form">
        <div class="card" style="padding: 12px; margin-bottom: 16px;">
          <p style="font-size: 0.85rem;"><strong>Bill Amount:</strong> ${Utils.formatCurrency(billing.amount)}</p>
          <p style="font-size: 0.85rem;"><strong>Already Paid:</strong> ${Utils.formatCurrency(totalPaid)}</p>
          <p style="font-size: 0.85rem;"><strong>Balance:</strong> <span class="text-danger">${Utils.formatCurrency(balance)}</span></p>
        </div>
        <div class="form-group">
          <label class="form-label">Payment Amount (PHP) *</label>
          <input type="number" name="amount" class="form-input" value="${balance}" required min="0.01" step="0.01">
        </div>
        <div class="form-row">
          <div class="form-group">
            <label class="form-label">Method</label>
            <select name="method" class="form-select">
              ${methodOptions}
            </select>
          </div>
          <div class="form-group">
            <label class="form-label">Date</label>
            <input type="date" name="paymentDate" class="form-input" value="${today}">
          </div>
        </div>
        <div class="form-group">
          <label class="form-label">Reference No.</label>
          <input type="text" name="reference" class="form-input" placeholder="Transaction/check reference">
        </div>
        <div class="form-group">
          <label class="form-label">Notes</label>
          <input type="text" name="notes" class="form-input" placeholder="Payment notes...">
        </div>
        <button type="submit" class="btn btn-success btn-block mt-16">Record Payment</button>
      </form>
    `;

    Modal.show('Post Payment', formHtml, {
      onSubmit: async (formData) => {
        if (!formData.amount || formData.amount <= 0) {
          Toast.error('Enter a valid amount');
          return;
        }
        await DB.addPayment({
          billingId: billingId,
          rentalId: billing.rentalId,
          lesseeId: billing.lesseeId,
          amount: parseFloat(formData.amount),
          paymentDate: formData.paymentDate,
          method: formData.method,
          reference: formData.reference,
          notes: formData.notes
        });
        Toast.success('Payment recorded!');
        Modal.hide();
        Router.refresh();
      }
    });
  },

  async shareBilling(id) {
    const billing = await DB.getBilling(id);
    const lessee = await DB.getLessee(billing.lesseeId);
    const property = await DB.getProperty(billing.propertyId);
    const payments = await DB.getPaymentsByBilling(id);
    const soaText = Utils.generateSOAText(billing, lessee, property, payments);
    await Utils.shareContent('eyeQRental - Statement of Account', soaText);
  },

  async emailBilling(id) {
    const billing = await DB.getBilling(id);
    const lessee = await DB.getLessee(billing.lesseeId);
    const property = await DB.getProperty(billing.propertyId);
    const payments = await DB.getPaymentsByBilling(id);
    const soaText = Utils.generateSOAText(billing, lessee, property, payments);
    Utils.emailBilling(billing, lessee, soaText);
  },

  async delete(id) {
    if (Utils.confirm('Delete this billing record?')) {
      await DB.deleteBilling(id);
      Toast.success('Billing deleted');
      Modal.hide();
      Router.refresh();
    }
  }
};
