# 🚀 Deployment Guide: Production Setup

## 📋 Pre-Deployment Checklist

- [ ] All tests passing
- [ ] Code reviewed and merged
- [ ] Environment variables documented
- [ ] Database backed up
- [ ] SSL certificate ready
- [ ] Domain configured
- [ ] Stripe account upgraded to production
- [ ] Email provider ready
- [ ] Monitoring configured

---

## 🏭 Production Environment Setup

### 1. Server Requirements

**Minimum Specs**:
- RAM: 2GB
- CPU: 2 cores
- Storage: 50GB SSD
- Uptime: 99.9% (use managed hosting)

**Recommended Platforms**:
- Heroku (easiest, managed)
- AWS EC2 + RDS
- DigitalOcean (simple VPS)
- Render (modern alternative)
- Railway (containerized)

### 2. Database Setup (AWS RDS Example)

```bash
# Create RDS MySQL instance
# - Engine: MySQL 8.0
# - Instance: db.t3.micro (free tier) or larger
# - Storage: 100GB with autoscaling
# - Backup retention: 30 days
# - Multi-AZ: Yes (for high availability)

# Connection string
mysql -h mini-erp.c2q3m.us-east-1.rds.amazonaws.com \
  -u admin \
  -p < database.sql

# Apply migration
mysql -h mini-erp.c2q3m.us-east-1.rds.amazonaws.com \
  -u admin \
  -p mini_erp < backend/migrations/001_add_payment_tracking.sql
```

### 3. Backend Deployment (Heroku Example)

```bash
# 1. Install Heroku CLI
npm install -g heroku

# 2. Login
heroku login

# 3. Create app
heroku create mini-erp-api

# 4. Add Buildpack
heroku buildpacks:add heroku/nodejs

# 5. Set environment variables
heroku config:set NODE_ENV=production
heroku config:set DB_HOST=mini-erp.c2q3m.us-east-1.rds.amazonaws.com
heroku config:set DB_USER=admin
heroku config:set DB_PASSWORD=your_secure_password
heroku config:set DB_NAME=mini_erp
heroku config:set JWT_SECRET=your_super_secret_key_production
heroku config:set STRIPE_SECRET_KEY=sk_live_your_live_key
heroku config:set STRIPE_PUBLIC_KEY=pk_live_your_live_key
heroku config:set STRIPE_WEBHOOK_SECRET=whsec_live_your_webhook_secret
heroku config:set SMTP_HOST=smtp.gmail.com
heroku config:set SMTP_USER=noreply@yourdomain.com
heroku config:set SMTP_PASS=your_app_password
heroku config:set APP_URL=https://app.yourdomain.com
heroku config:set CORS_ORIGIN=https://app.yourdomain.com

# 6. Deploy
git push heroku main

# 7. View logs
heroku logs --tail
```

### 4. Frontend Deployment (Vercel Example)

```bash
# 1. Connect GitHub repository
# Visit: https://vercel.com/new

# 2. Configure
# - Build command: npm run build:frontend
# - Output directory: frontend/dist
# - Root directory: ./ (or ./frontend)

# 3. Environment variables in Vercel Dashboard
REACT_APP_API_URL=https://api.yourdomain.com/api
REACT_APP_STRIPE_PUBLIC_KEY=pk_live_...

# 4. Custom domain
# Add CNAME record pointing to Vercel
# Wait for SSL certificate (auto)
```

---

## 🔒 Security Configuration

### 1. SSL/TLS Certificate

```bash
# Get free certificate with Let's Encrypt
# (Most hosting providers include this)

# Or use AWS Certificate Manager
# - Request certificate for:
#   - app.yourdomain.com
#   - api.yourdomain.com
# - Validate via DNS CNAME

# Enforce HTTPS redirect
# backend/server.js:
app.use((req, res, next) => {
  if (req.header('x-forwarded-proto') !== 'https') {
    res.redirect(`https://${req.header('host')}${req.url}`);
  }
  next();
});
```

### 2. Environment Variables (Secure)

**Never commit secrets!** Use:
- Heroku Config Vars
- AWS Secrets Manager
- Vercel Environment Variables
- HashiCorp Vault
- 1Password Secrets Automation

```bash
# Example: AWS Secrets Manager
aws secretsmanager create-secret \
  --name mini-erp/db-password \
  --secret-string "your_secure_password"

# Retrieve in Node.js
const AWS = require('aws-sdk');
const client = new AWS.SecretsManager();
const secret = await client.getSecretValue({ 
  SecretId: 'mini-erp/db-password' 
}).promise();
```

### 3. API Security Headers

```javascript
// backend/server.js
const helmet = require('helmet');

app.use(helmet()); // Sets security headers

// CORS configuration
app.use(cors({
  origin: process.env.CORS_ORIGIN,
  credentials: true,
  optionsSuccessStatus: 200
}));

// Rate limiting
const rateLimit = require('express-rate-limit');
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 min
  max: 100 // 100 requests per 15 min
});

app.use('/api/', limiter);
```

### 4. Database Security

```sql
-- Create read-only user for queries
CREATE USER 'app-user'@'%' IDENTIFIED BY 'secure_password';
GRANT SELECT, INSERT, UPDATE, DELETE ON mini_erp.* TO 'app-user'@'%';

-- Create admin user for migrations
CREATE USER 'admin-user'@'%' IDENTIFIED BY 'admin_secure_password';
GRANT ALL PRIVILEGES ON mini_erp.* TO 'admin-user'@'%';

-- Remove default users
DROP USER 'root'@'localhost';
DROP USER ''@'localhost';
DROP USER ''@'%';

-- Enforce SSL for DB connections
REQUIRE SSL;
```

---

## 📬 Email Service Configuration

### Gmail (Free, Limited)
```env
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=noreply@yourdomain.com
SMTP_PASS=your_app_password     # Generate at myaccount.google.com/apppasswords
SMTP_FROM="Mini-ERP" <noreply@yourdomain.com>
```

### SendGrid (Professional)
```env
SMTP_HOST=smtp.sendgrid.net
SMTP_PORT=587
SMTP_USER=apikey
SMTP_PASS=SG.xxx...             # API key from SendGrid
SMTP_FROM="Mini-ERP" <noreply@yourdomain.com>
```

### AWS SES (Scalable)
```javascript
const nodemailer = require('nodemailer');
const aws = require('aws-sdk');

const transporter = nodemailer.createTransport({
  SES: new aws.SES({
    accessKeyId: process.env.AWS_ACCESS_KEY_ID,
    secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
    region: 'us-east-1'
  })
});
```

---

## 💳 Stripe Production Setup

### 1. Upgrade to Live Keys

```bash
# 1. Stripe Dashboard: Settings → API Keys
# 2. Switch to "Live" tab
# 3. Copy Live Keys:
STRIPE_SECRET_KEY=sk_live_xxx...
STRIPE_PUBLIC_KEY=pk_live_xxx...
```

### 2. Configure Production Webhook

```bash
# 1. Stripe Dashboard → Webhooks
# 2. Add endpoint:
#    URL: https://api.yourdomain.com/api/webhooks/stripe
#    Events: checkout.session.completed, payment_intent.succeeded, charge.failed
# 3. Copy Signing Secret:
STRIPE_WEBHOOK_SECRET=whsec_live_xxx...
```

### 3. Stripe Account Requirements

- ✅ Business verified
- ✅ Bank account connected
- ✅ Address & contact info
- ✅ Website & privacy policy
- ✅ Terms of service accepted

---

## 📊 Monitoring & Logging

### 1. Application Logs

```javascript
// backend/server.js
const winston = require('winston');

const logger = winston.createLogger({
  level: 'info',
  format: winston.format.json(),
  transports: [
    new winston.transports.File({ filename: 'error.log', level: 'error' }),
    new winston.transports.File({ filename: 'combined.log' })
  ]
});

if (process.env.NODE_ENV !== 'production') {
  logger.add(new winston.transports.Console({
    format: winston.format.simple()
  }));
}

// Log important events
logger.info('Invoice created', { invoiceId: 15, amount: 240 });
logger.error('Webhook signature invalid', { event: 'checkout.session.completed' });
```

### 2. Error Tracking (Sentry)

```bash
npm install @sentry/node

# backend/server.js
const Sentry = require("@sentry/node");

Sentry.init({
  dsn: process.env.SENTRY_DSN,
  environment: process.env.NODE_ENV,
  tracesSampleRate: 1.0
});

app.use(Sentry.Handlers.requestHandler());
app.use(Sentry.Handlers.errorHandler());
```

### 3. Performance Monitoring

```javascript
// Track slow queries
const query = (sql, values) => {
  const startTime = Date.now();
  return db.query(sql, values).then(result => {
    const duration = Date.now() - startTime;
    if (duration > 1000) { // > 1 second
      logger.warn('Slow query', { sql, duration });
    }
    return result;
  });
};
```

### 4. Alerts

```bash
# Slack integration for critical errors
# Heroku → Settings → Slack integration

# Or use third-party service:
# - PagerDuty (on-call alerts)
# - OpsGenie (team notifications)
# - Datadog (comprehensive monitoring)
```

---

## 🔄 CI/CD Pipeline

### GitHub Actions Workflow

```yaml
# .github/workflows/deploy.yml
name: Deploy to Production

on:
  push:
    branches: [main]

jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      - uses: actions/setup-node@v3
      - run: npm install
      - run: npm run test:backend
      - run: npm run test:frontend

  deploy:
    needs: test
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      - uses: akhileshns/heroku-deploy@v3.12.12
        with:
          heroku_api_key: ${{ secrets.HEROKU_API_KEY }}
          heroku_app_name: "mini-erp-api"
          heroku_email: ${{ secrets.HEROKU_EMAIL }}
      
      - uses: vercel/action@main
        with:
          vercel-token: ${{ secrets.VERCEL_TOKEN }}
          vercel-org-id: ${{ secrets.VERCEL_ORG_ID }}
          vercel-project-id: ${{ secrets.VERCEL_PROJECT_ID }}
```

---

## 🚨 Backup & Disaster Recovery

### 1. Database Backups

```bash
# Daily automated backups (AWS RDS)
# AWS RDS → Automated backups
# - Retention: 30 days
# - Multi-AZ: Yes

# Manual backup
aws rds create-db-snapshot \
  --db-instance-identifier mini-erp \
  --db-snapshot-identifier mini-erp-backup-2026-04-10
```

### 2. Restore from Backup

```bash
# Restore to new instance
aws rds restore-db-instance-from-db-snapshot \
  --db-instance-identifier mini-erp-restore \
  --db-snapshot-identifier mini-erp-backup-2026-04-10

# Or restore on same instance (downtime)
# Use AWS console
```

### 3. File Backups

```bash
# Backup PDFs and uploads
aws s3 sync ./uploads s3://mini-erp-backups/uploads/ --delete

# Restore from S3
aws s3 sync s3://mini-erp-backups/uploads/ ./uploads/
```

---

## 🧪 Pre-Launch Testing

### 1. Load Testing

```bash
# Install artillery
npm install -g artillery

# artillery.yml
config:
  target: "https://api.yourdomain.com"
  phases:
    - duration: 60
      arrivalRate: 10  # 10 requests/sec

scenarios:
  - name: "Payment Workflow"
    flow:
      - post:
          url: "/api/invoices"
          json: { client_id: 5, items: [...] }

# Run test
artillery run artillery.yml
```

### 2. Stripe Webhook Testing

```bash
# Test webhook signature verification
# Use Stripe Dashboard → Webhooks → Send test event

# Verify backend received and processed:
# 1. Check logs for "🔔 Webhook Stripe reçu"
# 2. Check DB for updated invoice status
```

### 3. Email Testing

```bash
# Send test invoice to yourself
POST /api/invoices
{
  "client_id": 5,
  "due_date": "2026-05-10",
  "items": [...]
}

# Verify email received with:
# - PDF attachment
# - QR code image
# - Payment link button
# - Professional formatting
```

---

## 📈 Performance Optimization

### 1. Database Indexing

```sql
-- Verify indexes are created
SHOW INDEX FROM invoices;

-- Expected indexes:
-- - PRIMARY (id)
-- - idx_company_id (for tenant isolation)
-- - idx_payment_token (for payment links)
-- - idx_email_sent (for cron job)
-- - idx_reminder_count (for suivi)
-- - idx_overdue_pending (for reminders)
```

### 2. Query Caching

```javascript
// Use Redis for frequent queries
const redis = require('redis');
const client = redis.createClient({
  host: process.env.REDIS_HOST,
  port: 6379
});

// Cache invoice stats
app.get('/api/invoices/stats', async (req, res) => {
  const cacheKey = 'invoice-stats';
  const cached = await client.get(cacheKey);
  
  if (cached) {
    return res.json(JSON.parse(cached));
  }
  
  const stats = await getStats();
  await client.setex(cacheKey, 3600, JSON.stringify(stats)); // Cache 1 hour
  res.json(stats);
});
```

### 3. CDN for Static Files

```bash
# Use CloudFront or Cloudflare for:
# - Frontend assets (JS, CSS)
# - QR code images
# - PDF files

# .env
CDN_URL=https://cdn.yourdomain.com

# backend/services/emailTemplates.js
const qrImage = `<img src="${process.env.CDN_URL}/qr-codes/${invoice.id}.png" />`;
```

---

## 🔧 Maintenance Tasks

### Weekly
- [ ] Check logs for errors
- [ ] Review failed payments
- [ ] Monitor response times

### Monthly
- [ ] Review database size
- [ ] Check backup completion
- [ ] Update dependencies (npm update)
- [ ] Review Stripe charges

### Quarterly
- [ ] Security audit
- [ ] Performance optimization
- [ ] Disaster recovery drill
- [ ] User feedback review

---

## 📞 Emergency Procedures

### Webhook Not Working

```bash
# 1. Check ngrok/tunnel is active
# 2. Verify STRIPE_WEBHOOK_SECRET in .env
# 3. Check backend logs for errors
# 4. Retry webhook from Stripe Dashboard:
#    Webhooks → Endpoint → Send test event

# If production:
# 1. Check Heroku/server logs
# 2. Verify SSL certificate
# 3. Check firewall rules
# 4. Restart service
```

### Payment Stuck

```bash
# 1. Check Stripe Dashboard for session status
# 2. Query database:
SELECT * FROM invoices WHERE stripe_session_id = 'cs_test_...';

# 3. Manually update if needed:
UPDATE invoices SET status = 'paid', paid_at = NOW() WHERE id = 123;

# 4. Send confirmation email manually:
POST /api/invoices/123/send-email
```

### Email Not Sent

```bash
# 1. Check SMTP credentials in .env
# 2. Test SMTP connection:
telnet smtp.gmail.com 587

# 3. Check Gmail logs (if using Gmail)
# 4. Verify recipient email is valid
# 5. Check spam folder

# 6. Resend:
POST /api/invoices/123/send-email
```

---

## ✅ Post-Launch Checklist

- [ ] App loading without errors
- [ ] Authentication working
- [ ] Invoices can be created
- [ ] Emails sending correctly
- [ ] Stripe payments working
- [ ] Webhooks receiving events
- [ ] Database backups running
- [ ] Logs being collected
- [ ] Monitoring alerts active
- [ ] SSL certificate valid
- [ ] Domain DNS pointing to app

---

## 📚 Deployment Resources

- Heroku Docs: https://devcenter.heroku.com/
- Vercel Docs: https://vercel.com/docs
- AWS Documentation: https://docs.aws.amazon.com/
- Stripe Production: https://stripe.com/docs/keys
- Node.js Best Practices: https://nodejs.org/en/docs/guides/nodejs-performance/

---

## 🎯 Success Criteria

✅ All users can access app  
✅ Invoices created → emails sent within 2 min  
✅ Payments processed → webhook confirmed within 10 sec  
✅ No errors in production logs  
✅ < 1% failed transactions  
✅ < 500ms response time  
✅ 99.9% uptime (30 sec downtime max per month)  

---

**Deployment Ready!** 🚀
