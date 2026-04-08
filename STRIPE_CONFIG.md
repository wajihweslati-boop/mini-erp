# 🔧 Configuration Paiement Stripe

## 📋 Prérequis
- Compte Stripe créé (gratuit sur https://stripe.com)
- Node.js et npm installés
- Application backend et frontend en cours d'exécution

## 🔑 Étape 1 : Obtenir vos clés Stripe

1. Allez sur https://dashboard.stripe.com/apikeys
2. Vous verrez deux clés (mode test) :
   - **Publishable key** : `pk_test_...` (clé publique)
   - **Secret key** : `sk_test_...` (clé secrète)

## ⚙️ Étape 2 : Configuration Backend

### Fichier `backend/.env`
```env
PORT=5000
DB_HOST=localhost
DB_USER=root
DB_PASSWORD=wajih123
DB_NAME=mini_erp
JWT_SECRET=mini_erp_secret_key_2024

# Email Configuration
EMAIL_USER=votre_email@gmail.com
EMAIL_PASS=votre_mot_passe_app

# Configuration Stripe
STRIPE_SECRET_KEY=sk_test_votre_clé_secrète
```

## ⚙️ Étape 3 : Configuration Frontend

### Fichier `frontend/.env`
```env
REACT_APP_API_URL=http://localhost:5000/api
REACT_APP_STRIPE_PUBLIC_KEY=pk_test_votre_clé_publique
```

## 🧪 Étape 4 : Tester le paiement

### Carte de test Stripe (Mode test)
```
Numéro de carte : 4242 4242 4242 4242
Date d'expiration : 12/25 (ou une date future)
CVC : 123 (n'importe quel nombre à 3 chiffres)
Code postal : 12345 (n'importe quel code)
```

### Flux de test
1. Connectez-vous à l'application
2. Créez une facture avec un client
3. Allez à la page `Factures`
4. Cliquez sur le bouton 💳 pour les factures en état "pending"
5. Remplissez les informations de carte de test
6. Le paiement devrait être traité avec succès

## 🔒 Sécurité

- ✅ Les clés secrètes ne sont jamais exposées au frontend
- ✅ Stripe utilise une connexion HTTPS sécurisée
- ✅ Les données bancaires ne sont jamais stockées sur vos serveurs
- ✅ Les paiements sont traités directement par Stripe

## 📱 Pages principales

- `/invoices` - Liste des factures
- `/payment/:invoiceId` - Page de paiement d'une facture
- `/dashboard` - Tableau de bord

## ⚠️ Erreurs courantes

**"REACT_APP_STRIPE_PUBLIC_KEY manquante"**
→ Vérifiez que le fichier `.env` existe dans le dossier `frontend` avec la clé correcte

**"Stripe non configuré"**
→ Vérifiez que `STRIPE_SECRET_KEY` est défini dans `backend/.env`

**"Paiement rejeté"**
→ Utilisez les cartes de test Stripe fournies ci-dessus

## 📚 Ressources utiles

- [Documentation Stripe](https://stripe.com/docs)
- [Cartes de test Stripe](https://stripe.com/docs/testing)
- [React Stripe Elements](https://stripe.com/docs/stripe-js/react)
