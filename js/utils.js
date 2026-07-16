// ===== eyeQRental - Utility Functions =====

const Utils = {
  // Format currency
  formatCurrency(amount, currency = 'PHP') {
    return new Intl.NumberFormat('en-PH', {
      style: 'currency',
      currency: currency,
      minimumFractionDigits: 2
    }).format(amount || 0);
  },

  // Format date
  formatDate(dateStr) {
    if (!dateStr) return 'N/A';
    const date = new Date(dateStr);
    return date.toLocaleDateString('en-PH', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  },

  // Format date short
  formatDateShort(dateStr) {
    if (!dateStr) return 'N/A';
    const date = new Date(dateStr);
    return date.toLocaleDateString('en-PH', {
      month: 'short',
      day: 'numeric'
    });
  },

  // Get initials from name
  getInitials(name) {
    if (!name) return '?';
    return name.split(' ')
      .map(w => w[0])
      .join('')
      .toUpperCase()
      .substring(0, 2);
  },

  // Generate unique ID
  generateId() {
    return Date.now().toString(36) + Math.random().toString(36).substr(2);
  },

  // Get days until due
  getDaysUntilDue(dueDate) {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const due = new Date(dueDate);
    due.setHours(0, 0, 0, 0);
    const diff = Math.ceil((due - today) / (1000 * 60 * 60 * 24));
    return diff;
  },

  // Get status text
  getDueStatus(dueDate) {
    const days = this.getDaysUntilDue(dueDate);
    if (days < 0) return { text: `${Math.abs(days)} days overdue`, class: 'text-danger' };
    if (days === 0) return { text: 'Due today', class: 'text-warning' };
    if (days <= 3) return { text: `Due in ${days} days`, class: 'text-warning' };
    return { text: `Due in ${days} days`, class: 'text-info' };
  },

  // Property type options
  propertyTypes: [
    { value: 'office', label: 'Office' },
    { value: 'room', label: 'Room' },
    { value: 'bedspace', label: 'Bedspace' },
    { value: 'apartment', label: 'Apartment' },
    { value: 'condo', label: 'Condo Unit' },
    { value: 'commercial', label: 'Commercial Space' },
    { value: 'parking', label: 'Parking Space' },
    { value: 'warehouse', label: 'Warehouse' },
    { value: 'other', label: 'Other' }
  ],

  // Rate type options
  rateTypes: [
    { value: 'monthly', label: 'Monthly' },
    { value: 'daily', label: 'Daily' },
    { value: 'hourly', label: 'Per Hour' }
  ],

  // Payment methods
  paymentMethods: [
    { value: 'cash', label: 'Cash' },
    { value: 'bank_transfer', label: 'Bank Transfer' },
    { value: 'gcash', label: 'GCash' },
    { value: 'maya', label: 'Maya' },
    { value: 'check', label: 'Check' },
    { value: 'card', label: 'Credit/Debit Card' },
    { value: 'other', label: 'Other' }
  ],

  // Generate SOA/Billing text for sharing
  generateSOAText(billing, lessee, property, payments) {
    let text = `
========================================
       STATEMENT OF ACCOUNT
       eyeQRental
========================================

Tenant: ${lessee ? lessee.name : 'N/A'}
Property: ${property ? property.name : 'N/A'}
Period: ${billing.billingPeriod || 'N/A'}
Due Date: ${this.formatDate(billing.dueDate)}

----------------------------------------
CHARGES:
  Rent: ${this.formatCurrency(billing.amount)}
  ${billing.description || ''}

----------------------------------------
PAYMENTS RECEIVED:
`;
    
    if (payments && payments.length > 0) {
      payments.forEach(p => {
        text += `  ${this.formatDate(p.paymentDate)} - ${this.formatCurrency(p.amount)} (${p.method || 'cash'})\n`;
      });
    } else {
      text += `  No payments recorded\n`;
    }

    const totalPaid = payments ? payments.reduce((sum, p) => sum + p.amount, 0) : 0;
    const balance = billing.amount - totalPaid;

    text += `
----------------------------------------
Total Charges: ${this.formatCurrency(billing.amount)}
Total Paid:    ${this.formatCurrency(totalPaid)}
BALANCE DUE:   ${this.formatCurrency(balance)}
----------------------------------------
Status: ${billing.status.toUpperCase()}
========================================
Generated: ${this.formatDate(new Date().toISOString())}
    `;

    return text.trim();
  },

  // Share content using Web Share API or fallback
  async shareContent(title, text) {
    if (navigator.share) {
      try {
        await navigator.share({ title, text });
        return true;
      } catch (err) {
        if (err.name !== 'AbortError') {
          console.error('Share failed:', err);
        }
        return false;
      }
    } else {
      // Fallback: copy to clipboard
      try {
        await navigator.clipboard.writeText(text);
        Toast.show('Copied to clipboard!', 'success');
        return true;
      } catch (err) {
        // Final fallback
        const textarea = document.createElement('textarea');
        textarea.value = text;
        document.body.appendChild(textarea);
        textarea.select();
        document.execCommand('copy');
        document.body.removeChild(textarea);
        Toast.show('Copied to clipboard!', 'success');
        return true;
      }
    }
  },

  // Email billing
  emailBilling(billing, lessee, text) {
    const subject = encodeURIComponent(`eyeQRental - Statement of Account - ${billing.billingPeriod}`);
    const body = encodeURIComponent(text);
    const email = lessee && lessee.email ? lessee.email : '';
    window.open(`mailto:${email}?subject=${subject}&body=${body}`);
  },

  // Debounce function
  debounce(fn, delay = 300) {
    let timer;
    return (...args) => {
      clearTimeout(timer);
      timer = setTimeout(() => fn(...args), delay);
    };
  },

  // Confirm dialog
  confirm(message) {
    return window.confirm(message);
  }
};
