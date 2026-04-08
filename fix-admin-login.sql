-- ============================================
-- SCRIPT DE CORRECTION - LOGIN ADMIN
-- ============================================
-- 
-- Ce script corrige le mot de passe admin
-- Exécutez simplement ce script dans votre client MySQL
--
-- Identifiants:
--   Email: admin@erp.com
--   Mot de passe: admin123
-- ============================================

-- 1️⃣ Vérifier que l'utilisateur admin existe
SELECT 'Vérification de l\'utilisateur admin...' AS step;
SELECT * FROM users WHERE email = 'admin@erp.com';

-- 2️⃣ Mettre à jour le mot de passe admin avec le bon hash bcrypt pour "admin123"
-- Hash généré avec bcryptjs: $2a$10$42xUlmD8ontu7KMfbSiBH.HjqjNpmxcN0ThHyKs5TO/inD0QUp4.G
UPDATE users 
SET password = '$2a$10$42xUlmD8ontu7KMfbSiBH.HjqjNpmxcN0ThHyKs5TO/inD0QUp4.G' 
WHERE email = 'admin@erp.com';

-- 3️⃣ Vérification que l'utilisateur est lié à une entreprise
SELECT 'Vérification de la liaison user_companies...' AS step;
SELECT uc.* FROM user_companies uc 
JOIN users u ON uc.userId = u.id 
WHERE u.email = 'admin@erp.com';

-- 4️⃣ Créer la liaison si elle n'existe pas
INSERT INTO user_companies (userId, companyId, role) 
SELECT u.id, 1, 'admin' 
FROM users u 
WHERE u.email = 'admin@erp.com' AND u.id NOT IN (
  SELECT userId FROM user_companies WHERE companyId = 1
);

-- 5️⃣ Vérifier que la compagnie existe
SELECT 'Vérification de la compagnie...' AS step;
SELECT * FROM companies WHERE id = 1;

-- 6️⃣ Confirmation finale
SELECT '✅ Configuration admin terminée!' AS message;
SELECT '📝 Vous pouvez vous connecter avec:' AS info;
SELECT 'Email: admin@erp.com' AS credential;
SELECT 'Mot de passe: admin123' AS credential;
