// ===== eyeQRental - Modal Component =====

const Modal = {
  show(title, content, options = {}) {
    const overlay = document.getElementById('modal-overlay');
    const modalContent = document.getElementById('modal-content');

    modalContent.innerHTML = `
      <div class="modal-header">
        <h2 class="modal-title">${title}</h2>
        <button class="modal-close" onclick="Modal.hide()">
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <line x1="18" y1="6" x2="6" y2="18"/>
            <line x1="6" y1="6" x2="18" y2="18"/>
          </svg>
        </button>
      </div>
      <div class="modal-body">
        ${content}
      </div>
    `;

    overlay.classList.remove('hidden');

    // Close on overlay click
    overlay.onclick = (e) => {
      if (e.target === overlay) {
        Modal.hide();
      }
    };

    // Setup form if callback provided
    if (options.onSubmit) {
      const form = modalContent.querySelector('form');
      if (form) {
        form.addEventListener('submit', (e) => {
          e.preventDefault();
          const formData = new FormData(form);
          const data = Object.fromEntries(formData.entries());
          // Convert numeric fields
          Object.keys(data).forEach(key => {
            if (data[key] && !isNaN(data[key]) && key !== 'phone' && key !== 'reference') {
              data[key] = parseFloat(data[key]);
            }
          });
          options.onSubmit(data);
        });
      }
    }
  },

  hide() {
    const overlay = document.getElementById('modal-overlay');
    overlay.classList.add('hidden');
  }
};
