# 🔐 Guide de Dépannage - Login / Register

## 🚨 Problème : "Email ou mot de passe incorrect"

### ✅ Solution 1 : Réinitialiser la base de données (Recommandé)

Si vous avez une base de données qui existe déjà, réinitialisez-la completement:

#### 1️⃣ **Via MySQL CLI:**
```bash
# Dans votre terminal MySQL :
mysql -u root -p
```

```sql
-- Copier et exécuter le contenu de database.sql complet
SOURCE C:/chemin/vers/database.sql;
```

#### 2️⃣ **Via le script de réparation rapide:**
```bash
# Si la base existe déjà, appliquez juste le fix :
mysql -u root -p mini_erp < fix-admin-login.sql
```

#### 3️⃣ **Vérification:**
```bash
# Vérifiez que l'admin est créé
mysql -u root -p mini_erp
SELECT * FROM users WHERE email = 'admin@erp.com';
```

---

## 📋 Données de test

Après réinitialisation, utilisez ces identifiants:

```
Email: admin@erp.com
Mot de passe: admin123
```

---

## 🔧 Solution 2 : Mettre à jour le password via Node.js

Si vous êtes en développement et avez Node.js installé:

```bash
# Naviguez dans le dossier backend
cd backend

# Exécutez le script de génération
node generate-admin-hash.js
```

Cela va :
- Générer un hash bcrypt valide pour "admin123"
- Mettre à jour la base de données automatiquement
- Afficher le nouveau hash

---

## 🐛 Dépannage avancé

### Si le login échoue malgré tout :

#### 1. Vérifiez que le backend est en cours d'exécution
```bash
# Vérifiez que le serveur écoute sur le port 5000
curl http://localhost:5000/api/test
```

#### 2. Vérifiez la connexion MySQL
```bash
# Dans backend .env, vérifiez :
DB_HOST=localhost
DB_USER=root
DB_PASSWORD=wajih123
DB_NAME=mini_erp
```

#### 3. Vérifiez les logs du serveur
```bash
# Redémarrez le backend en mode debug
npm run dev
# Regardez les logs pour les erreurs d'authentification
```

#### 4. Videz le cache du navigateur
```
Ctrl + Shift + Delete (Windows/Linux)
Cmd + Shift + Delete (Mac)
```

#### 5. Si un utilisateur est bloqué, supprimez-le et recréez-le
```sql
-- Supprimer l'utilisateur
DELETE FROM users WHERE email = 'admin@erp.com';

-- Réexécuter l'insertion (voir database.sql)
INSERT INTO users (name, email, password, role) VALUES 
('Administrateur', 'admin@erp.com', '$2a$10$k/UWRg6SBNJRPvPBVSpxieGIqCW39aEt.4PmIz/GGhyWjcb7UQHiW', 'admin');

INSERT INTO user_companies (userId, companyId, role) VALUES 
((SELECT id FROM users WHERE email = 'admin@erp.com'), 1, 'admin');

UPDATE users SET companyId = 1 WHERE email = 'admin@erp.com';
```

---

## 📝 Créer un nouvel administrateur

```sql
-- Hash pour "votremdp" via bcryt :
-- Utilisez le script generate-admin-hash.js ou une API en ligne

INSERT INTO users (name, email, password, role, companyId) 
VALUES ('Votre Nom', 'votre@email.com', 'HASH_BCRYPT_ICI', 'admin', 1);

INSERT INTO user_companies (userId, companyId, role) 
SELECT id, 1, 'admin' FROM users WHERE email = 'votre@email.com';
```

---

## 🎯 Flux de Login correct

1. **Frontend** :
   - Page `/login`
   - Saisir email + mot de passe
   - Cliquer "Se connecter"

2. **Backend** :
   - API `POST /auth/login` 
   - Chercher l'utilisateur par email
   - Comparer le mot de passe avec `bcrypt.compare()`
   - Générer un JWT token
   - Retourner le token + user data

3. **Frontend (succès)** :
   - Stocker le token dans `localStorage`
   - Afficher "Connexion réussie"
   - Rediriger vers `/select-company` (choix d'entreprise)
   - Puis vers `/dashboard`

---

## 🔍 Vérification de la Base de Données

Connectez-vous à MySQL et vérifiez:

```sql
-- 1. Table users
DESCRIBE users;
SELECT * FROM users;

-- 2. Table user_companies
DESCRIBE user_companies;
SELECT * FROM user_companies;

-- 3. Table companies
DESCRIBE companies;
SELECT * FROM companies;

-- 4. Vérifier l'admin spécifiquement
SELECT u.*, uc.role FROM users u 
LEFT JOIN user_companies uc ON u.id = uc.userId 
WHERE u.email = 'admin@erp.com';
```

---

## 💡 Notes importantes

- ✅ Le mot de passe doit TOUJOURS être hashé avec bcryptjs (10 rounds)
- ✅ Le hash commence par `$2a$10$` ou similar
- ✅ Ne jamais stocker les mots de passe en clair
- ✅ Chaque utilisateur DOIT être lié à une entreprise via `user_companies`
- ✅ Le rôle doit être : 'admin', 'manager', ou 'commercial'

---

## ✨ Si ça fonctionne maintenant

Félicitations ! Vous pouvez:
1. Vous connecter avec `admin@erp.com` / `admin123`
2. Sélectionner une entreprise
3. Accéder au dashboard

Puis vous pouvez:
- Créer d'autres utilisateurs
- Créer de nouveaux clients
- Gérer les produits
- Créer des factures
