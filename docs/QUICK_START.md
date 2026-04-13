# ⚡ Quick Start: 40 Minutes Chrono

Lancez le système complet en **40 minutes max**.

---

## Phase 1: Database (10 min)

```bash
# Terminal 1: Setup DB

# 1. Create DB
mysql -u root -p < database.sql

# 2. Apply migration (CRITICAL)
mysql -u root -p mini_erp < backend/migrations/001_add_payment_tracking.sql

# 3. Verify (should see 8 new columns)
mysql -u root -p mini_erp -e "DESCRIBE invoices;" | grep payment
```

✅ Database ready

---

## Phase 2: Backend Config (5 min)

```bash
# Terminal 1 (continue)

# 1. Copy env template
cd backend
cp .env.example .env

# 2. Edit .env (use any editor)
# MINIMUM: Fill these
DB_HOST=localhost
DB_USER=root
DB_PASSWORD=your_password
DB_NAME=mini_erp
JWT_SECRET=any_random_string_here

STRIPE_SECRET_KEY=sk_test_   # Get from Stripe Dashboard
STRIPE_PUBLIC_KEY=pk_test_   # Get from Stripe Dashboard

SMTP_HOST=smtp.gmail.com
SMTP_USER=your_email@gmail.com
SMTP_PASS=your_app_password  # Gmail: https://myaccount.google.com/apppasswords

APP_URL=http://localhost:3000
```

```bash
# 3. Install packages
npm install qrcode node-cron

# 4. Start backend
npm run dev

# Wait for: ✅ Cron jobs initialized
```

✅ Backend running

---

## Phase 3: Frontend Setup (5 min)

```bash
# Terminal 2: New tab/window

# 1. Start frontend
cd frontend
npm start

# Wait for: ✅ Compiled successfully
# Visit: http://localhost:3000
```

✅ Frontend ready

---

## Phase 4: Stripe Webhooks (5 min)

```bash
# Terminal 3: New tab/window

# 1. Start ngrok
ngrok http 5000

# Copy the forwarding URL
# Example: https://abc123def456.ngrok.io
```

```
Now in Stripe Dashboard:
1. Go to: https://dashboard.stripe.com/webhooks
2. Click: "Add an endpoint"
3. URL: https://abc123def456.ngrok.io/api/webhooks/stripe
4. Events: 
   ✅ checkout.session.completed
5. Click: "Create endpoint"
6. See "Signing secret": whsec_test_...
7. Copy this secret
```

```bash
# Terminal 1: Add to backend/.env
STRIPE_WEBHOOK_SECRET=whsec_test_...

# Restart backend (Ctrl+C then npm run dev)
```

✅ Webhooks ready

---

## Phase 5: Test Payment Workflow (10 min)

### Test 1: Create Invoice
```
http://localhost:3000
→ Invoices
→ Create Invoice
Fill: Client (any), Items (add product), Amount (100)
Click: Create

Expected:
✅ Facture créée
✅ Email reçu (check Gmail)
✅ Email has PDF + QR + payment link
```

### Test 2: Pay
```
Click "Payer ma facture" button in email
Or: Scan QR code

Stripe Checkout opens
Card: 4242 4242 4242 4242
Exp: 12/25
CVC: 123
Zip: 12345
Click: Pay

Expected:
✅ "Payment successful" on Stripe
✅ Backend logs show webhook received
✅ Invoice status = "paid"
✅ Confirmation email received
```

### Test 3: Reminder (Optional)
```
Go to Invoices list
See new columns:
✅ email_sent_at
✅ reminder_count (shows 0/3)
✅ last_reminder_at
✅ 🔗 copy link button

Try: "Rappel Manuel" button (disabled for paid invoices)
```

✅ All working!

---

## ⚡ Troubleshooting

### ❌ Backend won't start
```
Error: Cannot find module 'qrcode'
Fix: npm install qrcode node-cron
```

### ❌ Email not received
```
Check: SMTP_USER, SMTP_PASS valid
Gmail? Use App Password (not regular password)
Test SMTP:
  telnet smtp.gmail.com 587
```

### ❌ Webhook not received
```
Check backend logs: "🔔 Webhook reçu"
If not:
  1. Verify ngrok URL in Stripe matches forwarding URL
  2. Check STRIPE_WEBHOOK_SECRET in .env
  3. Restart backend
```

### ❌ Payment amount shows "NaN"
```
Backend already fixed in migration
If issue: Check invoice total_ttc is number, not string
```

---

## 📊 What You Have

✅ Automated payment workflow  
✅ Email invoices with QR codes  
✅ Stripe Checkout integration  
✅ Webhook payment confirmation  
✅ Automatic invoice reminders  
✅ Dashboard tracking  
✅ API endpoints  
✅ Production-ready code  

---

## 📚 Full Docs (if needed)

- [INSTALLATION_STEPS.md](../docs/INSTALLATION_STEPS.md) - Detailed setup
- [WEBHOOK_NGROK_SETUP.md](../docs/WEBHOOK_NGROK_SETUP.md) - Webhook guide
- [API_ENDPOINTS.md](../docs/API_ENDPOINTS.md) - All endpoints
- [DEPLOYMENT.md](../docs/DEPLOYMENT.md) - Going live

---

## ✅ Success Checklist

- [ ] Database migration applied
- [ ] Backend npm run dev ✅ running
- [ ] Frontend npm start ✅ running
- [ ] ngrok ✅ running
- [ ] Stripe webhook configured
- [ ] Invoice created
- [ ] Email received with PDF + QR
- [ ] Payment successful
- [ ] Confirmation email received
- [ ] Invoice status = "paid"

**All checked?** System is live! 🚀

---

## 🎯 Next Steps

**Immediate:**
- Test with more invoices
- Try different products
- Test payment reminders (modify due_date)

**Before Going Live:**
- Switch to Stripe LIVE keys
- Test email with real SMTP
- Configure domain + SSL
- See DEPLOYMENT.md

---

**Time to complete:** ~40 minutes  
**Result:** Full payment automation system ready! ✨
