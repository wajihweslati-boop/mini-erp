# 📡 API Endpoints: Référence Complète

## Vue d'Ensemble

| Catégorie | Count | Endpoints |
|-----------|-------|-----------|
| **Factures** | 8 | GET, POST, PUT, DELETE, Stats, Overdue, Email, Reminders |
| **Webhooks** | 1 | POST Stripe webhook |
| **Payment** | 2 | GET payment token, GET Stripe session |

---

## 🧾 Factures Endpoints

### 1. Créer une Facture (AUTO: Paiement)
```
POST /api/invoices
Authorization: Bearer <token>
Content-Type: application/json

Body:
{
  "client_id": 5,
  "due_date": "2026-04-30",
  "items": [
    { "product_id": 2, "quantity": 2, "unit_price": 50 },
    { "product_id": 3, "quantity": 1, "unit_price": 100 }
  ],
  "notes": "Facture 1er trimestre"
}

Response (201 Created):
{
  "success": true,
  "data": {
    "id": 15,
    "invoice_number": "INV-2026-0015",
    "status": "pending",
    "total_ht": 200,
    "tax": 40,
    "total_ttc": 240,
    "client": {
      "id": 5,
      "nom": "Client SARL",
      "email": "contact@client.fr"
    },
    "payment_link_token": "xK3pL8mN9qR2sT5uV7wX0yZ1aB3cD5eF6gH8iJ0kL2mN4oP6qR8sT",
    "qr_code_data": "data:image/png;base64,iVBORw0KGgoAAAANS...",
    "stripe_session_id": "cs_test_abc123...",
    "email_sent_at": "2026-04-10T10:30:45Z",
    "reminder_count": 0,
    "created_at": "2026-04-10T10:30:00Z"
  },
  "message": "✅ Facture créée et email envoyé"
}

Backend Logic:
  1. Créer facture + items en BD
  2. Générer payment_link_token (base62 unique)
  3. Générer QR code (PNG base64)
  4. Créer session Stripe Checkout
  5. Envoyer email avec PDF + QR + lien
  6. Mettre à jour email_sent_at
  7. Commit transaction
```

### 2. Récupérer Toutes les Factures
```
GET /api/invoices?page=1&limit=20&status=pending
Authorization: Bearer <token>

Response (200 OK):
{
  "success": true,
  "data": [
    {
      "id": 15,
      "invoice_number": "INV-2026-0015",
      "status": "pending",
      "client": { "nom": "Client SARL", "email": "..." },
      "total_ttc": 240,
      "due_date": "2026-04-30",
      "email_sent_at": "2026-04-10T10:30:45Z",
      "last_reminder_at": null,
      "reminder_count": 0,
      "payment_link_token": "xK3pL8mN9q...",
      "created_at": "2026-04-10T10:30:00Z"
    },
    ...
  ],
  "pagination": {
    "page": 1,
    "limit": 20,
    "total": 47,
    "pages": 3
  }
}

Query Params:
  - page: numero page (default: 1)
  - limit: elements par page (default: 20, max: 100)
  - status: filter par status (pending, paid, draft, cancelled)
  - sort: tri (created_at, due_date, total_ttc)
```

### 3. Récupérer une Facture (ID)
```
GET /api/invoices/:id
Authorization: Bearer <token>

Response (200 OK):
{
  "success": true,
  "data": {
    "id": 15,
    "invoice_number": "INV-2026-0015",
    "status": "pending",
    "client": {
      "id": 5,
      "nom": "Client SARL",
      "email": "contact@client.fr",
      "phone": "+33 6 XX XX XX XX",
      "address": "10 rue de Paris, 75000 Paris"
    },
    "items": [
      {
        "id": 1,
        "product": { "name": "Consultation", "reference": "CONS-001" },
        "quantity": 2,
        "unit_price": 50,
        "line_total": 100
      }
    ],
    "total_ht": 200,
    "tax": 40,
    "total_ttc": 240,
    "due_date": "2026-04-30",
    "email_sent_at": "2026-04-10T10:30:45Z",
    "last_reminder_at": null,
    "reminder_count": 0,
    "payment_link_token": "xK3pL8mN9q...",
    "paid_at": null,
    "stripe_session_id": "cs_test_abc123...",
    "stripe_payment_intent_id": null,
    "created_at": "2026-04-10T10:30:00Z",
    "updated_at": "2026-04-10T10:30:00Z"
  }
}
```

### 4. Récupérer Facture par Payment Token (PUBLIC)
```
GET /api/invoices/payment/:token
No Authorization Required (lien public)

Params:
  :token = payment_link_token (ex: "xK3pL8mN9q...")

Response (200 OK):
{
  "success": true,
  "data": {
    "id": 15,
    "invoice_number": "INV-2026-0015",
    "status": "pending",
    "client": { "nom": "Client SARL", "email": "..." },
    "items": [...],
    "total_ttc": 240,
    "stripe_session_id": "cs_test_abc123...",
    "payment_link_token": "xK3pL8mN9q..."
  }
}

Error Cases:
  ❌ 404 Not Found: Token invalide OU facture supprimée
  ❌ 410 Gone: Facture déjà payée (status=paid)
  ❌ 400 Bad Request: Token expiré (> 24h old) - optionnel
```

### 5. Mettre à Jour Statut Facture
```
PUT /api/invoices/:id/status
Authorization: Bearer <token>
Content-Type: application/json

Body:
{
  "status": "paid"  // ou "draft", "pending", "cancelled"
}

Response (200 OK):
{
  "success": true,
  "data": {
    "id": 15,
    "status": "paid",
    "paid_at": "2026-04-15T14:22:30Z",
    "updated_at": "2026-04-15T14:22:30Z"
  }
}

Restrictions:
  - Seul admin/manager peut changer status
  - Si status='paid': reminder_count reset à 0
  - Email confirmation envoyé si status → 'paid'
```

### 6. Récupérer Statistiques Factures
```
GET /api/invoices/stats?period=month
Authorization: Bearer <token>

Query Params:
  - period: day, week, month, year (default: month)

Response (200 OK):
{
  "success": true,
  "data": {
    "total_invoices": 47,
    "total_pending": 12,
    "total_paid": 35,
    "total_revenue_ht": 45600,
    "total_revenue_ttc": 54720,
    "overdue_count": 5,
    "overdue_amount": 3200,
    "average_payment_delay": 8,  // jours
    "conversion_rate": 74.5,     // % factures payées
    "email_open_rate": 62,       // % emails lus (optionnel)
    "last_7_days": {
      "invoices_created": 3,
      "payments_received": 5,
      "reminders_sent": 2
    }
  }
}
```

### 7. Récupérer Factures Impayées (Overdue)
```
GET /api/invoices/overdue?days=7
Authorization: Bearer <token>

Query Params:
  - days: nombre de jours de retard minimum (default: 0)

Response (200 OK):
{
  "success": true,
  "data": [
    {
      "id": 15,
      "invoice_number": "INV-2026-0015",
      "client": { "nom": "Client SARL", "email": "..." },
      "total_ttc": 240,
      "due_date": "2026-04-30",
      "days_overdue": 10,
      "reminder_count": 1,
      "last_reminder_at": "2026-04-15T09:00:00Z",
      "contact_phone": "+33 6 XX XX XX XX"
    }
  ],
  "summary": {
    "total_overdue": 5,
    "total_amount_overdue": 3200
  }
}
```

### 8. Envoyer un Rappel Manuel
```
POST /api/invoices/:id/send-reminder
Authorization: Bearer <token>
Content-Type: application/json

Body: {} // Optionnel: { "force": true } ignore reminder_count >= 3

Response (200 OK):
{
  "success": true,
  "data": {
    "invoice_id": 15,
    "reminder_count": 2,
    "last_reminder_at": "2026-04-15T14:45:00Z",
    "email_sent": true,
    "message": "✅ Rappel #2/3 envoyé à contact@client.fr"
  }
}

Error Cases:
  ❌ 400 Bad Request: reminder_count >= 3 (max atteint)
  ❌ 400 Bad Request: status != 'pending' (facture payée)
  ❌ 400 Bad Request: email IS NULL (pas d'email client)
  ❌ 500 Server Error: Envoi email échoué (réessayer)
```

---

## 🪝 Webhooks Endpoints

### 1. Webhook Stripe (POST)
```
POST /api/webhooks/stripe
Content-Type: application/json
stripe-signature: t=<timestamp>,v1=<signature>

Body: Événement Stripe webhook (brut, non parsé)

Response (200 OK):
{
  "success": true,
  "received": true,
  "event_id": "evt_test_abc123"
}

Events Traités:
  ✅ checkout.session.completed
     └─> Mettre à jour facture: status='paid', paid_at, stripe_payment_intent_id
     └─> Envoyer email confirmation
     └─> Reset reminder_count=0

  ✅ payment_intent.succeeded (optionnel)
     └─> Double vérification du paiement

  ✅ charge.failed (optionnel)
     └─> Notifier client que carte déclinée

Error Cases:
  ❌ 400 Bad Request: stripe-signature header manquant
  ❌ 401 Unauthorized: Signature invalide (SHA256 ne match pas)
  ❌ 400 Bad Request: JSON malformé
  ❌ 500 Server Error: Erreur BD lors mise à jour

Security:
  ✅ Signature vérifiée via stripe.webhooks.constructEvent()
  ✅ Raw body utilisé (pas JSON parsé)
  ✅ Event ID logué pour idempotence
  ✅ Timestamp validé (< 5 min old)
```

---

## 💳 Payment Endpoints

### 1. Créer Session Stripe Checkout
```
GET /api/invoices/:token/checkout-session
No Authorization Required

Params:
  :token = payment_link_token

Response (200 OK):
{
  "success": true,
  "data": {
    "session_id": "cs_test_abc123...",
    "checkout_url": "https://checkout.stripe.com/pay/cs_test_abc123...",
    "expires_at": "2026-04-17T10:30:00Z"  // +24h
  }
}

Frontend Usage:
  // Redirection automatique
  window.location.href = response.data.checkout_url
```

---

## 📊 Admin / Cron Endpoints (Interne)

### 1. Déclencher Manuellement Cron Job (DEBUG)
```
POST /api/admin/jobs/payment-reminders
Authorization: Bearer <admin_token>
x-admin-secret: <ADMIN_SECRET>

Response (200 OK):
{
  "success": true,
  "data": {
    "job_name": "Payment Reminders",
    "executed_at": "2026-04-15T14:45:00Z",
    "invoices_checked": 47,
    "invoices_overdue": 12,
    "reminders_sent": 3,
    "admin_notifications": 1,
    "errors": 0,
    "duration_ms": 2450
  }
}

Usage: Pour debug ou forcer exécution hors du planning 9h
```

---

## 🔐 Header Requirements

### Authentication
```
Authorization: Bearer <jwt_token>

Obtenir token:
  POST /api/auth/login
  {
    "email": "manager@company.com",
    "password": "password123"
  }

Response:
  {
    "success": true,
    "data": {
      "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
      "user": { "id": 3, "role": "manager", ... }
    }
  }

Header:
  Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
```

### Content-Type
```
Content-Type: application/json

Pour tous les POST/PUT, sauf:
  - GET requests (pas de body)
  - Multipart (fichiers)
```

### Stripe Signature (Webhooks Only)
```
stripe-signature: t=<timestamp>,v1=<signature>

Auto-généré par Stripe
Validé via: stripe.webhooks.constructEvent(body, header, secret)
```

---

## 📈 Pagination & Filtering

### Exemple: Récupérer factures avec filters
```
GET /api/invoices?page=2&limit=10&status=pending&sort=-created_at

Query String:
  page=2              # Page 2
  limit=10            # 10 résultats par page
  status=pending      # Filter par status
  sort=-created_at    # Tri décroissant par date création
                      # - = descending, pas de - = ascending

Response:
{
  "success": true,
  "data": [...],
  "pagination": {
    "page": 2,
    "limit": 10,
    "total": 47,
    "pages": 5,
    "has_next": true,
    "has_prev": true
  }
}
```

---

## 🎯 Résumé par Rôle

### Manager
```
✅ Peut utiliser:
  - GET /api/invoices (voir toutes)
  - GET /api/invoices/:id
  - POST /api/invoices (créer + auto-email)
  - PUT /api/invoices/:id/status
  - POST /api/invoices/:id/send-reminder (rappel manuel)
  - GET /api/invoices/stats
  - GET /api/invoices/overdue

❌ Pas accès:
  - POST /api/webhooks/stripe (webhook automatique)
  - POST /api/admin/* (admin seulement)
```

### Commercial (Read-Only)
```
✅ Peut utiliser:
  - GET /api/invoices (liste)
  - GET /api/invoices/:id (détails)
  - GET /api/invoices/stats (stats)

❌ Pas accès:
  - POST /api/invoices (créer)
  - PUT /api/invoices
  - POST /api/invoices/:id/send-reminder
```

### Public (Payment Link)
```
✅ Peut utiliser:
  - GET /api/invoices/payment/:token (sans auth)
  - GET /api/invoices/:token/checkout-session (sans auth)

❌ Pas accès:
  - Anything else (no auth header)
```

---

## ⚠️ Error Responses

### Format Générique
```
{
  "success": false,
  "message": "Erreur lisible en français",
  "error": {
    "code": "INVOICE_NOT_FOUND",
    "status": 404,
    "details": "Invoice with ID 999 not found"
  }
}
```

### Erreurs Courantes

| Status | Code | Message |
|--------|------|---------|
| 400 | INVALID_REQUEST | Les données envoyées sont invalides |
| 401 | UNAUTHORIZED | Token manquant ou expiré |
| 403 | FORBIDDEN | Pas de permission pour cette action |
| 404 | NOT_FOUND | Ressource non trouvée |
| 409 | CONFLICT | Conflit (ex: facture existe déjà) |
| 500 | INTERNAL_ERROR | Erreur serveur |

### Exemple Erreur 400
```
Status: 400 Bad Request
{
  "success": false,
  "message": "La facture est déjà payée",
  "error": {
    "code": "INVOICE_ALREADY_PAID",
    "status": 400,
    "invoice_id": 15,
    "current_status": "paid",
    "paid_at": "2026-04-15T14:22:30Z"
  }
}
```

---

## 📝 Notes Importantes

1. **Tous les montants en centimes?**
   - Non, en unités (ex: 240 = 240€, pas 240 centimes)
   - Stripe converti internement en cents

2. **Dates format?**
   - ISO 8601: "2026-04-30T14:22:30Z"
   - Parse en backend avec new Date()

3. **Qui peut créer une facture?**
   - Manager ✅
   - Commercial ❌
   - Admin ✅

4. **Email envoyé automatiquement?**
   - OUI, lors POST /api/invoices
   - Si SMTP non configuré: erreur levée (facture non créée)

5. **Cron job = requis?**
   - OUI, pour rappels automatiques
   - Si backend éteint: cron n'exécute pas
   - Solution: PM2 ou Docker pour restart auto

---

## 🧪 Exemples cURL

### Créer facture
```bash
curl -X POST http://localhost:5000/api/invoices \
  -H "Authorization: Bearer TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "client_id": 5,
    "due_date": "2026-04-30",
    "items": [{"product_id": 2, "quantity": 2, "unit_price": 50}]
  }'
```

### Récupérer stats
```bash
curl http://localhost:5000/api/invoices/stats \
  -H "Authorization: Bearer TOKEN"
```

### Envoyer rappel manuel
```bash
curl -X POST http://localhost:5000/api/invoices/15/send-reminder \
  -H "Authorization: Bearer TOKEN" \
  -H "Content-Type: application/json" \
  -d '{}'
```

### Obtenir facture par token (public)
```bash
curl http://localhost:5000/api/invoices/payment/xK3pL8mN9q
```

---

## 📚 Ressources

- Stripe API: https://stripe.com/docs/api
- HTTP Status Codes: https://developer.mozilla.org/en-US/docs/Web/HTTP/Status
- REST Best Practices: https://restfulapi.net/

**Dernière mise à jour**: 2026-04-10
