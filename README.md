# 🚀 Mini ERP - Invoicing & Payment Automation

Professional invoicing and inventory management system with **intelligent payment workflow**, multi-tenant support, and automated billing/collection.

## ✨ Key Features

### 📄 Invoice Management
- Auto-generate invoice numbers with custom formats
- Multi-line items with product references
- Tax calculations
- Draft → Pending → Paid workflow
- PDF generation with QR codes

### 💳 Intelligent Payment Workflow
- **Automated payment links**: Unique token per invoice
- **QR codes**: Instant mobile payments
- **Stripe Checkout**: Hosted, PCI-compliant payment page
- **Webhooks**: Real-time payment confirmation
- **Email automation**: PDF + QR + payment link + button
- **Reminder automation**: Cron jobs for overdue invoices (max 3 relances)
- **Escalation**: Admin notification after 21 days overdue

### 📊 Dashboard
- Real-time invoice status tracking
- Email sent date, last reminder date
- Reminder count with visual badges
- Copy payment link button
- Manual reminder trigger
- Overdue invoice alerts
- Risk dashboard for overdue invoices (score + level + block quote action)

### ⚠️ Rule-based Risk Scoring (No ML)
- Daily batch recalculation (cron at 01:00 by default)
- Configurable score rules (retard, impayés, montant, bonus fidélité)
- Risk levels: **low / medium / high / critical**
- Automatic escalation on transition to high/critical:
  - In-app manager notification
  - Manager email alert
  - Audit log entry
- Critical risk workflow: block new quotes for the client

### 🔐 Multi-tenant & Security
- Role-based access control (Admin, Manager, Commercial)
- JWT authentication
- Company-scoped data isolation
- Stripe signature verification on webhooks
- Cryptographic payment tokens

### 🌍 Multi-language
- French (FR) - Emails & UI
- English (EN)
- Arabic (AR)

---

## 🚀 Quick Start

### Prerequisites
- Node.js 16+
- MySQL 5.7+
- Stripe Account (free for testing)
- ngrok (for local webhook testing)

### Installation

```bash
# 1. Install dependencies
npm run install:all

# 2. Set up database
mysql -u root -p < database.sql

# 3. (Existing DB only) Apply payment workflow migration
mysql -u root -p mini_erp < backend/migrations/001_add_payment_tracking.sql

# 4. (Existing DB only) Apply risk scoring migration
mysql -u root -p mini_erp < backend/migrations/002_add_risk_scoring.sql

# 5. Configure environment
cp backend/.env.example backend/.env
# Edit backend/.env:
#   - DB credentials
#   - STRIPE_SECRET_KEY (from Stripe Dashboard)
#   - SMTP settings (Gmail, SendGrid, etc.)
#   - APP_URL

# 6. Install new packages (qrcode, node-cron)
cd backend && npm install

# 7. Run development servers
npm run dev:backend    # Terminal 1 - API on :5000
npm run dev:frontend   # Terminal 2 - App on :3000
```

### Webhook Setup (for local testing)

```bash
# Terminal 3: Start ngrok tunnel
ngrok http 5000

# Copy the forwarding URL (e.g., https://abc123.ngrok.io)
# See docs/WEBHOOK_NGROK_SETUP.md for complete setup
```

---

## 📚 Documentation

| Document | Purpose |
|----------|---------|
| **[INSTALLATION_STEPS.md](docs/INSTALLATION_STEPS.md)** | Complete setup guide (DB, env, packages) |
| **[WEBHOOK_NGROK_SETUP.md](docs/WEBHOOK_NGROK_SETUP.md)** | Local webhook testing with ngrok |
| **[PAYMENT_WORKFLOW_SUMMARY.md](docs/PAYMENT_WORKFLOW_SUMMARY.md)** | Architecture & complete workflow explanation |
| **[API_ENDPOINTS.md](docs/API_ENDPOINTS.md)** | All API endpoints with examples |
| **[backend/.env.example](backend/.env.example)** | Environment variables template |

---

## 📖 How It Works: Payment Workflow

### Manager Creates Invoice
```
Dashboard → Create Invoice → Auto-generates:
  ✅ Unique payment link (token)
  ✅ QR code (PNG, base64)
  ✅ Stripe Checkout session
  ✅ Email to client with PDF + QR + link
  ✅ DB updated (email_sent_at)
```

### Client Pays
```
Option 1: Click email link
Option 2: Scan QR code from email/PDF
  → Redirects to Stripe Checkout (hosted page)
  → Client enters card details
  → Payment processed securely
  → Webhook sent to backend
```

### Automatic Confirmation
```
Backend receives webhook:
  ✅ Verify Stripe signature
  ✅ Update invoice: status='paid', paid_at=NOW()
  ✅ Send confirmation email to client
  ✅ Log audit trail
```

### Smart Reminders
```
Daily cron job (9:00 AM):
  1. Find invoices: status='pending' AND due_date < 7 days
  2. Send reminder email (max 3 per invoice)
  3. Log reminder count
  4. If reminder_count >= 3 AND overdue > 21 days:
     → Send escalation email to admin
```

### Risk Scoring Rules (0 → 100)

| Factor | Condition | Points |
|--------|-----------|--------|
| Payment delay | > 30 days | +40 |
| Payment delay | 15–30 days | +20 |
| Payment delay | 7–14 days | +10 |
| Unpaid history | > 3 overdue unpaid | +30 |
| Unpaid history | 1–3 overdue unpaid | +15 |
| Invoice amount | > 10,000 € | +20 |
| Invoice amount | 5,000–10,000 € | +10 |
| Client seniority bonus | > 2 years | -15 |
| Historical paid total bonus | > 50,000 € | -10 |

| Score Range | Risk Level | Operational action |
|-------------|------------|--------------------|
| 0–20 | low | Email simple |
| 21–40 | medium | Email + notification manager |
| 41–60 | high | Email + suggérer appel téléphonique |
| 61–100 | critical | Bloquer nouveaux devis |

---

## 🏗️ Project Structure

```
mini-erp/
├── backend/
│   ├── config/
│   │   └── cron.js                      [NEW] Cron job initialization
│   ├── controllers/
│   │   ├── invoiceController.js         [MODIFIED] Auto-email on create
│   │   └── ...
│   ├── jobs/
│   │   └── paymentReminders.js          [NEW] Daily reminder job
│   ├── middleware/
│   │   ├── authMiddleware.js
│   │   ├── roleMiddleware.js
│   │   └── getRawBody.js                [NEW] For webhook signature
│   ├── migrations/
│   │   └── 001_add_payment_tracking.sql [NEW] 8 new columns
│   ├── models/
│   │   ├── Invoice.js
│   │   └── ...
│   ├── routes/
│   │   ├── invoiceRoutes.js             [MODIFIED] + payment/:token
│   │   ├── webhookRoutes.js             [NEW] Stripe webhook handler
│   │   └── ...
│   ├── services/
│   │   ├── paymentLinkService.js        [NEW] Token + QR generation
│   │   ├── stripeCheckoutService.js     [NEW] Stripe sessions
│   │   ├── emailTemplates.js            [NEW] 3 HTML email templates
│   │   ├── emailService.js              [MODIFIED] Send emails
│   │   ├── pdfService.js                [EXISTING] Generates PDFs
│   │   └── ...
│   ├── .env.example                     [NEW] Full env template
│   └── server.js                        [MODIFIED] Add webhooks + cron
│
├── frontend/
│   └── src/
│       ├── pages/
│       │   ├── payment/
│       │   │   └── PaymentNew.jsx       [NEW] Stripe Checkout redirect
│       │   ├── invoices/
│       │   │   └── Invoices.jsx         [MODIFIED] Add suivi columns
│       │   └── ...
│       ├── services/
│       │   ├── invoiceService.js        [MODIFIED] +getByPaymentToken
│       │   └── ...
│       └── ...
│
├── docs/
│   ├── INSTALLATION_STEPS.md            [NEW] Setup guide
│   ├── WEBHOOK_NGROK_SETUP.md           [NEW] Webhook setup
│   ├── PAYMENT_WORKFLOW_SUMMARY.md      [NEW] Full architecture
│   └── API_ENDPOINTS.md                 [NEW] API reference
│
└── README.md                            [THIS FILE]
```

---

## 📡 API Endpoints Summary

### Invoice Management
```
POST   /api/invoices                   Create invoice + auto-email
GET    /api/invoices                   List all invoices
GET    /api/invoices/:id               Get invoice details
GET    /api/invoices/payment/:token    Get invoice by payment token (public)
GET    /api/invoices/overdue-with-risk Overdue invoices with risk score
GET    /api/invoices/risk-stats        Global risk level counts
POST   /api/invoices/:id/block-quote   Block quotes for critical-risk client
PUT    /api/invoices/:id/status        Update status
GET    /api/invoices/stats             Get statistics
GET    /api/invoices/overdue           Get overdue invoices
POST   /api/invoices/:id/send-reminder Send manual reminder
```

### Webhooks
```
POST   /api/webhooks/stripe            Stripe webhook receiver
```

### Payment
```
GET    /api/invoices/:token/checkout-session  Get Stripe session
```

**Full documentation**: [API_ENDPOINTS.md](docs/API_ENDPOINTS.md)

---

## 🔧 Commands

| Command | Description |
|---------|-------------|
| `npm run install:all` | Install all dependencies |
| `npm run dev:backend` | Start backend (nodemon) |
| `npm run dev:frontend` | Start frontend (React) |
| `npm run build:frontend` | Build frontend for production |
| `npm start:backend` | Start backend (production) |

### Database

```bash
# Create database
mysql -u root -p < database.sql

# Apply payment workflow migration
mysql -u root -p mini_erp < backend/migrations/001_add_payment_tracking.sql

# Verify new columns
mysql -u root -p mini_erp -e "DESCRIBE invoices;" | grep -E "payment_|stripe_|email_sent|reminder|paid_at"
```

---

## 🔐 Environment Variables

### Backend (backend/.env)
```
# Database
DB_HOST=localhost
DB_USER=root
DB_PASSWORD=your_password
DB_NAME=mini_erp

# JWT Authentication
JWT_SECRET=your_secret_key_change_in_production

# Stripe Payment Processing
STRIPE_SECRET_KEY=sk_test_...         # From Stripe Dashboard
STRIPE_PUBLIC_KEY=pk_test_...
STRIPE_WEBHOOK_SECRET=whsec_test_...  # Generated after webhook setup

# Email (Nodemailer + SMTP)
SMTP_HOST=smtp.gmail.com
SMTP_USER=your_email@gmail.com
SMTP_PASS=your_app_password          # Gmail: use App Password
SMTP_FROM="Mini-ERP" <noreply@domain.com>

# Application
APP_URL=http://localhost:3000         # For payment links
CORS_ORIGIN=http://localhost:3000

# Risk scoring (rule-based)
RISK_CRON_EXPRESSION=0 1 * * *
RISK_POINTS_OVERDUE_HIGH=40
RISK_POINTS_UNPAID_HIGH=30
RISK_POINTS_AMOUNT_HIGH=20
RISK_POINTS_CLIENT_SENIORITY_BONUS=-15
RISK_POINTS_TOTAL_PAID_BONUS=-10

# Node Environment
NODE_ENV=development
PORT=5000
```

### Frontend (frontend/.env.local)
```
REACT_APP_API_URL=http://localhost:5000/api
REACT_APP_STRIPE_PUBLIC_KEY=pk_test_...
REACT_APP_ENVIRONMENT=development
```

---

## 👥 User Roles

| Role | Permissions |
|------|-------------|
| **Admin** | ✅ Full access (CRUD all, user management, payments) |
| **Manager** | ✅ Create/edit invoices, products, clients, send reminders |
| **Commercial** | ✅ View-only access to invoices and clients |

---

## 🧪 Testing Payment Workflow

### Step 1: Create Invoice
```
Dashboard → Invoices → Create
Fill: Client, Items, Due Date
Click: Create Invoice

Expected:
  ✅ Invoice created with unique payment link
  ✅ Email sent to client (check Gmail inbox)
  ✅ Email contains: PDF + QR code + payment link
```

### Step 2: Test Payment
```
Option A: Click "Pay" button in email
Option B: Scan QR code from email

Fill Stripe Checkout:
  Email: test@example.com
  Card: 4242 4242 4242 4242
  Exp: 12/25
  CVC: 123
  Zip: 12345

Click: Pay

Expected:
  ✅ Stripe shows "Payment successful"
  ✅ Backend webhook received (check logs)
  ✅ Invoice status = "paid"
  ✅ Confirmation email sent to client
```

### Step 3: Test Reminder
```
Modify invoice due_date to 7+ days ago:
  mysql -u root -p mini_erp << EOF
  UPDATE invoices 
  SET due_date = DATE_SUB(NOW(), INTERVAL 10 DAY), status = 'pending'
  WHERE id = 1;
  EOF

Option A: Wait for cron job 9:00 AM (or modify cron.js for testing)
Option B: Call endpoint manually:
  POST /api/invoices/1/send-reminder

Expected:
  ✅ Reminder email sent to client
  ✅ reminder_count incremented
  ✅ last_reminder_at updated
```

---

## ⚡ Key Features Implemented

- ✅ Automatic payment link generation (crypto-secure tokens)
- ✅ QR code generation (PNG, base64, embeddable)
- ✅ Stripe Checkout sessions (hosted, PCI-compliant)
- ✅ Email templates (3 designs: invoice, reminder, confirmation)
- ✅ Webhook signature verification (SHA256)
- ✅ Cron job orchestration (Payment reminders, session cleanup, stats)
- ✅ Invoice status automation (pending → paid)
- ✅ Reminder escalation (max 3 + admin notification)
- ✅ Dashboard columns (email_sent_at, reminder_count, manual reminder button)
- ✅ API endpoints (full CRUD + payment tracking)
- ✅ Error handling & logging

---

## 🐛 Troubleshooting

### "NaN" in Payment Amount
- **Cause**: Amount not parsed/validated
- **Fix**: Check `backend/services/paymentService.js` line ~40
  ```javascript
  const amount = parseFloat(invoice.total_ttc);
  if (isNaN(amount)) throw new Error('Invalid amount');
  ```

### CardElement Not Accepting Input
- **Cause**: CSS variables not resolved in Stripe iframe
- **Fix**: Use hardcoded hex colors in `frontend/pages/payment/Payment.jsx`
  ```javascript
  color: '#424770'  // Not var(--text-primary)
  ```

### Webhook Not Received
- **Cause**: ngrok URL wrong OR backend not listening
- **Fix**: 
  1. Check ngrok is running: `ngrok http 5000`
  2. Verify URL in Stripe Dashboard matches ngrok forwarding URL
  3. Check `STRIPE_WEBHOOK_SECRET` in `.env`

### Cron Job Not Running
- **Cause**: Backend not launched OR cron not initialized
- **Fix**: 
  1. Ensure `npm run dev` is running at 9:00 AM
  2. Check logs: `✅ Cron jobs initialized`
  3. Or trigger manually: `POST /api/admin/jobs/payment-reminders`

---

## 📞 Support & Documentation

| Issue | Documentation |
|-------|---------------|
| Setup & Installation | [INSTALLATION_STEPS.md](docs/INSTALLATION_STEPS.md) |
| Webhooks & ngrok | [WEBHOOK_NGROK_SETUP.md](docs/WEBHOOK_NGROK_SETUP.md) |
| Architecture Overview | [PAYMENT_WORKFLOW_SUMMARY.md](docs/PAYMENT_WORKFLOW_SUMMARY.md) |
| API Reference | [API_ENDPOINTS.md](docs/API_ENDPOINTS.md) |

---

## 📊 Tech Stack

| Layer | Technology | Purpose |
|-------|-----------|---------|
| **Frontend** | React 19, Router 7, Bootstrap 5 | Modern, responsive UI |
| **Backend** | Express 4, Node.js | REST API |
| **Database** | MySQL 5.7+ | Data persistence |
| **Auth** | JWT + bcrypt | Secure authentication |
| **Payments** | Stripe | Payment processing |
| **Email** | Nodemailer + SMTP | Automated emails |
| **Scheduling** | node-cron | Cron jobs (reminders, cleanup) |
| **QR Codes** | qrcode npm | Mobile payments |
| **PDF** | pdfkit | Invoice generation |

---

## 🎯 Roadmap

### Phase 1: ✅ Complete
- Invoice creation with auto-email
- Payment links & QR codes
- Stripe Checkout integration
- Webhook handling
- Cron job reminders

### Phase 2: Future
- SMS reminders (Twilio)
- Payment analytics
- Signature capture
- Split payments
- Dunning management
- Production deployment

---

## 📝 License

Proprietary - Mini ERP System

---

## ✅ Verification Checklist

Before going live, ensure:

- [ ] Database migration applied (8 new columns)
- [ ] Backend npm install completed (qrcode, node-cron)
- [ ] .env files configured (Stripe + Email)
- [ ] Backend npm run dev → ✅ Cron jobs initialized
- [ ] Frontend npm start → App loaded
- [ ] Stripe API keys valid (TEST mode)
- [ ] ngrok running and webhook configured
- [ ] Test invoice created → email received
- [ ] Payment processed → webhook received
- [ ] Invoice status updated to "paid"
- [ ] Confirmation email received

**All green?** System is ready! 🚀

---

**Last updated**: 2026-04-10  
**Maintainers**: Mini-ERP Team
