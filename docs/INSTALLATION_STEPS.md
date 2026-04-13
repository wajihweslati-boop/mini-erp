# 🚀 Guide Installation Complet: Workflow Intelligent de Paiement

## 📋 Table des Matières
1. [Prérequis](#prérequis)
2. [Installation Backend](#installation-backend)
3. [Installation Frontend](#installation-frontend)
4. [Configuration Stripe](#configuration-stripe)
5. [Setup Webhooks (ngrok)](#setup-webhooks-ngrok)
6. [Tests Complets](#tests-complets)
7. [Dépannage](#dépannage)

---

## Prérequis

- **Node.js 16+**: https://nodejs.org/
- **MySQL 5.7+**: https://dev.mysql.com/downloads/
- **Compte Stripe**: https://stripe.com/ (gratuit pour tests)
- **ngrok**: https://ngrok.com/ (pour webhooks locaux)
- **Git**: https://git-scm.com/

### Vérifier l'installation

```bash
node --version        # v16+
npm --version         # 8+
mysql --version       # 5.7+
```

---

## Installation Backend

### Étape 1: Préparer la Base de Données

```bash
# 1. Créer la DB (si n'existe pas)
mysql -u root -p
# Dans MySQL:
CREATE DATABASE mini_erp CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
EXIT;

# 2. Appliquer la migration (ajoute 8 colonnes)
cd backend
mysql -u root -p mini_erp < migrations/001_add_payment_tracking.sql

# Vérifier les colonnes
mysql -u root -p mini_erp -e "DESCRIBE invoices;" | grep -E "payment_|stripe_|email_sent|reminder|paid_at"
```

### Étape 2: Configurer les Variables d'Environnement

```bash
cd backend

# 1. Copier template env
cp .env.example .env

# 2. Éditer .env avec vos identifiants
nano .env
# Ou sur Windows:
notepad .env

# Remplir (MINIMUM):
DB_HOST=localhost
DB_USER=root
DB_PASSWORD=your_password
DB_NAME=mini_erp
JWT_SECRET=your_super_secret_key

STRIPE_SECRET_KEY=sk_test_...        # De Stripe Dashboard
STRIPE_PUBLIC_KEY=pk_test_...
STRIPE_WEBHOOK_SECRET=whsec_test_... # Rempli plus tard

SMTP_HOST=smtp.gmail.com
SMTP_USER=your_email@gmail.com
SMTP_PASS=your_app_password

APP_URL=http://localhost:3000
```

### Étape 3: Installer les Dépendances

```bash
cd backend
npm install

# Vérifier les packages critiques
npm list | grep -E "stripe|node-cron|qrcode|nodemailer"
```

**Packages requis** (ajoutés si nécessaire):
```bash
npm install stripe@latest
npm install node-cron@latest
npm install qrcode@latest
npm install nodemailer@latest
npm install express-rate-limit  # Pour validation webhook
```

### Étape 4: Tester la Connexion Backend

```bash
npm run dev

# Attendre les logs:
# ✅ MySQL connecté à mini_erp
# ✅ JWT Secret configuré
# ✅ Email service initialisé
# ✅ Cron jobs initialisés
#   - Payment Reminders job scheduled: 0 9 * * *
#   - Session cleanup job scheduled: 0 0 * * *
#   - Weekly stats job scheduled: 0 8 * * 1
# 🚀 Serveur lancé sur http://localhost:5000
```

---

## Installation Frontend

### Étape 1: Configurer React

```bash
cd frontend

# 1. Copier ou créer .env.local
cat > .env.local << EOF
REACT_APP_API_URL=http://localhost:5000/api
REACT_APP_STRIPE_PUBLIC_KEY=pk_test_your_test_public_key
REACT_APP_ENVIRONMENT=development
EOF
```

### Étape 2: Installer les Dépendances Frontend

```bash
npm install

# Vérifier Stripe
npm list | grep stripe
```

### Étape 3: Tester le Frontend

```bash
npm start

# Attendre:
# ✅ Compiled successfully
# 🌐 http://localhost:3000
```

---

## Configuration Stripe

### Étape 1: Récupérer les Clés API

1. Aller sur: https://dashboard.stripe.com/
2. Se connecter avec votre compte Stripe
3. Mode Test (toggle en haut à droite) = **ON**
4. Aller dans: **Developers** → **API keys**

```
STRIPE_PUBLIC_KEY = pk_test_51...
STRIPE_SECRET_KEY = sk_test_51...
```

5. Copier ces clés dans `backend/.env`

### Étape 2: Tester la Connexion Stripe

```bash
# Dans backend/routes/invoiceRoutes.js, ajouter test endpoint:

router.get('/stripe-test', async (req, res) => {
  try {
    const account = await stripe.account.retrieve();
    res.json({ success: true, account: account.id });
  } catch (error) {
    res.json({ success: false, error: error.message });
  }
});

# Tester:
curl http://localhost:5000/api/invoices/stripe-test
# Réponse: { success: true, account: "acct_..." }
```

---

## Setup Webhooks (ngrok)

### Étape 1: Installer ngrok

```bash
# Windows
choco install ngrok

# macOS
brew install ngrok

# Linux
curl -s https://ngrok-agent.s3.amazonaws.com/ngrok-agent-v3-latest-linux-amd64.zip | unzip -
./ngrok http 5000
```

### Étape 2: Authentifier ngrok

```bash
# S'inscrire: https://dashboard.ngrok.com/signup
# Copier le token

ngrok authtoken YOUR_TOKEN_HERE
```

### Étape 3: Démarrer ngrok

```bash
# Terminal nouveau (garder backend et frontend ouverts)
ngrok http 5000

# Output:
# Forwarding    https://abc123def456.ngrok.io -> http://localhost:5000
```

**Copier l'URL publique**: `https://abc123def456.ngrok.io`

### Étape 4: Créer le Webhook Stripe

1. https://dashboard.stripe.com/webhooks
2. **Add an endpoint**
3. Endpoint URL: `https://abc123def456.ngrok.io/api/webhooks/stripe`
4. Events:
   - ✅ `checkout.session.completed`
   - ✅ `payment_intent.succeeded`
   - ✅ `charge.failed`
5. **Create endpoint**

### Étape 5: Copier le Signing Secret

1. Voir le webhook créé
2. Cliquer dessus → "Signing secret"
3. Copier `whsec_test_...`
4. Dans `backend/.env`:
   ```
   STRIPE_WEBHOOK_SECRET=whsec_test_...
   ```
5. Redémarrer le backend: `npm run dev`

---

## Tests Complets

### Test 1: Créer une Facture

```bash
# Via l'app: https://localhost:3000

1. Aller: "Invoices" → "Create"
2. Remplir:
   - Client: (sélectionner)
   - Items: (ajouter produits)
   - Amount: 100€
3. Cliquer: "Create Invoice"

# Backend logs doit afficher:
# ✅ Facture créée: INV-2026-0001
# 🔗 Lien paiement généré
# 🎲 QR code généré
# 💼 Email envoyé à client@example.com
```

### Test 2: Vérifier l'Email

```bash
# Vérifier Gmail (ou votre provider):
# Sujet: "Facture INV-2026-0001 - Paiement en ligne"
# Contenu:
#   - Numéro facture
#   - Montant TTC
#   - Bouton: "💳 Payer ma facture"
#   - QR code (image)
#   - Lien de paiement
```

### Test 3: Paiement via Stripe Checkout

```bash
# Via Email ou Dashboard:

1. Cliquer le lien "Payer ma facture" OU scanner QR code
2. Redirection → Stripe Checkout
3. Remplir:
   - Email: test@example.com
   - Carte: 4242 4242 4242 4242
   - Exp: 12/25
   - CVC: 123
   - Zip: 12345
4. Cliquer: "Pay"

# Stripe doit afficher: "Payment successful"
```

### Test 4: Webhook Reçu

```bash
# Backend logs:
🔔 Webhook Stripe reçu
✅ Signature valide | Event: checkout.session.completed
💳 Session complétée: cs_test_...
✅ Facture mise à jour: INV-2026-0001 → paid

# Gmail (client):
# Email confirmation: "Votre paiement a été reçu!"
```

### Test 5: Vérifier la Facture

```bash
# Dashboard invoices:
1. Voir INV-2026-0001
2. Status: "PAID" (au lieu de PENDING)
3. Date paiement remplie
4. Boutton "Rappel": disabled
```

### Test 6: Cron Job (Rappels)

```bash
# Modifier une facture ancienne (due_date: 7+ jours passé)
mysql -u root -p mini_erp << EOF
UPDATE invoices 
SET due_date = DATE_SUB(NOW(), INTERVAL 10 DAY), status = 'pending'
WHERE id = (SELECT id FROM invoices LIMIT 1);
EOF

# Attendre 9h du jour OR appeler manuellement:

# Endpoint: POST /api/invoices/:id/send-reminder
curl -X POST http://localhost:5000/api/invoices/1/send-reminder \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -H "Content-Type: application/json"

# Response:
# { success: true, message: "Rappel envoyé" }

# Backend logs:
# 🔔 Cron: Vérification factures overdue
# ✉️  Rappel #1 envoyé à client@example.com
```

---

## Dépannage

### ❌ "NaN" Payment Amount Error

**Cause**: Montant facture mal formaté

**Solution**:
```javascript
// backend/controllers/invoiceController.js
const amount = parseFloat(invoice.total_ht) + parseFloat(invoice.tax);
if (isNaN(amount)) throw new Error('Invalid amount');
```

### ❌ CardElement Not Accepting Input

**Cause**: CSS variables non résolvues dans iframe Stripe

**Solution**:
```javascript
// frontend Payment.jsx
const cardElement = stripe.elements().create('card', {
  style: {
    base: {
      color: '#424770',  // Hardcoded, pas var()
      fontFamily: 'Arial, sans-serif',
      fontSize: '16px',
    },
  },
});
```

### ❌ Webhook Signature Invalid

**Cause**: STRIPE_WEBHOOK_SECRET incorrect OU raw body modifié

**Solution**:
```javascript
// backend/routes/webhookRoutes.js
// Vérifier que getRawBody middleware s'exécute AVANT express.json()
app.use(getRawBody);
app.use(express.json());

// Redémarrer backend
npm run dev
```

### ❌ Cron Job N'exécute Pas

**Cause**: Serveur pas lancé à 9h OU job pas initialisé

**Solution**:
```bash
# backend/config/cron.js
console.log('Cron jobs initialisés:', cronJobs);

# Ou appeler manuelle:
node -e "
  const { sendPaymentReminders } = require('./jobs/paymentReminders');
  sendPaymentReminders().then(r => console.log(r));
"
```

### ❌ "Port 5000 Already in Use"

```bash
# Tuer le processus
lsof -i :5000
# Copier le PID
kill -9 <PID>

# Vérifier
lsof -i :5000  # Rien
```

### ❌ MySQL Connexion Erreur

```bash
# Vérifier MySQL est lancé
mysql -u root -p -e "SELECT 1;"

# Si non, démarrer:
# Windows: mysql.server start
# macOS: brew services start mysql
# Linux: sudo systemctl start mysql
```

---

## 📝 Fichiers de Configuration

### `backend/.env`
```env
# 🔐 CRITIQUE: Remplir avant démarrage
DB_HOST=localhost
DB_USER=root
DB_PASSWORD=***
DB_NAME=mini_erp
JWT_SECRET=***
STRIPE_SECRET_KEY=sk_test_***
STRIPE_WEBHOOK_SECRET=whsec_test_***
SMTP_USER=***@gmail.com
SMTP_PASS=***
APP_URL=http://localhost:3000
```

### `frontend/.env.local`
```env
REACT_APP_API_URL=http://localhost:5000/api
REACT_APP_STRIPE_PUBLIC_KEY=pk_test_***
```

---

## ✅ Checklist Finale

- [ ] MySQL lancé et DB créée
- [ ] Migration 001_add_payment_tracking.sql appliquée
- [ ] Backend npm install complété
- [ ] Backend .env rempli (DB + Stripe + Email)
- [ ] Backend `npm run dev` = serveur lancé
- [ ] Frontend npm install complété
- [ ] Frontend .env.local rempli
- [ ] Frontend `npm start` = app chargée
- [ ] ngrok lancé et URL copiée
- [ ] Webhook Stripe créé avec ngrok URL
- [ ] STRIPE_WEBHOOK_SECRET copié dans backend/.env
- [ ] Backend redémarré
- [ ] Facture créée = email reçu
- [ ] Paiement réussi = webhook reçu
- [ ] Facture status = "paid"
- [ ] Confirmation email reçu

---

## 🎓 Prochaines Étapes

1. **Tests manuels**: Parcourir tous les scénarios
2. **Modifier due_date**: Tester rappels automatiques
3. **Mode Production**: Activer clés LIVE Stripe
4. **Déploiement**: Heroku / AWS / Digital Ocean
5. **Monitoring**: Configurer alertes email

---

## 📞 Support

| Issue | Docs |
|-------|------|
| Webhooks | [WEBHOOK_NGROK_SETUP.md](./WEBHOOK_NGROK_SETUP.md) |
| Erreurs Paiement | [WEBHOOK_NGROK_SETUP.md#dépannage](./WEBHOOK_NGROK_SETUP.md#dépannage) |
| Configuration Stripe | https://stripe.com/docs |
| Node-cron | https://www.npmjs.com/package/node-cron |

**Dernier contrôle**: Tous les services lancés (backend, frontend, ngrok) + emails reçus = ✅ Ready to go!
