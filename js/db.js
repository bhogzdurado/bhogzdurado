// ===== eyeQRental - Dexie.js Database Layer =====

const db = new Dexie('eyeQRentalDB');

// Define database schema
db.version(1).stores({
  lessors: '++id, name, email, phone, createdAt',
  lessees: '++id, name, email, phone, status, createdAt',
  properties: '++id, lessorId, name, type, rateType, rate, status, createdAt',
  rentals: '++id, propertyId, lesseeId, lessorId, startDate, endDate, status, rateType, rate, createdAt',
  billings: '++id, rentalId, lesseeId, propertyId, amount, dueDate, status, billingPeriod, createdAt',
  payments: '++id, billingId, rentalId, lesseeId, amount, paymentDate, method, reference, createdAt'
});

// ===== Database Helper Functions =====

const DB = {
  // ===== LESSORS =====
  async addLessor(data) {
    data.createdAt = new Date().toISOString();
    return await db.lessors.add(data);
  },

  async updateLessor(id, data) {
    data.updatedAt = new Date().toISOString();
    return await db.lessors.update(id, data);
  },

  async deleteLessor(id) {
    return await db.lessors.delete(id);
  },

  async getLessor(id) {
    return await db.lessors.get(id);
  },

  async getAllLessors() {
    return await db.lessors.orderBy('name').toArray();
  },

  async searchLessors(query) {
    const q = query.toLowerCase();
    return await db.lessors.filter(l => 
      l.name.toLowerCase().includes(q) || 
      (l.email && l.email.toLowerCase().includes(q))
    ).toArray();
  },

  // ===== LESSEES =====
  async addLessee(data) {
    data.createdAt = new Date().toISOString();
    data.status = data.status || 'active';
    return await db.lessees.add(data);
  },

  async updateLessee(id, data) {
    data.updatedAt = new Date().toISOString();
    return await db.lessees.update(id, data);
  },

  async deleteLessee(id) {
    return await db.lessees.delete(id);
  },

  async getLessee(id) {
    return await db.lessees.get(id);
  },

  async getAllLessees() {
    return await db.lessees.orderBy('name').toArray();
  },

  async searchLessees(query) {
    const q = query.toLowerCase();
    return await db.lessees.filter(l => 
      l.name.toLowerCase().includes(q) || 
      (l.email && l.email.toLowerCase().includes(q))
    ).toArray();
  },

  async getActiveLessees() {
    return await db.lessees.where('status').equals('active').toArray();
  },

  // ===== PROPERTIES =====
  async addProperty(data) {
    data.createdAt = new Date().toISOString();
    data.status = data.status || 'available';
    return await db.properties.add(data);
  },

  async updateProperty(id, data) {
    data.updatedAt = new Date().toISOString();
    return await db.properties.update(id, data);
  },

  async deleteProperty(id) {
    return await db.properties.delete(id);
  },

  async getProperty(id) {
    return await db.properties.get(id);
  },

  async getAllProperties() {
    return await db.properties.orderBy('name').toArray();
  },

  async getPropertiesByLessor(lessorId) {
    return await db.properties.where('lessorId').equals(lessorId).toArray();
  },

  async getAvailableProperties() {
    return await db.properties.where('status').equals('available').toArray();
  },

  async searchProperties(query) {
    const q = query.toLowerCase();
    return await db.properties.filter(p => 
      p.name.toLowerCase().includes(q) || 
      p.type.toLowerCase().includes(q)
    ).toArray();
  },

  // ===== RENTALS =====
  async addRental(data) {
    data.createdAt = new Date().toISOString();
    data.status = data.status || 'active';
    // Mark property as occupied
    await db.properties.update(data.propertyId, { status: 'occupied' });
    return await db.rentals.add(data);
  },

  async updateRental(id, data) {
    data.updatedAt = new Date().toISOString();
    return await db.rentals.update(id, data);
  },

  async terminateRental(id) {
    const rental = await db.rentals.get(id);
    if (rental) {
      await db.rentals.update(id, { status: 'terminated', endDate: new Date().toISOString() });
      await db.properties.update(rental.propertyId, { status: 'available' });
    }
  },

  async deleteRental(id) {
    const rental = await db.rentals.get(id);
    if (rental) {
      await db.properties.update(rental.propertyId, { status: 'available' });
    }
    return await db.rentals.delete(id);
  },

  async getRental(id) {
    return await db.rentals.get(id);
  },

  async getAllRentals() {
    return await db.rentals.orderBy('createdAt').reverse().toArray();
  },

  async getActiveRentals() {
    return await db.rentals.where('status').equals('active').toArray();
  },

  async getRentalsByLessee(lesseeId) {
    return await db.rentals.where('lesseeId').equals(lesseeId).toArray();
  },

  async getRentalsByProperty(propertyId) {
    return await db.rentals.where('propertyId').equals(propertyId).toArray();
  },

  // ===== BILLINGS =====
  async addBilling(data) {
    data.createdAt = new Date().toISOString();
    data.status = data.status || 'pending';
    return await db.billings.add(data);
  },

  async updateBilling(id, data) {
    data.updatedAt = new Date().toISOString();
    return await db.billings.update(id, data);
  },

  async deleteBilling(id) {
    return await db.billings.delete(id);
  },

  async getBilling(id) {
    return await db.billings.get(id);
  },

  async getAllBillings() {
    return await db.billings.orderBy('createdAt').reverse().toArray();
  },

  async getBillingsByLessee(lesseeId) {
    return await db.billings.where('lesseeId').equals(lesseeId).toArray();
  },

  async getBillingsByRental(rentalId) {
    return await db.billings.where('rentalId').equals(rentalId).toArray();
  },

  async getPendingBillings() {
    return await db.billings.where('status').anyOf(['pending', 'partial', 'overdue']).toArray();
  },

  async getOverdueBillings() {
    const today = new Date().toISOString().split('T')[0];
    return await db.billings.filter(b => 
      (b.status === 'pending' || b.status === 'partial') && 
      b.dueDate < today
    ).toArray();
  },

  // Auto-generate billings for active rentals
  async generateMonthlyBillings() {
    const activeRentals = await this.getActiveRentals();
    const today = new Date();
    const currentMonth = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}`;
    let generated = 0;

    for (const rental of activeRentals) {
      if (rental.rateType !== 'monthly') continue;

      // Check if billing already exists for this month
      const existing = await db.billings.filter(b => 
        b.rentalId === rental.id && 
        b.billingPeriod === currentMonth
      ).first();

      if (!existing) {
        const dueDate = `${currentMonth}-${String(rental.dueDay || 1).padStart(2, '0')}`;
        await this.addBilling({
          rentalId: rental.id,
          lesseeId: rental.lesseeId,
          propertyId: rental.propertyId,
          amount: rental.rate,
          dueDate: dueDate,
          billingPeriod: currentMonth,
          description: `Monthly rent for ${currentMonth}`,
          status: 'pending'
        });
        generated++;
      }
    }
    return generated;
  },

  // Generate billing for a specific rental
  async generateBillingForRental(rentalId, period, customAmount) {
    const rental = await db.rentals.get(rentalId);
    if (!rental) return null;

    const today = new Date();
    const dueDate = period || today.toISOString().split('T')[0];
    const billingPeriod = dueDate.substring(0, 7);

    return await this.addBilling({
      rentalId: rental.id,
      lesseeId: rental.lesseeId,
      propertyId: rental.propertyId,
      amount: customAmount || rental.rate,
      dueDate: dueDate,
      billingPeriod: billingPeriod,
      description: `Rent billing - ${rental.rateType}`,
      status: 'pending'
    });
  },

  // Update overdue status
  async updateOverdueStatus() {
    const today = new Date().toISOString().split('T')[0];
    const pendingBillings = await db.billings.where('status').anyOf(['pending', 'partial']).toArray();
    
    for (const billing of pendingBillings) {
      if (billing.dueDate < today && billing.status !== 'overdue') {
        await db.billings.update(billing.id, { status: 'overdue' });
      }
    }
  },

  // ===== PAYMENTS =====
  async addPayment(data) {
    data.createdAt = new Date().toISOString();
    data.paymentDate = data.paymentDate || new Date().toISOString().split('T')[0];
    
    const paymentId = await db.payments.add(data);

    // Update billing status
    if (data.billingId) {
      const billing = await db.billings.get(data.billingId);
      if (billing) {
        const totalPayments = await this.getTotalPaymentsForBilling(data.billingId);
        if (totalPayments >= billing.amount) {
          await db.billings.update(data.billingId, { status: 'paid' });
        } else {
          await db.billings.update(data.billingId, { status: 'partial' });
        }
      }
    }

    return paymentId;
  },

  async deletePayment(id) {
    const payment = await db.payments.get(id);
    if (payment && payment.billingId) {
      await db.payments.delete(id);
      // Recalculate billing status
      const billing = await db.billings.get(payment.billingId);
      if (billing) {
        const totalPayments = await this.getTotalPaymentsForBilling(payment.billingId);
        if (totalPayments <= 0) {
          const today = new Date().toISOString().split('T')[0];
          const status = billing.dueDate < today ? 'overdue' : 'pending';
          await db.billings.update(payment.billingId, { status });
        } else if (totalPayments < billing.amount) {
          await db.billings.update(payment.billingId, { status: 'partial' });
        }
      }
    } else {
      await db.payments.delete(id);
    }
  },

  async getPayment(id) {
    return await db.payments.get(id);
  },

  async getAllPayments() {
    return await db.payments.orderBy('createdAt').reverse().toArray();
  },

  async getPaymentsByBilling(billingId) {
    return await db.payments.where('billingId').equals(billingId).toArray();
  },

  async getPaymentsByLessee(lesseeId) {
    return await db.payments.where('lesseeId').equals(lesseeId).toArray();
  },

  async getTotalPaymentsForBilling(billingId) {
    const payments = await db.payments.where('billingId').equals(billingId).toArray();
    return payments.reduce((sum, p) => sum + p.amount, 0);
  },

  // ===== DASHBOARD STATS =====
  async getDashboardStats() {
    const [lessors, lessees, properties, rentals, billings, payments] = await Promise.all([
      db.lessors.count(),
      db.lessees.count(),
      db.properties.count(),
      db.rentals.where('status').equals('active').count(),
      this.getOverdueBillings(),
      db.payments.toArray()
    ]);

    const totalRevenue = payments.reduce((sum, p) => sum + p.amount, 0);
    const pendingBillings = await this.getPendingBillings();
    const totalPending = pendingBillings.reduce((sum, b) => sum + b.amount, 0);
    const totalOverdue = billings.reduce((sum, b) => sum + b.amount, 0);

    return {
      lessors,
      lessees,
      properties,
      activeRentals: rentals,
      overdueCount: billings.length,
      totalRevenue,
      totalPending,
      totalOverdue,
      overdueBillings: billings
    };
  },

  // ===== UTILITY =====
  async getEnrichedBillings() {
    const billings = await this.getAllBillings();
    const enriched = [];

    for (const billing of billings) {
      const lessee = await db.lessees.get(billing.lesseeId);
      const property = await db.properties.get(billing.propertyId);
      const totalPaid = await this.getTotalPaymentsForBilling(billing.id);
      enriched.push({
        ...billing,
        lesseeName: lessee ? lessee.name : 'Unknown',
        propertyName: property ? property.name : 'Unknown',
        totalPaid,
        balance: billing.amount - totalPaid
      });
    }
    return enriched;
  },

  async getEnrichedRentals() {
    const rentals = await this.getAllRentals();
    const enriched = [];

    for (const rental of rentals) {
      const lessee = await db.lessees.get(rental.lesseeId);
      const property = await db.properties.get(rental.propertyId);
      const lessor = await db.lessors.get(rental.lessorId);
      enriched.push({
        ...rental,
        lesseeName: lessee ? lessee.name : 'Unknown',
        propertyName: property ? property.name : 'Unknown',
        lessorName: lessor ? lessor.name : 'Unknown'
      });
    }
    return enriched;
  },

  async getEnrichedPayments() {
    const payments = await this.getAllPayments();
    const enriched = [];

    for (const payment of payments) {
      const lessee = await db.lessees.get(payment.lesseeId);
      const billing = payment.billingId ? await db.billings.get(payment.billingId) : null;
      enriched.push({
        ...payment,
        lesseeName: lessee ? lessee.name : 'Unknown',
        billingPeriod: billing ? billing.billingPeriod : 'N/A'
      });
    }
    return enriched;
  }
};
