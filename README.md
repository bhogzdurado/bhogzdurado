# eyeQRental

A Progressive Web App (PWA) for monitoring rental properties - offices, rooms, bedspaces, and more. Track monthly, daily, or hourly rent with complete lessee/lessor management, automated billing, payment posting, and overdue monitoring.

## Features

- **Lessor Management** - Register and manage property owners
- **Lessee/Tenant Management** - Register tenants with ID verification, emergency contacts, and status tracking
- **Property Management** - Add offices, rooms, bedspaces, condos, parking, warehouses with flexible rate types (monthly, daily, hourly)
- **Lease Agreements** - Create rental contracts linking tenants to properties with customizable terms
- **Billing/SOA Generation** - Auto-generate monthly billings or create manual bills; share via Web Share API or email
- **Payment Posting** - Record payments against billings with multiple payment methods (Cash, GCash, Maya, Bank Transfer, etc.)
- **Overdue Monitoring** - Dashboard with real-time overdue tracking, notification badges, and tenant alerts
- **Offline Support** - Works without internet via Service Worker caching
- **Installable PWA** - Add to home screen on any mobile device

## Tech Stack

- HTML5
- CSS3 (Mobile-first responsive, dark theme)
- Vanilla JavaScript (No frameworks)
- [Dexie.js](https://dexie.org/) - IndexedDB wrapper for offline-first local storage
- Service Worker - Offline caching
- Web App Manifest - PWA installability

## Project Structure

```
eyeqrental/
├── index.html          # App shell (SPA)
├── manifest.json       # PWA manifest
├── sw.js               # Service Worker
├── README.md           # This file
├── css/
│   └── styles.css      # Full responsive dark theme
├── icons/
│   └── icon.svg        # App icon
└── js/
    ├── app.js          # Main app initialization
    ├── db.js           # Dexie.js database layer
    ├── router.js       # SPA router
    ├── utils.js        # Utilities (formatting, SOA, sharing)
    ├── components/
    │   ├── modal.js    # Bottom-sheet modal component
    │   └── toast.js    # Toast notification component
    └── pages/
        ├── dashboard.js   # Dashboard with stats & overdue list
        ├── properties.js  # Property CRUD
        ├── tenants.js     # Tenant/Lessee CRUD
        ├── billing.js     # Billing/SOA management
        ├── payments.js    # Payment history & recording
        ├── lessors.js     # Lessor/Owner CRUD
        └── rentals.js     # Lease agreement management
```

## How to Run

1. Serve the project folder with any static HTTP server:
   ```bash
   # Using Python
   python3 -m http.server 8080

   # Using Node.js
   npx serve .
   ```
2. Open in a browser: `http://localhost:8080`
3. On mobile, tap "Add to Home Screen" for the full PWA experience

## Usage Workflow

1. **Add a Lessor** (property owner)
2. **Add Properties** (assign to lessor, set rate type & amount)
3. **Add Tenants** (lessees/renters)
4. **Create Lease Agreement** (link tenant to property)
5. **Generate Billings** (auto or manual)
6. **Post Payments** (record against billings)
7. **Monitor Dashboard** (track overdue, revenue, stats)

## Data Storage

All data is stored locally in the browser using IndexedDB (via Dexie.js). No backend server required. Data persists across sessions and works offline.

## License

MIT
