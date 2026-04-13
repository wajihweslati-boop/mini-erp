# 📧 Guide: Tester l'Envoi d'Emails

## ✅ Configuration Vérifiée

Le SMTP est **100% opérationnel** ✅ 

```
✓ EMAIL_USER: wajihweslati175@gmail.com
✓ SMTP_HOST: smtp.gmail.com
✓ SMTP_PORT: 587
✓ Email de test: ENVOYÉ AVEC SUCCÈS
```

---

## 🧪 Tester l'Envoi Automatique d'Email

### Étape 1: Créer une Facture (avec client ayant un email)

**Via Postman ou curl:**

```bash
POST http://localhost:5000/api/invoices
Authorization: Bearer <YOUR_TOKEN>
Content-Type: application/json

{
  "client_id": 1,
  "items": [
    {
      "description": "Service A",
      "quantity": 2,
      "price": 100
    }
  ],
  "subtotal": 200,
  "tva": 20,
  "discount": 0,
  "amount": 220,
  "invoice_date": "2026-04-11",
  "due_date": "2026-05-11",
  "notes": "Test email"
}
```

### Étape 2: Observer les Logs du Backend

Vous devriez voir:

```
✅ Facture créée: FACT-2026-0001
🔗 Payment token generated: abc123...
🎲 QR code generated
💳 Stripe session created: cs_test_...
✅ Invoice updated with payment data
✉️ Invoice email sent to client@example.com
```

### Étape 3: Vérifier la Boîte Email

L'email envoyé devrait contenir:
- ✅ Lien de paiement Stripe (bouton "Payer ma facture")
- ✅ QR code (image)
- ✅ Détails de la facture (montant, numéro, échéance)
- ✅ Informations de la société

---

## 🐛 Dépannage

### Problème: Email non reçu

**Vérification 1: Vérifier les logs du backend**
```
⏳ cd backend && npm run dev
```
Cherchez les lignes:
- `✉️ Invoice email sent to ...` (email envoyé)
- `❌ Email send failed` (erreur d'envoi)

**Vérification 2: Vérifier que le client a un email**
```sql
SELECT id, nom, email FROM clients WHERE id = 1;
```

**Vérification 3: Vérifier que EMAIL_PASS est correct**
- Gmail 2FA activé? Vous DEVEZ utiliser un mot de passe app (16 caractères)
- Voir: https://myaccount.google.com/apppasswords

### Problème: "Email send failed: Invalid credentials"

1. Allez sur: **https://myaccount.google.com/apppasswords**
2. Sélectionnez: **Mail** + **Windows**
3. Copiez le mot de passe (16 caractères)
4. Mettez à jour .env:
```
EMAIL_PASS=xxxxx yyyy zzzz aaaa
```
5. Redémarrez le backend

---

## 📝 Endpoint de Test Manuel

### Tester l'envoi d'email directement:

```bash
POST http://localhost:5000/api/invoices/test/send-email
Authorization: Bearer <YOUR_TOKEN>
Content-Type: application/json

{
  "email": "your-email@example.com"
}
```

**Réponse attendue:**
```json
{
  "success": true,
  "message": "Email de test envoyé!"
}
```

---

## 🔄 Relances Automatiques (Cron)

Les relances sont envoyées **automatiquement à 9h chaque jour** pour:
- Factures `pending` depuis > 7 jours
- Non encore rappelées 3x
- Client ayant un email valide

Après 21 jours de retard: **Notification admin**

### Tester une relance manuelle:

```bash
POST http://localhost:5000/api/invoices/123/send-reminder
Authorization: Bearer <YOUR_TOKEN>
```

**Réponse:**
```json
{
  "success": true,
  "message": "Rappel envoyé!"
}
```

---

## 📊 Dashboard - Colonnes de Suivi

Voir dans la liste des factures:
- ✅ `email_sent_at`: Date d'envoi du premier email
- ✅ `reminder_count`: Nombre de relances (0/3, 1/3, etc.)
- ✅ `last_reminder_at`: Date du dernier rappel
- ✅ Bouton 🔗 pour copier le lien de paiement

---

## ✨ Flux Complet

```
Manager crée facture
    ↓ Auto
✉️ Email envoyé au client
    ↓
Client reçoit email + clique lien
    ↓
Redirection Stripe Checkout
    ↓
Client paye (4242 4242 4242 4242)
    ↓
✅ Webhook reçoit paiement
    ↓
📋 Facture = "Paid" + date paiement
    ↓
✉️ Email confirmation au client
    ↓
Manager voit: status=Paid ✅
```

---

## 🎉 C'EST PRÊT!

Toute l'infrastructure d'email est en place et testée. ✅
