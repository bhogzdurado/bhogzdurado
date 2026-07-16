// ===== eyeQRental - Properties Page =====

const PropertiesPage = {
  async render(container) {
    const properties = await DB.getAllProperties();

    container.innerHTML = `
      <div class="page-title">Properties</div>
      <p class="page-subtitle">Offices, rooms, bedspaces & more</p>

      <div class="search-bar">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <circle cx="11" cy="11" r="8"/>
          <line x1="21" y1="21" x2="16.65" y2="16.65"/>
        </svg>
        <input type="text" placeholder="Search properties..." oninput="PropertiesPage.search(this.value)">
      </div>

      <div class="filter-chips">
        <button class="chip active" onclick="PropertiesPage.filter('all', this)">All</button>
        <button class="chip" onclick="PropertiesPage.filter('available', this)">Available</button>
        <button class="chip" onclick="PropertiesPage.filter('occupied', this)">Occupied</button>
      </div>

      <div id="properties-list">
        ${this.renderList(properties)}
      </div>

      <button class="btn-fab" onclick="PropertiesPage.showForm()">
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <line x1="12" y1="5" x2="12" y2="19"/>
          <line x1="5" y1="12" x2="19" y2="12"/>
        </svg>
      </button>
    `;
  },


  renderList(properties) {
    if (properties.length === 0) {
      return `<div class="empty-state">
        <svg width="64" height="64" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1">
          <rect x="3" y="3" width="7" height="9"/>
          <rect x="14" y="3" width="7" height="5"/>
          <rect x="14" y="12" width="7" height="9"/>
          <rect x="3" y="16" width="7" height="5"/>
        </svg>
        <h3>No Properties Yet</h3>
        <p>Add your first property to get started</p>
      </div>`;
    }

    return properties.map(prop => `
      <div class="list-item" onclick="PropertiesPage.showDetails(${prop.id})">
        <div class="list-avatar" style="background: ${prop.status === 'available' ? 'var(--success)' : 'var(--accent)'}; border-radius: var(--radius-sm);">
          ${this.getTypeIcon(prop.type)}
        </div>
        <div class="list-info">
          <div class="list-title">${prop.name}</div>
          <div class="list-desc">${prop.type} | ${Utils.formatCurrency(prop.rate)}/${prop.rateType}</div>
        </div>
        <span class="status-badge status-${prop.status === 'available' ? 'active' : 'pending'}">${prop.status}</span>
      </div>
    `).join('');
  },

  getTypeIcon(type) {
    const icons = {
      office: 'OF',
      room: 'RM',
      bedspace: 'BS',
      apartment: 'AP',
      condo: 'CD',
      commercial: 'CM',
      parking: 'PK',
      warehouse: 'WH'
    };
    return icons[type] || 'OT';
  },

  async search(query) {
    const properties = query ? await DB.searchProperties(query) : await DB.getAllProperties();
    document.getElementById('properties-list').innerHTML = this.renderList(properties);
  },

  async filter(status, btn) {
    document.querySelectorAll('.filter-chips .chip').forEach(c => c.classList.remove('active'));
    btn.classList.add('active');

    let properties;
    if (status === 'all') {
      properties = await DB.getAllProperties();
    } else {
      properties = await db.properties.where('status').equals(status).toArray();
    }
    document.getElementById('properties-list').innerHTML = this.renderList(properties);
  },


  async showForm(id = null) {
    const isEdit = id !== null;
    const title = isEdit ? 'Edit Property' : 'Add New Property';
    const lessors = await DB.getAllLessors();
    const data = isEdit ? await DB.getProperty(id) : {};

    const typeOptions = Utils.propertyTypes.map(t =>
      `<option value="${t.value}" ${data.type === t.value ? 'selected' : ''}>${t.label}</option>`
    ).join('');

    const rateOptions = Utils.rateTypes.map(r =>
      `<option value="${r.value}" ${data.rateType === r.value ? 'selected' : ''}>${r.label}</option>`
    ).join('');

    const lessorOptions = lessors.map(l =>
      `<option value="${l.id}" ${data.lessorId === l.id ? 'selected' : ''}>${l.name}</option>`
    ).join('');

    const formHtml = `
      <form id="property-form">
        <div class="form-group">
          <label class="form-label">Property Name *</label>
          <input type="text" name="name" class="form-input" value="${data.name || ''}" required placeholder="e.g. Room 101, Office A">
        </div>
        <div class="form-group">
          <label class="form-label">Owner (Lessor) *</label>
          <select name="lessorId" class="form-select" required>
            <option value="">Select lessor...</option>
            ${lessorOptions}
          </select>
        </div>
        <div class="form-row">
          <div class="form-group">
            <label class="form-label">Type *</label>
            <select name="type" class="form-select" required>
              <option value="">Select...</option>
              ${typeOptions}
            </select>
          </div>
          <div class="form-group">
            <label class="form-label">Rate Type *</label>
            <select name="rateType" class="form-select" required>
              ${rateOptions}
            </select>
          </div>
        </div>
        <div class="form-group">
          <label class="form-label">Rate Amount (PHP) *</label>
          <input type="number" name="rate" class="form-input" value="${data.rate || ''}" required min="0" step="0.01" placeholder="0.00">
        </div>
        <div class="form-group">
          <label class="form-label">Location / Address</label>
          <input type="text" name="location" class="form-input" value="${data.location || ''}" placeholder="Building, floor, etc.">
        </div>
        <div class="form-group">
          <label class="form-label">Description</label>
          <textarea name="description" class="form-textarea" placeholder="Property details...">${data.description || ''}</textarea>
        </div>
        <div style="display: flex; gap: 8px; margin-top: 20px;">
          ${isEdit ? `<button type="button" class="btn btn-danger btn-sm" onclick="PropertiesPage.delete(${data.id})">Delete</button>` : ''}
          <button type="submit" class="btn btn-primary btn-block">${isEdit ? 'Update' : 'Save'} Property</button>
        </div>
      </form>
    `;

    Modal.show(title, formHtml, {
      onSubmit: async (formData) => {
        if (!formData.name || !formData.lessorId || !formData.type || !formData.rate) {
          Toast.error('Please fill all required fields');
          return;
        }
        formData.lessorId = parseInt(formData.lessorId);
        if (isEdit) {
          await DB.updateProperty(data.id, formData);
          Toast.success('Property updated!');
        } else {
          await DB.addProperty(formData);
          Toast.success('Property added!');
        }
        Modal.hide();
        Router.refresh();
      }
    });
  },


  async showDetails(id) {
    const prop = await DB.getProperty(id);
    if (!prop) return;
    const lessor = await DB.getLessor(prop.lessorId);
    const rentals = await DB.getRentalsByProperty(id);
    const activeRental = rentals.find(r => r.status === 'active');
    let currentTenant = null;
    if (activeRental) {
      currentTenant = await DB.getLessee(activeRental.lesseeId);
    }

    const html = `
      <div style="text-align: center; margin-bottom: 20px;">
        <div class="list-avatar" style="width: 60px; height: 60px; font-size: 1.2rem; margin: 0 auto 12px; border-radius: var(--radius-sm); background: ${prop.status === 'available' ? 'var(--success)' : 'var(--accent)'}">
          ${this.getTypeIcon(prop.type)}
        </div>
        <h3>${prop.name}</h3>
        <span class="status-badge status-${prop.status === 'available' ? 'active' : 'pending'}">${prop.status}</span>
        <p class="text-muted" style="margin-top: 8px;">${prop.type} | ${Utils.formatCurrency(prop.rate)}/${prop.rateType}</p>
      </div>

      <div class="card" style="padding: 12px;">
        <div style="font-size: 0.8rem; color: var(--text-secondary);">
          <p><strong>Owner:</strong> ${lessor ? lessor.name : 'N/A'}</p>
          ${prop.location ? `<p><strong>Location:</strong> ${prop.location}</p>` : ''}
          ${prop.description ? `<p><strong>Details:</strong> ${prop.description}</p>` : ''}
          ${currentTenant ? `<p><strong>Current Tenant:</strong> ${currentTenant.name}</p>` : '<p><strong>Tenant:</strong> None (Available)</p>'}
        </div>
      </div>

      <div style="display: flex; gap: 8px; margin-top: 20px;">
        <button class="btn btn-outline btn-sm btn-block" onclick="Modal.hide(); PropertiesPage.showForm(${id})">Edit</button>
        <button class="btn btn-danger btn-sm" onclick="PropertiesPage.delete(${id})">Delete</button>
      </div>
    `;

    Modal.show('Property Details', html);
  },

  async delete(id) {
    if (Utils.confirm('Delete this property?')) {
      await DB.deleteProperty(id);
      Toast.success('Property deleted');
      Modal.hide();
      Router.refresh();
    }
  }
};
