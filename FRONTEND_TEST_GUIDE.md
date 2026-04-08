// frontend-test-guide.md
# 🧪 Guide de Test du Flux OTP - Frontend

## ✅ Checklist avant de commencer

1. **Backend en cours d'exécution?**
   ```bash
   cd backend
   npm run dev
   ```
   Cherchez: `✅ MySQL connecté` et `🚀 Serveur démarré sur http://localhost:5000`

2. **Frontend en cours d'exécution?**
   ```bash
   cd frontend
   npm start
   ```
   Devrait s'ouvrir automatiquement sur `http://localhost:3000`

---

## 🚀 Test étape par étape

### **Étape 1: Ouvrir la Console (F12)**

Appuie sur `F12` ou `Ctrl+Shift+I` pour ouvrir les outils de développement.
Clique sur l'onglet **Console** pour voir les logs.

### **Étape 2: Aller à Request-Reset**

Va à: `http://localhost:3000/request-reset`

Tu devrais voir:
```
📧 RequestReset component mounted
```

### **Étape 3: Test Lookup**

1. Entre ton email (ex: wajihweslati175@gmail.com)
2. Clique "Trouver mon compte"
3. Regarde la console, tu devrais voir:
```
🔍 Recherche du compte pour: wajihweslati175@gmail.com
✅ Compte trouvé: [Ton Nom]
```

### **Étape 4: Envoyer le Code OTP**

1. Clique "Envoyer le code"
2. Regarde la console:
```
📤 Envoi du code OTP pour: wajihweslati175@gmail.com
✅ Réponse du serveur: {success: true, message: "..."}
🎉 Code envoyé avec succès, redirection...
➡️ Navigation vers /verify-otp
```

3. Tu devrais automatiquement aller à `/verify-otp?identifier=...`

### **Étape 5: Page VerifyOtp**

Quand tu arrives sur `/verify-otp?identifier=wajihweslati175@gmail.com`, la console doit afficher:
```
====== ✅ VerifyOtp COMPONENT MOUNTED ======
📍 Current URL: http://localhost:3000/verify-otp?identifier=...
🔍 Identifier from URL: wajihweslati175@gmail.com
================================================
```

**Si tu vois ça, la page s'affiche correctement! ✅**

---

## 🐛 Troubleshooting

### **Problem 1: Je n'arrive pas à /verify-otp**

1. Ouvre la console (F12)
2. Cherche des erreurs rouges
3. Vérifie que tu as bien cliqué "Envoyer le code" et pas juste "Trouver mon compte"

### **Problem 2: VerifyOtp s'affiche mais elle est vide**

C'est probablement un problème CSS. Teste:

```javascript
// Paste dans la console du navigateur
document.querySelector('.verify-container').style.background = 'red';
```

Si tu vois un carré rouge, c'est que le CSS fonctionne.

### **Problem 3: impossible d'entrer le code**

1. Regarde où est le code dans le terminal backend (logs OTP)
2. Ou regarde dans ton email
3. Rentre les 6 chiffres

### **Problem 4: "Code invalide" après avoir entré le code**

Suis ces logs:
1. Console: `🔑 Verifying OTP...`
2. Vérifie que le code est correct (6 chiffres)
3. Regarde l'erreur retournée

---

## 📱 Pour Direct Access Test

Tu peux même accéder directement sans passer par Request-Reset:

```
http://localhost:3000/verify-otp?identifier=wajihweslati175@gmail.com
```

Mais le code doit avoir été envoyé d'abord (être en base de données).

---

## 📋 Si tout ne fonctionne pas

Envoie-moi:
1. La capture d'écran de la console (F12 → Console)
2. Copie/colle les logs complets
3. Dis-moi à quelle étape ça s'arrête

Merci! 🚀
