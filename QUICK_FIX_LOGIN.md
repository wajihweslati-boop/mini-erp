# 🔐 CORRECTION RAPIDE - LOGIN ADMIN

## ⚡ Solution la plus rapide (2 minutes)

### Étape 1 : Réinitialiser la base de données

#### Option A : Avec PowerShell (Windows) ✅
```powershell
# Ouvrez PowerShell depuis le dossier racine du projet
# Exécutez :
.\setup-database.ps1

# Suivez les instructions
```

#### Option B : Avec MySQL Workbench
1. Ouvrez MySQL Workbench
2. Créez une nouvelle connexion vers `localhost` (root/wajih123)
3. Ouvrez le fichier `database.sql`
4. Exécutez (Ctrl+Shift+Enter)

#### Option C : Via CMD/Terminal
```bash
# Depuis le dossier racine du projet
mysql -h localhost -u root -p wajih123 < database.sql

# Quand demandé, entrez le mot de passe: wajih123
```

---

### Étape 2 : Vérifier que c'est bon

Ouvrez MySQL et vérifiez :
```sql
-- Connectez-vous à la base mini_erp
USE mini_erp;

-- Vérifiez que l'admin existe
SELECT * FROM users WHERE email = 'admin@erp.com';

-- Vérifiez que la liaison user_companies existe
SELECT * FROM user_companies WHERE userId = (
  SELECT id FROM users WHERE email = 'admin@erp.com'
);
```

Vous devriez voir :
- ✅ Un utilisateur avec email = admin@erp.com
- ✅ Rôle = admin
- ✅ Une ligne dans user_companies avec role = admin

---

### Étape 3 : Testez la connexion

1. **Vérifiez que le backend tourne** sur `http://localhost:5000`
2. **Vérifiez que le frontend tourne** sur `http://localhost:3000` (React)
3. **Allez sur la page Login**
4. **Entrez :**
   - Email: `admin@erp.com`
   - Mot de passe: `admin123`
5. **Cliquez "Se connecter"**

✅ Vous devriez voir :
- Message "Connexion réussie"
- Redirection vers la page "Sélectionner une entreprise"

---

## 🔍 Si ça ne fonctionne toujours pas

### Vérification 1 : Les fichiers existent-ils ?
```bash
# Dans la racine du projet :
database.sql                    # OUI ?
fix-admin-login.sql             # OUI ?
setup-database.ps1              # OUI (Windows)
setup-database.sh               # OUI (Mac/Linux)
```

### Vérification 2 : Backend tourne-t-il ?
```bash
# Dans le dossier backend/
npm run dev

# Attendez de voir en vert: ✅ MySQL connecté
# Si erreur MySQL : vérifiez vos identifiants dans backend/.env
```

### Vérification 3 : Frontend tourne-t-il ?
```bash
# Dans le dossier frontend/
npm start

# Attendez que le navigateur s'ouvre sur http://localhost:3000
```

### Vérification 4 : Videz le cache du navigateur
- Appuyez sur **Ctrl+Shift+Delete**
- Sélectionnez "Tout" / "All time"
- Cliquez "Effacer les données"
- Rechargez

---

## 🎯 Plan d'action complet

| Étape | Action | Vérifié ? |
|-------|--------|----------|
| 1 | Arrêtez l'application | ☐ |
| 2 | Ouvrez MySQL et exécutez `database.sql` | ☐ |
| 3 | Redémarrez le backend: `npm run dev` | ☐ |
| 4 | Redémarrez le frontend: `npm start` | ☐ |
| 5 | Videz le cache navigateur | ☐ |
| 6 | Allez à `http://localhost:3000/login` | ☐ |
| 7 | Entrez: `admin@erp.com` / `admin123` | ☐ |
| 8 | Cliquez "Se connecter" | ☐ |

---

## 📞 Erreurs couantes et solutions

### Error: "Email ou mot de passe incorrect"
→ La base de données n'a pas été réinitialisée correctement
→ Exécutez `database.sql` à nouveau
→ Videz le cache du navigateur

### Error: "Cannot connect to MySQL"
→ Vérifiez que MySQL tourne
→ Vérifiez vos identifiants dans `backend/.env`:
```
DB_HOST=localhost
DB_USER=root
DB_PASSWORD=wajih123
DB_NAME=mini_erp
```

### Error: "Unauthorized" ou token missing
→ Videz le localStorage du navigateur
→ Redémarrez le frontend
→ Essayez la connexion à nouveau

### Error: "Cannot find 'database.sql'"
→ Assurez-vous de lancer la commande depuis la racine du projet
→ Utilisez le chemin complet si nécessaire

---

## 🎉 Quand ça marche

Une fois connecté, vous devriez :
1. Voir "Bienvenue [Administrateur]"
2. Accéder au dashboard
3. Pouvoir gérer les factures, clients, produits, etc.

---

## 📝 Notes importantes

- 🔐 Le mot de passe est haché avec **bcryptjs** (très sécurisé)
- 📍 L'admin est lié à la compagnie ID=1
- 🔄 Vous pouvez réexécuter `database.sql` si vous avez besoin de réinitialiser

---

## ✨ Prochaines étapes

Une fois le login réparé :
1. ✅ Créer des utilisateurs supplémentaires dans `/users`
2. ✅ Créer des clients dans `/clients`
3. ✅ Créer des factures dans `/invoices`
4. ✅ Gérer les paiements Stripe

Besoin d'aide ? Consultez `LOGIN_TROUBLESHOOTING.md` pour plus de détails.
