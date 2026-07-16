// ===== eyeQRental - Main App =====

const App = {
  async init() {
    console.log('eyeQRental initializing...');

    // Initialize router
    Router.init();

    // Update overdue billings on load
    await DB.updateOverdueStatus();

    // Update notification badge
    await this.updateNotificationBadge();

    // Set up notification button
    document.getElementById('btn-notifications').addEventListener('click', () => {
      this.showNotifications();
    });

    console.log('eyeQRental ready!');
  },

  async updateNotificationBadge() {
    const overdue = await DB.getOverdueBillings();
    const badge = document.getElementById('notification-badge');
    if (overdue.length > 0) {
      badge.textContent = overdue.length;
      badge.classList.remove('hidden');
    } else {
      badge.classList.add('hidden');
    }
  },

  async showNotifications() {
    const overdue = await DB.getOverdueBillings();

    if (overdue.length === 0) {
      Toast.info('No overdue billings. All good!');
      return;
    }

    let html = `<div style="margin-bottom: 12px;">
      <p class="text-danger" style="font-weight: 600;">${overdue.length} overdue billing(s)</p>
    </div>`;

    for (const billing of overdue) {
      const lessee = await DB.getLessee(billing.lesseeId);
      const daysOverdue = Math.abs(Utils.getDaysUntilDue(billing.dueDate));
      html += `
        <div class="overdue-item" onclick="Modal.hide(); Router.navigate('billing');">
          <div class="overdue-info">
            <div class="overdue-name">${lessee ? lessee.name : 'Unknown'}</div>
            <div class="overdue-detail">${daysOverdue} days overdue | Due: ${Utils.formatDate(billing.dueDate)}</div>
          </div>
          <div class="overdue-amount">${Utils.formatCurrency(billing.amount)}</div>
        </div>
      `;
    }

    Modal.show('Notifications', html);
  }
};

// Initialize app when DOM is ready
document.addEventListener('DOMContentLoaded', () => {
  App.init();
});
