# 🔐 Configuration Stripe - Guide Complet

## ⚠️ Erreur Rencontrée

```
ERROR
Expected publishable key to be of type string, got type undefined instead.
```

**Cause :** La variable `REACT_APP_STRIPE_PUBLIC_KEY` est manquante ou invalide dans le fichier `.env`

---

## ✅ Solution Rapide (1 minute)

### Étape 1 : Créer/Éditer `.env`

Ouvrez le fichier `frontend/.env` et insérez :

```env
REACT_APP_API_URL=http://localhost:5000/api
REACT_APP_STRIPE_PUBLIC_KEY=pk_test_51QXxxxxxxxxxxxxxxxxxxxxxx
```

### Étape 2 : Remplacer la clé

1. Allez sur https://dashboard.stripe.com/apikeys
2. Copiez votre **Publishable key** (commence par `pk_test_` ou `pk_live_`)
3. Remplacez `pk_test_51QXx...` par votre vraie clé

### Étape 3 : Redémarrer React

```bash
# Arrêtez le frontend (Ctrl+C dans le terminal)
# Puis redémarrez :
cd frontend
npm start
```

✅ L'erreur devrait être partie !

---

## 📋 Avec Stripe (Paiements activés)

### Avant de commencer

- ✅ Compte Stripe gratuit créé (https://stripe.com)
- ✅ Vous êtes connecté au Dashboard
- ✅ Vous êtes en **mode test** (pas en production)

### Configuration complète

#### 1️⃣ Obtenir les clés Stripe

```
Dashboard Stripe → Developers → API Keys
```

Vous verrez :

```
Publishable key: pk_test_51QXxxx...
Secret key:      sk_test_51QXxxx...
```

#### 2️⃣ Frontend `.env`

```env
REACT_APP_API_URL=http://localhost:5000/api
REACT_APP_STRIPE_PUBLIC_KEY=pk_test_51QXxxx...
```

#### 3️⃣ Backend `backend/.env`

```env
STRIPE_SECRET_KEY=sk_test_51QXxxx...
```

#### 4️⃣ Redémarrer

```bash
# Terminal 1 : Backend
cd backend
npm run dev

# Terminal 2 : Frontend
cd frontend
npm start
```

#### 5️⃣ Tester

1. Allez à `/invoices`
2. Trouvez une facture avec statut "pending"
3. Cliquez sur le bouton 💳
4. Utilisez la carte de test : `4242 4242 4242 4242`
5. Vérifiez que ça marche ✅

---

## 🚫 Sans Stripe (Paiements désactivés)

Si vous **ne voulez pas** activer Stripe pour l'instant :

### Option 1 : Laisser vide

Laissez simplement la clé vide dans `.env` :

```env
REACT_APP_API_URL=http://localhost:5000/api
REACT_APP_STRIPE_PUBLIC_KEY=
```

✅ L'application continuera à fonctionner
⚠️ Les paiements seront désactivés
📝 Un message d'erreur s'affichera si on clique sur "Payer"

### Option 2 : Utiliser une clé de test fictive

```env
REACT_APP_STRIPE_PUBLIC_KEY=pk_test_placeholder
```

⚠️ Les paiements échoueront, mais l'app ne crash pas au démarrage

---

## 🧪 Vérifier que c'est configuré

### Test 1 : Vérifier le fichier `.env`

```bash
# Depuis le dossier frontend/ :
cat .env
# Devrait afficher:
# REACT_APP_API_URL=http://localhost:5000/api
# REACT_APP_STRIPE_PUBLIC_KEY=pk_test_xxx
```

### Test 2 : Accéder à une page de paiement

1. Allez à `http://localhost:3000/invoices`
2. Cliquez sur le bouton 💳 d'une facture
3. Si vous voyez un formulaire de carte → ✅ Stripe est configuré
4. Si erreur "Configuration Stripe manquante" → ⚠️ Clé manquante

### Test 3 : Consulter la console

Appuyez sur **F12** → **Console** dans le navigateur

```
✅ Pas d'erreur : Configuration OK
❌ "Expected publishable key to be of type string..." : Clé manquante
```

---

## 📚 Schéma de flux

```
Frontend (React)
    ↓
    REACT_APP_STRIPE_PUBLIC_KEY=pk_test_...
    ↓
loadStripe(pk_test_...)
    ↓
    ✅ Stripe chargé → Paiements possibles
    ✅ Clé vide → Paiements désactivés (pas d'erreur)
    ❌ Clé undefined → ERREUR au démarrage

Backend (Node.js)
    ↓
    STRIPE_SECRET_KEY=sk_test_...
    ↓
stripe.paymentIntents.create()
    ↓
    ✅ Paiement créé
```

---

## 🔒 Sécurité

### ✅ À FAIRE
- ✅ Utiliser `pk_test_` en développement
- ✅ Utiliser `pk_live_` en production (jamais en dev!)
- ✅ Ne jamais commiter le `.env` (utiliser `.gitignore`)
- ✅ Garder `sk_test_` secret (côté serveur seulement)

### ❌ À NE PAS FAIRE
- ❌ Ne pas partager vos clés
- ❌ Ne pas exposer `sk_test_` au frontend
- ❌ Ne pas mettre les clés en dur dans le code
- ❌ Ne pas uploader le `.env` sur GitHub

---

## 🎯 Étapes pour déboguer

### Si l'erreur persiste

1. **Arrêtez le frontend** (Ctrl+C)
2. **Supprimez le cache** :
   ```bash
   rm -rf frontend/node_modules
   npm install
   ```
3. **Vérifiez le `.env`** :
   ```bash
   cat frontend/.env
   ```
4. **Redémarrez** :
   ```bash
   npm start
   ```

### Si ça marche pas encore

1. Videz le cache du navigateur (Ctrl+Shift+Delete)
2. Vérifiez la console (F12 → Console)
3. Vérifiez les logs du backend
4. Vérifiez que la clé Stripe commence par `pk_test_` ou `pk_live_`

---

## 💡 Cas particuliers

### J'ai une clé Stripe mais l'erreur persiste

→ Vérifiez que vous avez **redémarré React** après modifier le `.env`

```bash
# Pas besoin juste de Ctrl+R, il faut vrai redémarrer
# Arrêtez avec Ctrl+C
# Puis npm start à nouveau
```

### Je veux désactiver entièrement les paiements

Commentez la route de paiement dans `App.js` :

```jsx
// <Route path="payment/:invoiceId" element={<Payment />} />
```

Et supprimez le bouton 💳 de `Invoices.jsx`

### Je veux utiliser une autre solution de paiement

Vous pouvez remplacer Stripe par :
- Square
- PayPal
- Wise
- Mangopay

Le code est structure pour permettre ça : modifiez le `paymentService.js`

---

## 📝 Checklist finale

- [ ] J'ai créé un compte Stripe
- [ ] J'ai copié ma clé `pk_test_...`
- [ ] J'ai créé/mis à jour `frontend/.env`
- [ ] J'ai mis la clé dans `REACT_APP_STRIPE_PUBLIC_KEY`
- [ ] J'ai arrêté et redémarré le frontend (`npm start`)
- [ ] J'ai vidé le cache du navigateur
- [ ] L'erreur a disparu ✅

---

## ✨ Quand c'est bon

✅ L'app démarre pleinement
✅ Les pages se chargent sans erreur
✅ Les boutons 💳 s'affichent sur les factures
✅ Vous pouvez tester les paiements

Vous êtes prêt à accepter les paiements !

🎉 **Succès !**
