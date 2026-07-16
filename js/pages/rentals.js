// ===== eyeQRental - Rentals/Lease Agreements Page =====

const RentalsPage = {
  async render(container) {
    const rentals = await DB.getEnrichedRentals();

    container.innerHTML = `
      <div class="page-title">Lease Agreements</div>
      <p class="page-subtitle">Manage rental contracts</p>

      <div class="filter-chips">
        <button class="chip active" onclick="RentalsPage.filter('all', this)">All</button>
        <button class="chip" onclick="RentalsPage.filter('active', this)">Active</button>
        <button class="chip" onclick="RentalsPage.filter('terminated', this)">Terminated</button>
      </div>

      <div id="rentals-list">
        ${this.renderList(rentals)}
      </div>

      <button class="btn-fab" onclick="RentalsPage.showForm()">
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <line x1="12" y1="5" x2="12" y2="19"/>
          <line x1="5" y1="12" x2="19" y2="12"/>
        </svg>
      </button>
    `;
  },


  renderList(rentals) {
    if (rentals.length === 0) {
      return `<div class="empty-state">
        <svg width="64" height="64" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1">
          <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/>
          <polyline points="14,2 14,8 20,8"/>
        </svg>
        <h3>No Lease Agreements</h3>
        <p>Create a rental to link tenants with properties</p>
      </div>`;
    }

    return rentals.map(r => `
      <div class="card" onclick="RentalsPage.showDetails(${r.id})">
        <div class="flex-between">
          <div>
            <div style="font-weight: 600;">${r.lesseeName}</div>
            <div class="text-muted" style="font-size: 0.8rem;">${r.propertyName}</div>
          </div>
          <span class="status-badge status-${r.status === 'active' ? 'active' : 'overdue'}">${r.status}</span>
        </div>
        <div class="billing-details" style="margin-top: 8px;">
          <div class="billing-detail"><strong>Rate:</strong> ${Utils.formatCurrency(r.rate)}/${r.rateType}</div>
          <div class="billing-detail"><strong>Start:</strong> ${Utils.formatDate(r.startDate)}</div>
          ${r.endDate ? `<div class="billing-detail"><strong>End:</strong> ${Utils.formatDate(r.endDate)}</div>` : ''}
          <div class="billing-detail"><strong>Owner:</strong> ${r.lessorName}</div>
        </div>
      </div>
    `).join('');
  },

  async filter(status, btn) {
    document.querySelectorAll('.filter-chips .chip').forEach(c => c.classList.remove('active'));
    btn.classList.add('active');

    let rentals = await DB.getEnrichedRentals();
    if (status !== 'all') {
      rentals = rentals.filter(r => r.status === status);
    }
    document.getElementById('rentals-list').innerHTML = this.renderList(rentals);
  },


  async showForm(id = null) {
    const isEdit = id !== null;
    const title = isEdit ? 'Edit Lease' : 'New Lease Agreement';
    const lessees = await DB.getAllLessees();
    const properties = isEdit ? await DB.getAllProperties() : await DB.getAvailableProperties();
    const lessors = await DB.getAllLessors();
    const data = isEdit ? await DB.getRental(id) : {};

    if (!isEdit && properties.length === 0) {
      Toast.warning('No available properties. Add a property first or free up an occupied one.');
      return;
    }

    if (lessees.length === 0) {
      Toast.warning('No tenants registered. Add a tenant first.');
      return;
    }

    const today = new Date().toISOString().split('T')[0];
    const lesseeOpts = lessees.map(l =>
      `<option value="${l.id}" ${data.lesseeId === l.id ? 'selected' : ''}>${l.name}</option>`
    ).join('');
    const propOpts = properties.map(p =>
      `<option value="${p.id}" data-rate="${p.rate}" data-ratetype="${p.rateType}" data-lessor="${p.lessorId}" ${data.propertyId === p.id ? 'selected' : ''}>${p.name} (${p.type} - ${Utils.formatCurrency(p.rate)}/${p.rateType})</option>`
    ).join('');

    const formHtml = `
      <form id="rental-form">
        <div class="form-group">
          <label class="form-label">Tenant (Lessee) *</label>
          <select name="lesseeId" class="form-select" required>
            <option value="">Select tenant...</option>
            ${lesseeOpts}
          </select>
        </div>
        <div class="form-group">
          <label class="form-label">Property *</label>
          <select name="propertyId" class="form-select" required id="rental-property-select">
            <option value="">Select property...</option>
            ${propOpts}
          </select>
        </div>
        <div class="form-row">
          <div class="form-group">
            <label class="form-label">Rate Type</label>
            <select name="rateType" class="form-select" id="rental-rate-type">
              ${Utils.rateTypes.map(r => `<option value="${r.value}" ${data.rateType === r.value ? 'selected' : ''}>${r.label}</option>`).join('')}
            </select>
          </div>
          <div class="form-group">
            <label class="form-label">Rate (PHP) *</label>
            <input type="number" name="rate" class="form-input" id="rental-rate" value="${data.rate || ''}" required min="0" step="0.01">
          </div>
        </div>
        <div class="form-row">
          <div class="form-group">
            <label class="form-label">Start Date *</label>
            <input type="date" name="startDate" class="form-input" value="${data.startDate || today}" required>
          </div>
          <div class="form-group">
            <label class="form-label">End Date</label>
            <input type="date" name="endDate" class="form-input" value="${data.endDate || ''}">
          </div>
        </div>
        <div class="form-group">
          <label class="form-label">Due Day (for monthly billing, 1-28)</label>
          <input type="number" name="dueDay" class="form-input" value="${data.dueDay || 1}" min="1" max="28">
        </div>
        <div class="form-group">
          <label class="form-label">Notes</label>
          <textarea name="notes" class="form-textarea" placeholder="Lease terms, special conditions...">${data.notes || ''}</textarea>
        </div>
        <div style="display: flex; gap: 8px; margin-top: 20px;">
          ${isEdit ? `<button type="button" class="btn btn-danger btn-sm" onclick="RentalsPage.terminate(${data.id})">Terminate</button>` : ''}
          <button type="submit" class="btn btn-primary btn-block">${isEdit ? 'Update' : 'Create'} Lease</button>
        </div>
      </form>
    `;

    Modal.show(title, formHtml, {
      onSubmit: async (formData) => {
        if (!formData.lesseeId || !formData.propertyId || !formData.rate) {
          Toast.error('Please fill all required fields');
          return;
        }
        formData.lesseeId = parseInt(formData.lesseeId);
        formData.propertyId = parseInt(formData.propertyId);
        formData.rate = parseFloat(formData.rate);
        formData.dueDay = parseInt(formData.dueDay) || 1;

        // Get lessor from property
        const prop = await DB.getProperty(formData.propertyId);
        formData.lessorId = prop ? prop.lessorId : null;

        if (isEdit) {
          await DB.updateRental(data.id, formData);
          Toast.success('Lease updated!');
        } else {
          await DB.addRental(formData);
          Toast.success('Lease agreement created!');
        }
        Modal.hide();
        Router.refresh();
      }
    });

    // Auto-fill rate when property is selected
    setTimeout(() => {
      const propSelect = document.getElementById('rental-property-select');
      if (propSelect) {
        propSelect.addEventListener('change', function() {
          const opt = this.options[this.selectedIndex];
          if (opt && opt.dataset.rate) {
            document.getElementById('rental-rate').value = opt.dataset.rate;
            document.getElementById('rental-rate-type').value = opt.dataset.ratetype || 'monthly';
          }
        });
      }
    }, 100);
  },


  async showDetails(id) {
    const rental = await DB.getRental(id);
    if (!rental) return;

    const lessee = await DB.getLessee(rental.lesseeId);
    const property = await DB.getProperty(rental.propertyId);
    const lessor = await DB.getLessor(rental.lessorId);
    const billings = await DB.getBillingsByRental(id);
    const totalBilled = billings.reduce((s, b) => s + b.amount, 0);
    const totalPaid = billings.filter(b => b.status === 'paid').reduce((s, b) => s + b.amount, 0);

    const html = `
      <div style="text-align: center; margin-bottom: 16px;">
        <span class="status-badge status-${rental.status === 'active' ? 'active' : 'overdue'}" style="font-size: 0.85rem;">${rental.status}</span>
        <h3 style="margin-top: 8px;">${lessee ? lessee.name : 'Unknown'}</h3>
        <p class="text-muted">${property ? property.name : 'N/A'}</p>
      </div>

      <div class="card" style="padding: 12px; font-size: 0.85rem;">
        <p><strong>Rate:</strong> ${Utils.formatCurrency(rental.rate)} / ${rental.rateType}</p>
        <p><strong>Start:</strong> ${Utils.formatDate(rental.startDate)}</p>
        ${rental.endDate ? `<p><strong>End:</strong> ${Utils.formatDate(rental.endDate)}</p>` : ''}
        <p><strong>Due Day:</strong> ${rental.dueDay || 1} of each month</p>
        <p><strong>Owner:</strong> ${lessor ? lessor.name : 'N/A'}</p>
        ${rental.notes ? `<p><strong>Notes:</strong> ${rental.notes}</p>` : ''}
      </div>

      <div class="stats-grid" style="grid-template-columns: 1fr 1fr; margin-top: 16px;">
        <div class="stat-card info">
          <div class="stat-value" style="font-size: 1rem;">${Utils.formatCurrency(totalBilled)}</div>
          <div class="stat-label">Total Billed</div>
        </div>
        <div class="stat-card success">
          <div class="stat-value" style="font-size: 1rem;">${Utils.formatCurrency(totalPaid)}</div>
          <div class="stat-label">Total Paid</div>
        </div>
      </div>

      <div style="display: flex; gap: 8px; margin-top: 20px; flex-wrap: wrap;">
        ${rental.status === 'active' ? `
          <button class="btn btn-primary btn-sm" onclick="RentalsPage.generateBilling(${id})">Generate Bill</button>
          <button class="btn btn-outline btn-sm" onclick="Modal.hide(); RentalsPage.showForm(${id})">Edit</button>
          <button class="btn btn-danger btn-sm" onclick="RentalsPage.terminate(${id})">Terminate</button>
        ` : `
          <button class="btn btn-outline btn-sm" onclick="RentalsPage.delete(${id})">Delete</button>
        `}
      </div>
    `;

    Modal.show('Lease Details', html);
  },

  async generateBilling(rentalId) {
    await DB.generateBillingForRental(rentalId);
    Toast.success('Billing generated!');
    Modal.hide();
    Router.navigate('billing');
  },

  async terminate(id) {
    if (Utils.confirm('Terminate this lease? The property will become available again.')) {
      await DB.terminateRental(id);
      Toast.success('Lease terminated');
      Modal.hide();
      Router.refresh();
    }
  },

  async delete(id) {
    if (Utils.confirm('Delete this lease record?')) {
      await DB.deleteRental(id);
      Toast.success('Lease deleted');
      Modal.hide();
      Router.refresh();
    }
  }
};
