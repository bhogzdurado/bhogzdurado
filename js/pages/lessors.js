// ===== eyeQRental - Lessors Page =====

const LessorsPage = {
  async render(container) {
    const lessors = await DB.getAllLessors();

    container.innerHTML = `
      <div class="page-title">Lessors</div>
      <p class="page-subtitle">Property owners/managers</p>

      <!-- Search -->
      <div class="search-bar">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <circle cx="11" cy="11" r="8"/>
          <line x1="21" y1="21" x2="16.65" y2="16.65"/>
        </svg>
        <input type="text" id="lessor-search" placeholder="Search lessors..." oninput="LessorsPage.search(this.value)">
      </div>

      <!-- List -->
      <div id="lessors-list">
        ${this.renderList(lessors)}
      </div>

      <!-- FAB -->
      <button class="btn-fab" onclick="LessorsPage.showForm()">
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <line x1="12" y1="5" x2="12" y2="19"/>
          <line x1="5" y1="12" x2="19" y2="12"/>
        </svg>
      </button>
    `;
  },

  renderList(lessors) {
    if (lessors.length === 0) {
      return `<div class="empty-state">
        <svg width="64" height="64" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1">
          <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/>
          <circle cx="12" cy="7" r="4"/>
        </svg>
        <h3>No Lessors Yet</h3>
        <p>Add a property owner to get started</p>
      </div>`;
    }

    return lessors.map(lessor => `
      <div class="list-item" onclick="LessorsPage.showDetails(${lessor.id})">
        <div class="list-avatar">${Utils.getInitials(lessor.name)}</div>
        <div class="list-info">
          <div class="list-title">${lessor.name}</div>
          <div class="list-desc">${lessor.email || ''} ${lessor.phone ? '| ' + lessor.phone : ''}</div>
        </div>
        <div class="list-actions">
          <button class="btn-icon" onclick="event.stopPropagation(); LessorsPage.showForm(${lessor.id})">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/>
              <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/>
            </svg>
          </button>
        </div>
      </div>
    `).join('');
  },

  async search(query) {
    const lessors = query ? await DB.searchLessors(query) : await DB.getAllLessors();
    document.getElementById('lessors-list').innerHTML = this.renderList(lessors);
  },

  showForm(id = null) {
    const isEdit = id !== null;
    const title = isEdit ? 'Edit Lessor' : 'Add New Lessor';

    if (isEdit) {
      DB.getLessor(id).then(lessor => {
        this._renderForm(title, lessor, isEdit);
      });
    } else {
      this._renderForm(title, {}, isEdit);
    }
  },

  _renderForm(title, data, isEdit) {
    const formHtml = `
      <form id="lessor-form">
        <div class="form-group">
          <label class="form-label">Full Name *</label>
          <input type="text" name="name" class="form-input" value="${data.name || ''}" required placeholder="Enter full name">
        </div>
        <div class="form-group">
          <label class="form-label">Email</label>
          <input type="email" name="email" class="form-input" value="${data.email || ''}" placeholder="email@example.com">
        </div>
        <div class="form-group">
          <label class="form-label">Phone</label>
          <input type="tel" name="phone" class="form-input" value="${data.phone || ''}" placeholder="+63 XXX XXX XXXX">
        </div>
        <div class="form-group">
          <label class="form-label">Address</label>
          <textarea name="address" class="form-textarea" placeholder="Enter address">${data.address || ''}</textarea>
        </div>
        <div class="form-group">
          <label class="form-label">Notes</label>
          <textarea name="notes" class="form-textarea" placeholder="Any notes...">${data.notes || ''}</textarea>
        </div>
        <div style="display: flex; gap: 8px; margin-top: 20px;">
          ${isEdit ? `<button type="button" class="btn btn-danger btn-sm" onclick="LessorsPage.delete(${data.id})">Delete</button>` : ''}
          <button type="submit" class="btn btn-primary btn-block">${isEdit ? 'Update' : 'Save'} Lessor</button>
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
          await DB.updateLessor(data.id, formData);
          Toast.success('Lessor updated successfully!');
        } else {
          await DB.addLessor(formData);
          Toast.success('Lessor added successfully!');
        }
        Modal.hide();
        Router.refresh();
      }
    });
  },

  async showDetails(id) {
    const lessor = await DB.getLessor(id);
    if (!lessor) return;

    const properties = await DB.getPropertiesByLessor(id);

    const html = `
      <div style="text-align: center; margin-bottom: 20px;">
        <div class="list-avatar" style="width: 60px; height: 60px; font-size: 1.5rem; margin: 0 auto 12px;">
          ${Utils.getInitials(lessor.name)}
        </div>
        <h3>${lessor.name}</h3>
        <p class="text-muted">${lessor.email || 'No email'} ${lessor.phone ? '| ' + lessor.phone : ''}</p>
        ${lessor.address ? `<p class="text-muted" style="font-size: 0.8rem; margin-top: 4px;">${lessor.address}</p>` : ''}
      </div>

      <div class="section-header">
        <span class="section-title">Properties (${properties.length})</span>
      </div>
      ${properties.length > 0 ? properties.map(p => `
        <div class="card" style="padding: 12px;">
          <div class="flex-between">
            <div>
              <div style="font-weight: 600;">${p.name}</div>
              <div class="text-muted" style="font-size: 0.8rem;">${p.type} | ${Utils.formatCurrency(p.rate)}/${p.rateType}</div>
            </div>
            <span class="status-badge status-${p.status === 'available' ? 'active' : 'pending'}">${p.status}</span>
          </div>
        </div>
      `).join('') : '<p class="text-muted" style="font-size: 0.85rem;">No properties registered</p>'}

      <div style="display: flex; gap: 8px; margin-top: 20px;">
        <button class="btn btn-outline btn-sm btn-block" onclick="Modal.hide(); LessorsPage.showForm(${id})">Edit</button>
        <button class="btn btn-danger btn-sm" onclick="LessorsPage.delete(${id})">Delete</button>
      </div>
    `;

    Modal.show('Lessor Details', html);
  },

  async delete(id) {
    if (Utils.confirm('Are you sure you want to delete this lessor?')) {
      await DB.deleteLessor(id);
      Toast.success('Lessor deleted');
      Modal.hide();
      Router.refresh();
    }
  }
};
