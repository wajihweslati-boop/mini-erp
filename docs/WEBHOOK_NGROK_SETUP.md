# 🔔 Guide: Setup Stripe Webhooks en Local (ngrok)

## Problème
Stripe doit envoyer des webhooks à votre serveur local. Or, localhost:5000 n'est pas accessible depuis Internet.

**Solution**: Utiliser **ngrok** pour créer un tunnel public vers votre localhost.

---

## 🚀 Étape 1: Installer ngrok

### Option A: Téléchargement Direct
```bash
# Windows
# 1. Télécharger: https://ngrok.com/download
# 2. Extraire et ajouter au PATH

# Ou via Chocolatey
choco install ngrok

# Ou via npm
npm install -g ngrok
```

### Option B: Via Package Manager
```bash
# macOS
brew install ngrok

# Linux
wget https://bin.equinox.io/c/bNyj1mQVY4c/ngrok-v3-stable-linux-amd64.zip
unzip ngrok-v3-stable-linux-amd64.zip
./ngrok http 5000
```

---

## 🔐 Étape 2: Authentifier ngrok

```bash
# 1. S'inscrire sur https://dashboard.ngrok.com
# 2. Récupérer le token d'authentification
# 3. Exécuter:

ngrok authtoken YOUR_AUTH_TOKEN_HERE
```

---

## 📌 Étape 3: Démarrer ngrok

```bash
# Terminal 1: Démarrer ngrok (tourne sur port 5000)
ngrok http 5000

# Output:
# ngrok                                   (Ctrl+C to quit)
#
# Session Status                online
# Account                       you@example.com (Plan: Free)
# Version                       3.3.5
# Region                        eu,ua,as,au
# Latency                       50ms
# Web Interface                 http://127.0.0.1:4040
# Forwarding                    https://abc123def456.ngrok.io -> http://localhost:5000

# 👉 URL PUBLIQUE: https://abc123def456.ngrok.io
```

Gardez ce terminal ouvert!

---

## 🎯 Étape 4: Configurer Stripe Dashboard

### 4.1: Ajouter le Webhook

1. Aller sur: https://dashboard.stripe.com/webhooks
2. Cliquer: "Add an endpoint"
3. Remplir:
   - **Endpoint URL**: `https://abc123def456.ngrok.io/api/webhooks/stripe`
   - **Events to send**: 
     - ✅ `checkout.session.completed`
     - ✅ `payment_intent.succeeded`
     - ✅ `charge.failed`
   - Cliquer: "Create endpoint"

### 4.2: Copier le Signing Secret

1. Dans le dashboard, voir le webhook créé
2. Cliquer dessus pour voir les détails
3. Copier: "Signing secret"
   ```
   whsec_test_abc123...
   ```
4. Coller dans `.env`:
   ```
   STRIPE_WEBHOOK_SECRET=whsec_test_abc123...
   ```

---

## 🏃 Étape 5: Lancer l'Application

```bash
# Terminal 1: ngrok (toujours ouvert)
ngrok http 5000

# Terminal 2: Backend
cd backend
npm install
npm run dev
# Logs: ✅ MySQL connecté, Cron jobs initialisés, etc.

# Terminal 3: Frontend
cd frontend
npm install
npm start
# App accessible: http://localhost:3000
```

---

## ✅ Étape 6: Tester le Webhook

### Test 1: Via Stripe Dashboard

1. https://dashboard.stripe.com/webhooks
2. Voir votre endpoint
3. Cliquer: "Send test event"
4. Sélectionner: "checkout.session.completed"
5. Cliquer: "Send test event"

**Vérifier**: Terminal backend doit afficher:
```
🔔 Webhook Stripe reçu
✅ Signature valide | Event: checkout.session.completed
💳 Session complétée: cs_test_...
```

### Test 2: Via l'App

1. Créer une facture
2. Aller sur la page facture
3. Cliquer: "Payer" ou scanner QR code
4. Remplir Stripe Checkout avec:
   - **Carte**: `4242 4242 4242 4242`
   - **Exp**: `12/25`
   - **CVC**: `123`
   - **Postal**: `12345`
5. Cliquer: "Pay"

**Résultat attendu**:
- Webhook reçu et traité ✅
- Facture status = `"paid"` ✅
- Email confirmation envoyé ✅

---

## 🐛 Dépannage

### Webhook non reçu
```
❌ ERREUR: "Webhook endpoint returned a non 2xx status code: 404"
```

**Solutions**:
1. Vérifier que l'URL dans Stripe est correcte: `https://abc123.ngrok.io/api/webhooks/stripe`
2. Vérifier que le backend tourne: `npm run dev`
3. Vérifier les logs du backend: `🔔 Webhook reçu`
4. Redémarrer ngrok et Stripe (créer nouveau endpoint)

### Signature invalide
```
❌ ERREUR: "Webhook Error: No matching signing secret found"
```

**Solutions**:
1. Vérifier `STRIPE_WEBHOOK_SECRET` dans `.env`
2. Copier exact le secret depuis Stripe (pas de typo)
3. Redémarrer backend: `npm run dev`

### ngrok ne trouve pas le port 5000
```
❌ ERREUR: "Port not open"
```

**Solutions**:
1. Vérifier que backend tourne: `http://localhost:5000`
2. Vérifier PORT dans `.env`: doit être `5000`
3. Tuer le processus: `lsof -i :5000` puis `kill -9 PID`

---

## 📱 URLs de Test Stripe

```javascript
// Cartes de TEST (mode Test, jamais facturées)

// Réussite
4242 4242 4242 4242

// Authentification 3D Secure requise
4000 0025 0000 3155

// Carte déclinée
4000 0000 0000 0002

// Expiration past
4000 0000 0000 0069

// Zip échoue
4000 0000 0000 0010
```

---

## 📊 Cron Jobs

Les jobs cron s'exécutent sans ngrok:

| Job | Schedule | Action |
|-----|----------|--------|
| Payment Reminders | 0 9 * * * | Envoyer rappels overdue |
| Clean Sessions | 0 0 * * * | Supprimer anciennes sessions |
| Weekly Stats | 0 8 * * 1 | Stats hebdo (lundi 8h) |

Pour tester localement:

```javascript
// backend/jobs/paymentReminders.js
// Importer et appeler:

const { sendPaymentReminders } = require('./jobs/paymentReminders');

// Test manual
await sendPaymentReminders();
// Output: ✅ Job complété: X rappels, Y notifications admin
```

---

## 🔄 Flux Complet de Test

```
1. Créer une facture
   └─> Auto: lien paiement + QR + email envoyé

2. Attendre 7 jours (ou modifier due_date pour test)
   └─> 9h du jour: cron job envoie rappel

3. Client clique lien ou scanne QR
   └─> Redirection Stripe Checkout

4. Paiement réussi
   └─> Stripe envoie webhook

5. Webhook traité (signature vérifiée)
   └─> Facture mise à jour (status=paid)
   └─> Email confirmation envoyé
```

---

## 🚀 Production (avec domaine réel)

Quand vous déployez en production:

```env
# .env Production
APP_URL=https://votre-domain.com
STRIPE_WEBHOOK_SECRET=whsec_live_...  # Secret LIVE de Stripe

# Webhook URL: https://votre-domain.com/api/webhooks/stripe
```

✅ Plus besoin de ngrok!

---

## 📚 Ressources

- Stripe Webhooks: https://stripe.com/docs/webhooks
- ngrok Docs: https://ngrok.com/docs
- Stripe Testing: https://stripe.com/docs/testing
- Node-cron: https://www.npmjs.com/package/node-cron

---

## ✅ Checklist

- [ ] ngrok installé et authentifié
- [ ] Backend configure avec STRIPE_WEBHOOK_SECRET
- [ ] Frontend configuré avec STRIPE_PUBLIC_KEY
- [ ] Webhook endpoint créé dans Stripe Dashboard
- [ ] Test webhook depuis Stripe Dashboard = succès
- [ ] Test paiement complet = succès
- [ ] Cron jobs initialises au démarrage backend
- [ ] Emails de confirmation reçus

Bon test! 🚀
