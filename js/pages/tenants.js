// ===== eyeQRental - Tenants (Lessees) Page =====

const TenantsPage = {
  async render(container) {
    const lessees = await DB.getAllLessees();

    container.innerHTML = `
      <div class="page-title">Tenants (Lessees)</div>
      <p class="page-subtitle">Manage your tenants/renters</p>

      <!-- Search -->
      <div class="search-bar">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <circle cx="11" cy="11" r="8"/>
          <line x1="21" y1="21" x2="16.65" y2="16.65"/>
        </svg>
        <input type="text" id="lessee-search" placeholder="Search tenants..." oninput="TenantsPage.search(this.value)">
      </div>

      <!-- Filter -->
      <div class="filter-chips">
        <button class="chip active" onclick="TenantsPage.filter('all', this)">All</button>
        <button class="chip" onclick="TenantsPage.filter('active', this)">Active</button>
        <button class="chip" onclick="TenantsPage.filter('inactive', this)">Inactive</button>
      </div>

      <!-- List -->
      <div id="lessees-list">
        ${this.renderList(lessees)}
      </div>

      <!-- FAB -->
      <button class="btn-fab" onclick="TenantsPage.showForm()">
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <line x1="12" y1="5" x2="12" y2="19"/>
          <line x1="5" y1="12" x2="19" y2="12"/>
        </svg>
      </button>
    `;
  },

  renderList(lessees) {
    if (lessees.length === 0) {
      return `<div class="empty-state">
        <svg width="64" height="64" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1">
          <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/>
          <circle cx="9" cy="7" r="4"/>
          <path d="M23 21v-2a4 4 0 0 0-3-3.87"/>
          <path d="M16 3.13a4 4 0 0 1 0 7.75"/>
        </svg>
        <h3>No Tenants Yet</h3>
        <p>Add a lessee/tenant to get started</p>
      </div>`;
    }

    return lessees.map(lessee => `
      <div class="list-item" onclick="TenantsPage.showDetails(${lessee.id})">
        <div class="list-avatar" style="background: ${lessee.status === 'active' ? 'var(--success)' : 'var(--text-muted)'}">
          ${Utils.getInitials(lessee.name)}
        </div>
        <div class="list-info">
          <div class="list-title">${lessee.name}</div>
          <div class="list-desc">${lessee.email || ''} ${lessee.phone ? '| ' + lessee.phone : ''}</div>
        </div>
        <span class="status-badge status-${lessee.status === 'active' ? 'active' : 'overdue'}">${lessee.status}</span>
      </div>
    `).join('');
  },

  async search(query) {
    const lessees = query ? await DB.searchLessees(query) : await DB.getAllLessees();
    document.getElementById('lessees-list').innerHTML = this.renderList(lessees);
  },

  async filter(status, btn) {
    document.querySelectorAll('.filter-chips .chip').forEach(c => c.classList.remove('active'));
    btn.classList.add('active');

    let lessees;
    if (status === 'all') {
      lessees = await DB.getAllLessees();
    } else {
      lessees = await db.lessees.where('status').equals(status).toArray();
    }
    document.getElementById('lessees-list').innerHTML = this.renderList(lessees);
  },

  showForm(id = null) {
    const isEdit = id !== null;
    const title = isEdit ? 'Edit Tenant' : 'Add New Tenant';

    if (isEdit) {
      DB.getLessee(id).then(lessee => {
        this._renderForm(title, lessee, isEdit);
      });
    } else {
      this._renderForm(title, {}, isEdit);
    }
  },

  _renderForm(title, data, isEdit) {
    const formHtml = `
      <form id="lessee-form">
        <div class="form-group">
          <label class="form-label">Full Name *</label>
          <input type="text" name="name" class="form-input" value="${data.name || ''}" required placeholder="Enter full name">
        </div>
        <div class="form-row">
          <div class="form-group">
            <label class="form-label">Email</label>
            <input type="email" name="email" class="form-input" value="${data.email || ''}" placeholder="email@example.com">
          </div>
          <div class="form-group">
            <label class="form-label">Phone</label>
            <input type="tel" name="phone" class="form-input" value="${data.phone || ''}" placeholder="+63 XXX XXX">
          </div>
        </div>
        <div class="form-group">
          <label class="form-label">Address</label>
          <textarea name="address" class="form-textarea" placeholder="Home address">${data.address || ''}</textarea>
        </div>
        <div class="form-row">
          <div class="form-group">
            <label class="form-label">ID Type</label>
            <select name="idType" class="form-select">
              <option value="">Select...</option>
              <option value="national_id" ${data.idType === 'national_id' ? 'selected' : ''}>National ID</option>
              <option value="passport" ${data.idType === 'passport' ? 'selected' : ''}>Passport</option>
              <option value="drivers_license" ${data.idType === 'drivers_license' ? 'selected' : ''}>Driver's License</option>
              <option value="company_id" ${data.idType === 'company_id' ? 'selected' : ''}>Company ID</option>
              <option value="other" ${data.idType === 'other' ? 'selected' : ''}>Other</option>
            </select>
          </div>
          <div class="form-group">
            <label class="form-label">ID Number</label>
            <input type="text" name="idNumber" class="form-input" value="${data.idNumber || ''}" placeholder="ID number">
          </div>
        </div>
        <div class="form-group">
          <label class="form-label">Emergency Contact</label>
          <input type="text" name="emergencyContact" class="form-input" value="${data.emergencyContact || ''}" placeholder="Name - Phone number">
        </div>
        ${isEdit ? `
        <div class="form-group">
          <label class="form-label">Status</label>
          <select name="status" class="form-select">
            <option value="active" ${data.status === 'active' ? 'selected' : ''}>Active</option>
            <option value="inactive" ${data.status === 'inactive' ? 'selected' : ''}>Inactive</option>
          </select>
        </div>` : ''}
        <div class="form-group">
          <label class="form-label">Notes</label>
          <textarea name="notes" class="form-textarea" placeholder="Any notes...">${data.notes || ''}</textarea>
        </div>
        <div style="display: flex; gap: 8px; margin-top: 20px;">
          ${isEdit ? `<button type="button" class="btn btn-danger btn-sm" onclick="TenantsPage.delete(${data.id})">Delete</button>` : ''}
          <button type="submit" class="btn btn-primary btn-block">${isEdit ? 'Update' : 'Save'} Tenant</button>
        </div>
      </form>
    `;

    Modal.show(title, formHtml, {
      onSubmit: async (formData) => {
        if (!formData.name) {
          Toast.error('Name is required');
          return;
        }
        if (isEdit) {
          await DB.updateLessee(data.id, formData);
          Toast.success('Tenant updated successfully!');
        } else {
          await DB.addLessee(formData);
          Toast.success('Tenant added successfully!');
        }
        Modal.hide();
        Router.refresh();
      }
    });
  },

  async showDetails(id) {
    const lessee = await DB.getLessee(id);
    if (!lessee) return;

    const rentals = await DB.getRentalsByLessee(id);
    const billings = await DB.getBillingsByLessee(id);
    const pendingBillings = billings.filter(b => b.status !== 'paid');
    const totalOwed = pendingBillings.reduce((sum, b) => sum + b.amount, 0);

    const html = `
      <div style="text-align: center; margin-bottom: 20px;">
        <div class="list-avatar" style="width: 60px; height: 60px; font-size: 1.5rem; margin: 0 auto 12px; background: ${lessee.status === 'active' ? 'var(--success)' : 'var(--text-muted)'}">
          ${Utils.getInitials(lessee.name)}
        </div>
        <h3>${lessee.name}</h3>
        <span class="status-badge status-${lessee.status === 'active' ? 'active' : 'overdue'}">${lessee.status}</span>
        <p class="text-muted" style="margin-top: 8px;">${lessee.email || 'No email'} ${lessee.phone ? '| ' + lessee.phone : ''}</p>
      </div>

      <div class="stats-grid" style="grid-template-columns: 1fr 1fr;">
        <div class="stat-card warning">
          <div class="stat-value" style="font-size: 1.1rem;">${Utils.formatCurrency(totalOwed)}</div>
          <div class="stat-label">Outstanding</div>
        </div>
        <div class="stat-card info">
          <div class="stat-value" style="font-size: 1.1rem;">${rentals.length}</div>
          <div class="stat-label">Rentals</div>
        </div>
      </div>

      ${lessee.address ? `<p class="text-muted" style="font-size: 0.8rem;"><strong>Address:</strong> ${lessee.address}</p>` : ''}
      ${lessee.emergencyContact ? `<p class="text-muted" style="font-size: 0.8rem; margin-top: 4px;"><strong>Emergency:</strong> ${lessee.emergencyContact}</p>` : ''}

      ${pendingBillings.length > 0 ? `
        <div class="section-header">
          <span class="section-title">Pending Bills</span>
        </div>
        ${pendingBillings.map(b => `
          <div class="card" style="padding: 12px; border-left: 3px solid ${b.status === 'overdue' ? 'var(--danger)' : 'var(--warning)'};">
            <div class="flex-between">
              <div>
                <div style="font-size: 0.85rem; font-weight: 600;">${b.billingPeriod}</div>
                <div class="text-muted" style="font-size: 0.75rem;">Due: ${Utils.formatDate(b.dueDate)}</div>
              </div>
              <div style="text-align: right;">
                <div style="font-weight: 700; color: var(--secondary);">${Utils.formatCurrency(b.amount)}</div>
                <span class="status-badge status-${b.status}">${b.status}</span>
              </div>
            </div>
          </div>
        `).join('')}
      ` : ''}

      <div style="display: flex; gap: 8px; margin-top: 20px;">
        <button class="btn btn-outline btn-sm btn-block" onclick="Modal.hide(); TenantsPage.showForm(${id})">Edit</button>
        <button class="btn btn-danger btn-sm" onclick="TenantsPage.delete(${id})">Delete</button>
      </div>
    `;

    Modal.show('Tenant Details', html);
  },

  async delete(id) {
    if (Utils.confirm('Are you sure you want to delete this tenant? This will not delete associated billings.')) {
      await DB.deleteLessee(id);
      Toast.success('Tenant deleted');
      Modal.hide();
      Router.refresh();
    }
  }
};
