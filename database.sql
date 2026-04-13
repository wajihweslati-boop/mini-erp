-- ============================================
-- RESET DATABASE
-- ============================================
DROP DATABASE IF EXISTS mini_erp;
CREATE DATABASE mini_erp;
USE mini_erp;

-- ============================================
-- TABLE: users
-- ============================================
CREATE TABLE users (
  id INT PRIMARY KEY AUTO_INCREMENT,
  name VARCHAR(100) NOT NULL,
  email VARCHAR(100) UNIQUE NOT NULL,
  phone VARCHAR(20) DEFAULT NULL,
  password VARCHAR(255) NOT NULL,
  role ENUM('admin', 'manager', 'user') DEFAULT 'user',
  department VARCHAR(100) DEFAULT NULL,
  companyId INT NULL,
  actif BOOLEAN DEFAULT TRUE,
  createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updatedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- ============================================
-- TABLE: companies
-- ============================================
CREATE TABLE companies (
  id INT PRIMARY KEY AUTO_INCREMENT,
  name VARCHAR(100) NOT NULL,
  email VARCHAR(100),
  phone VARCHAR(20),
  address VARCHAR(255),
  ville VARCHAR(100),
  codePostal VARCHAR(10),
  pays VARCHAR(50) DEFAULT 'Tunisie',
  siret VARCHAR(14),
  activite VARCHAR(100),
  actif BOOLEAN DEFAULT TRUE,
  createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updatedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- ============================================
-- TABLE: clients
-- ============================================
CREATE TABLE clients (
  id INT PRIMARY KEY AUTO_INCREMENT,
  nom VARCHAR(100) NOT NULL,
  prenom VARCHAR(100) NOT NULL,
  email VARCHAR(100) UNIQUE NOT NULL,
  telephone VARCHAR(20) NOT NULL,
  rue VARCHAR(200) NOT NULL,
  ville VARCHAR(100) NOT NULL,
  codePostal VARCHAR(10) NOT NULL,
  pays VARCHAR(50) DEFAULT 'Tunisie',
  societe VARCHAR(100),
  actif BOOLEAN DEFAULT TRUE,
  quote_blocked BOOLEAN DEFAULT FALSE,
  quote_block_reason VARCHAR(255),
  quote_blocked_at TIMESTAMP NULL,
  companyId INT,
  createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updatedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (companyId) REFERENCES companies(id) ON DELETE CASCADE
);

-- ============================================
-- TABLE: products
-- ============================================
CREATE TABLE products (
  id INT PRIMARY KEY AUTO_INCREMENT,
  nom VARCHAR(100) NOT NULL,
  description TEXT,
  prix DECIMAL(10,2) NOT NULL,
  tva DECIMAL(5,2) DEFAULT 19.00,
  stock INT DEFAULT 0,
  reference VARCHAR(50),
  actif BOOLEAN DEFAULT TRUE,
  companyId INT,
  createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updatedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (companyId) REFERENCES companies(id) ON DELETE CASCADE
);

-- ============================================
-- TABLE: invoices
-- ============================================
CREATE TABLE invoices (
  id INT PRIMARY KEY AUTO_INCREMENT,
  invoice_number VARCHAR(50) UNIQUE NOT NULL,
  client_id INT NOT NULL,
  subtotal DECIMAL(10,2) NOT NULL DEFAULT 0,
  tva DECIMAL(10,2) NOT NULL DEFAULT 0,
  discount DECIMAL(10,2) DEFAULT 0,
  amount DECIMAL(10,2) NOT NULL,
  risk_score INT DEFAULT 0,
  risk_level ENUM('low', 'medium', 'high', 'critical') DEFAULT 'low',
  last_risk_calculation TIMESTAMP NULL,
  status ENUM('draft', 'pending', 'paid', 'cancelled') DEFAULT 'pending',
  invoice_date DATE NOT NULL,
  due_date DATE,
  notes TEXT,
  companyId INT,
  department VARCHAR(100) DEFAULT NULL,
  createdBy INT,
  createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updatedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (client_id) REFERENCES clients(id) ON DELETE CASCADE,
  FOREIGN KEY (companyId) REFERENCES companies(id) ON DELETE CASCADE,
  FOREIGN KEY (createdBy) REFERENCES users(id) ON DELETE SET NULL
);

-- ============================================
-- TABLE: client_risk_history
-- ============================================
CREATE TABLE IF NOT EXISTS client_risk_history (
  id INT PRIMARY KEY AUTO_INCREMENT,
  client_id INT NOT NULL,
  unpaid_count INT DEFAULT 0,
  total_overdue_amount DECIMAL(10,2) DEFAULT 0,
  max_days_overdue INT DEFAULT 0,
  last_overdue_date DATE,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uniq_client_risk_history_client (client_id),
  FOREIGN KEY (client_id) REFERENCES clients(id) ON DELETE CASCADE
);

-- ============================================
-- TABLE: invoice_items
-- ============================================
CREATE TABLE invoice_items (
  id INT PRIMARY KEY AUTO_INCREMENT,
  invoice_id INT NOT NULL,
  product_id INT,
  description VARCHAR(255) NOT NULL,
  quantity INT NOT NULL,
  price DECIMAL(10,2) NOT NULL,
  tva DECIMAL(5,2) DEFAULT 19.00,
  total DECIMAL(10,2) NOT NULL,
  companyId INT,
  createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (invoice_id) REFERENCES invoices(id) ON DELETE CASCADE,
  FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE SET NULL,
  FOREIGN KEY (companyId) REFERENCES companies(id) ON DELETE CASCADE
);

-- ============================================
-- TABLE: user_companies
-- ============================================
CREATE TABLE user_companies (
  id INT PRIMARY KEY AUTO_INCREMENT,
  userId INT NOT NULL,
  companyId INT NOT NULL,
  role ENUM('admin', 'manager', 'user') DEFAULT 'user',
  joinedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (userId) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (companyId) REFERENCES companies(id) ON DELETE CASCADE,
  UNIQUE KEY unique_user_company (userId, companyId)
);

-- ============================================
-- TABLE: quotes (devis)
-- ============================================
CREATE TABLE IF NOT EXISTS quotes (
  id INT PRIMARY KEY AUTO_INCREMENT,
  quote_number VARCHAR(50) UNIQUE NOT NULL,
  client_id INT NOT NULL,
  amount DECIMAL(10,2) NOT NULL,
  subtotal DECIMAL(10,2) NOT NULL,
  tva DECIMAL(10,2) NOT NULL,
  discount DECIMAL(10,2) DEFAULT 0,
  status ENUM('draft', 'sent', 'accepted', 'refused', 'expired') DEFAULT 'draft',
  valid_until DATE NOT NULL,
  notes TEXT,
  companyId INT,
  createdBy INT,
  createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updatedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (client_id) REFERENCES clients(id) ON DELETE CASCADE,
  FOREIGN KEY (companyId) REFERENCES companies(id) ON DELETE CASCADE,
  FOREIGN KEY (createdBy) REFERENCES users(id) ON DELETE SET NULL
);

-- ============================================
-- TABLE: quote_items
-- ============================================
CREATE TABLE IF NOT EXISTS quote_items (
  id INT PRIMARY KEY AUTO_INCREMENT,
  quote_id INT NOT NULL,
  product_id INT,
  description VARCHAR(255) NOT NULL,
  quantity INT NOT NULL,
  price DECIMAL(10,2) NOT NULL,
  tva DECIMAL(5,2) DEFAULT 19.00,
  total DECIMAL(10,2) NOT NULL,
  companyId INT,
  createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (quote_id) REFERENCES quotes(id) ON DELETE CASCADE,
  FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE SET NULL,
  FOREIGN KEY (companyId) REFERENCES companies(id) ON DELETE CASCADE
);

-- ============================================
-- TABLE: stock_movements
-- ============================================
CREATE TABLE IF NOT EXISTS stock_movements (
  id INT PRIMARY KEY AUTO_INCREMENT,
  product_id INT NOT NULL,
  quantity INT NOT NULL,
  type ENUM('entry', 'exit') NOT NULL,
  reason VARCHAR(255),
  notes TEXT,
  companyId INT,
  userId INT,
  createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE,
  FOREIGN KEY (companyId) REFERENCES companies(id) ON DELETE CASCADE,
  FOREIGN KEY (userId) REFERENCES users(id) ON DELETE SET NULL
);



-- ============================================
-- TABLE: audit_logs
-- ============================================
CREATE TABLE IF NOT EXISTS audit_logs (
  id INT PRIMARY KEY AUTO_INCREMENT,
  user_id INT,
  company_id INT,
  action ENUM('CREATE', 'UPDATE', 'DELETE', 'LOGIN', 'LOGOUT', 'EXPORT', 'IMPORT') NOT NULL,
  entity VARCHAR(50) NOT NULL,
  entity_id INT,
  details JSON,
  ip_address VARCHAR(45),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL,
  FOREIGN KEY (company_id) REFERENCES companies(id) ON DELETE CASCADE,
  INDEX idx_company_entity (company_id, entity),
  INDEX idx_created_at (created_at)
);



 CREATE TABLE notifications (
   id INT PRIMARY KEY AUTO_INCREMENT,
   user_id INT NOT NULL,
   type VARCHAR(50) NOT NULL,
   title VARCHAR(255) NOT NULL,
   message TEXT NOT NULL,
   metadata JSON,
   is_read BOOLEAN DEFAULT FALSE,
   created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
   FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
 );
-- ============================================
-- INSERTIONS DE DONNÉES DE BASE
-- ============================================

-- 1. Utilisateur admin (mot de passe: admin123)
INSERT INTO users (name, email, password, role) VALUES 
('Administrateur', 'admin@erp.com', '$2a$10$v0yirKjoZyxKDyUm1x4k6evbIW5x5dx9fNxru7Iifqa1wmYrhacH6', 'admin');

-- 2. Entreprise par défaut
INSERT INTO companies (name, email, phone, ville, pays) VALUES 
('Mini ERP Company', 'contact@minierp.com', '+216 12 345 678', 'Tunis', 'Tunisie');

-- 3. Client test


-- 4. Produits
INSERT INTO products (nom, description, prix, tva, stock, reference, companyId) VALUES 
('Ordinateur Portable', 'Ordinateur portable haut de gamme 16 Go RAM, 512 Go SSD', 1299.99, 19.00, 15, 'REF-PC-001', 1),
('Souris Sans Fil', 'Souris ergonomique sans fil', 29.99, 19.00, 50, 'REF-MOU-001', 1),
('Clavier Mécanique', 'Clavier mécanique RGB', 79.99, 19.00, 30, 'REF-KEY-001', 1);

-- 5. Lier l'utilisateur admin à l'entreprise
INSERT INTO user_companies (userId, companyId, role) VALUES 
((SELECT id FROM users WHERE email = 'admin@erp.com'), 1, 'admin');

-- 6. Mettre à jour le companyId de l'utilisateur admin
UPDATE users SET companyId = 1 WHERE email = 'admin@erp.com';

-- ============================================
-- VÉRIFICATIONS FINALES
-- ============================================
SELECT '✅ Base de données initialisée avec succès !' AS message;
SELECT '📋 Tables créées :' AS info;
SHOW TABLES;

SELECT '👥 Utilisateurs :' AS info;
SELECT id, name, email, role FROM users;

SELECT '🏢 Entreprises :' AS info;
SELECT id, name, email, ville FROM companies;

SELECT '👤 Clients :' AS info;
SELECT id, nom, prenom, email, telephone FROM clients;

SELECT '📦 Produits :' AS info;
SELECT id, nom, prix, stock, reference FROM products;

SELECT '🔗 User Companies :' AS info;
SELECT * FROM user_companies;

SELECT '📄 Factures : aucune pour le moment' AS info;
SELECT COUNT(*) AS total_factures FROM invoices;

SELECT '📑 Devis : aucun pour le moment' AS info;
SELECT COUNT(*) AS total_quotes FROM quotes;

SELECT '📊 Mouvements de stock : aucun pour le moment' AS info;
SELECT COUNT(*) AS total_movements FROM stock_movements;

SELECT '📜 Audit logs : aucun pour le moment' AS info;
SELECT COUNT(*) AS total_logs FROM audit_logs;


-- 1. Créer la table password_resets_sms
CREATE TABLE password_resets_sms (
    id INT AUTO_INCREMENT PRIMARY KEY,
    phone_number VARCHAR(20) NOT NULL,
    otp_code VARCHAR(6) NOT NULL,
    expires_at TIMESTAMP NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);


-- 2. Ajouter la colonne phone_number dans la table user

ALTER TABLE users ADD COLUMN phone_number VARCHAR(20) NULL;


DROP TABLE IF EXISTS password_resets_sms;


-- Création de la table password_resets
CREATE TABLE IF NOT EXISTS password_resets (
  id INT PRIMARY KEY AUTO_INCREMENT,
  email VARCHAR(255) NOT NULL,
  token VARCHAR(255) NOT NULL UNIQUE,
  expires_at DATETIME NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_token (token),
  INDEX idx_email (email)
);
CREATE TABLE IF NOT EXISTS password_reset_otp (
  id INT PRIMARY KEY AUTO_INCREMENT,
  identifier VARCHAR(255) NOT NULL,   -- email ou numéro de téléphone
  otp_code VARCHAR(6) NOT NULL,
  expires_at DATETIME NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_identifier (identifier),
  INDEX idx_otp (otp_code)
);

-- ============================================
-- TABLE: subscriptions (Recurring Billing)
-- ============================================
CREATE TABLE IF NOT EXISTS subscriptions (
  id INT PRIMARY KEY AUTO_INCREMENT,
  client_id INT NOT NULL,
  product_id INT,
  name VARCHAR(255) NOT NULL,
  description TEXT,
  amount DECIMAL(10,2) NOT NULL,
  frequency ENUM('weekly', 'monthly', 'quarterly', 'yearly') DEFAULT 'monthly',
  start_date DATE NOT NULL,
  end_date DATE,
  next_billing_date DATE NOT NULL,
  last_billing_date DATE,
  status ENUM('active', 'paused', 'cancelled', 'expired') DEFAULT 'active',
  companyId INT NOT NULL,
  created_by INT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (client_id) REFERENCES clients(id) ON DELETE CASCADE,
  FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE SET NULL,
  FOREIGN KEY (companyId) REFERENCES companies(id) ON DELETE CASCADE,
  FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE SET NULL,
  INDEX idx_company_status (companyId, status),
  INDEX idx_next_billing (next_billing_date)
);

-- ============================================
-- TABLE: subscription_invoices
-- ============================================
CREATE TABLE IF NOT EXISTS subscription_invoices (
  id INT PRIMARY KEY AUTO_INCREMENT,
  subscription_id INT NOT NULL,
  invoice_id INT,
  billing_date DATE NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (subscription_id) REFERENCES subscriptions(id) ON DELETE CASCADE,
  FOREIGN KEY (invoice_id) REFERENCES invoices(id) ON DELETE SET NULL,
  INDEX idx_subscription (subscription_id)
);

-- ============================================
-- TABLE: vat_rates (Smart VAT by Country)
-- ============================================
CREATE TABLE IF NOT EXISTS vat_rates (
  id INT PRIMARY KEY AUTO_INCREMENT,
  country_code VARCHAR(2) NOT NULL UNIQUE,
  country_name VARCHAR(100) NOT NULL,
  standard_rate DECIMAL(5,2) NOT NULL,
  reduced_rate DECIMAL(5,2),
  super_reduced_rate DECIMAL(5,2),
  active BOOLEAN DEFAULT TRUE,
  notes TEXT,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_country (country_code)
);

-- Insert VAT rates for common countries
INSERT INTO vat_rates (country_code, country_name, standard_rate, reduced_rate, super_reduced_rate, notes)
VALUES 
('TN', 'Tunisie', 19.00, 13.00, 6.00, 'Tunisia standard VAT'),
('FR', 'France', 20.00, 10.00, 5.50, 'France standard VAT'),
('DE', 'Germany', 19.00, 7.00, NULL, 'Germany standard VAT'),
('IT', 'Italy', 22.00, 10.00, 5.00, 'Italy standard VAT'),
('ES', 'Spain', 21.00, 10.00, 4.00, 'Spain standard VAT'),
('BE', 'Belgium', 21.00, 12.00, 6.00, 'Belgium standard VAT'),
('NL', 'Netherlands', 21.00, 9.00, NULL, 'Netherlands standard VAT'),
('GB', 'United Kingdom', 20.00, 5.00, NULL, 'UK standard VAT'),
('SE', 'Sweden', 25.00, 12.00, 6.00, 'Sweden standard VAT'),
('AT', 'Austria', 20.00, 10.00, NULL, 'Austria standard VAT'),
('CH', 'Switzerland', 8.10, 2.50, NULL, 'Switzerland standard VAT'),
('US', 'United States', 0.00, NULL, NULL, 'US - varies by state'),
('CA', 'Canada', 5.00, NULL, NULL, 'Canada GST standard'),
('AU', 'Australia', 10.00, NULL, NULL, 'Australia GST'),
('SG', 'Singapore', 8.00, NULL, NULL, 'Singapore GST'),
('AE', 'United Arab Emirates', 5.00, NULL, NULL, 'UAE VAT'),
('SA', 'Saudi Arabia', 15.00, NULL, NULL, 'Saudi Arabia VAT');

DELETE FROM clients WHERE email = 'wajihweslati@gmail.com';



ALTER TABLE invoices ADD COLUMN payment_link VARCHAR(255) NULL;
ALTER TABLE invoices ADD COLUMN email_sent_at TIMESTAMP NULL;
ALTER TABLE invoices ADD COLUMN reminder_count INT DEFAULT 0;
ALTER TABLE invoices ADD COLUMN last_reminder_at TIMESTAMP NULL;
ALTER TABLE invoices ADD COLUMN stripe_payment_intent_id VARCHAR(255) NULL;
ALTER TABLE invoices ADD COLUMN paid_at TIMESTAMP NULL;





-- 002_add_risk_scoring.sql
-- Script compatible avec toutes les versions de MySQL

-- Ajouter les colonnes à la table invoices (sans IF NOT EXISTS)
ALTER TABLE invoices ADD COLUMN risk_score INT DEFAULT 0;
ALTER TABLE invoices ADD COLUMN risk_level VARCHAR(20) DEFAULT 'low';
ALTER TABLE invoices ADD COLUMN last_risk_calculation TIMESTAMP NULL;

-- Créer la table client_risk_history
CREATE TABLE IF NOT EXISTS client_risk_history (
  id INT PRIMARY KEY AUTO_INCREMENT,
  client_id INT NOT NULL,
  unpaid_count INT DEFAULT 0,
  total_overdue_amount DECIMAL(10,2) DEFAULT 0,
  max_days_overdue INT DEFAULT 0,
  last_overdue_date DATE,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (client_id) REFERENCES clients(id) ON DELETE CASCADE
);