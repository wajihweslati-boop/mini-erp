-- ============================================
-- Migration: Add Payment Tracking Columns
-- ============================================
-- Date: 2026-04-11
-- Description: Ajouter colonnes pour lien paiement, QR code, suivi emails, Stripe metadata

USE mini_erp;

-- 1. Lien de paiement (token unique, base62)
ALTER TABLE invoices ADD COLUMN 
  payment_link_token VARCHAR(64) UNIQUE NULL 
  AFTER invoice_number;

-- 2. QR code (base64 encoded PNG image)
ALTER TABLE invoices ADD COLUMN 
  qr_code_data LONGTEXT NULL 
  AFTER payment_link_token;

-- 3. Suivi emails - Date d'envoi initial
ALTER TABLE invoices ADD COLUMN 
  email_sent_at DATETIME NULL 
  AFTER due_date;

-- 4. Suivi emails - Date dernier rappel
ALTER TABLE invoices ADD COLUMN 
  last_reminder_at DATETIME NULL 
  AFTER email_sent_at;

-- 5. Suivi emails - Compteur rappels (0-3)
ALTER TABLE invoices ADD COLUMN 
  reminder_count INT DEFAULT 0 
  AFTER last_reminder_at;

-- 6. Stripe metadata - Session ID (checkout)
ALTER TABLE invoices ADD COLUMN 
  stripe_session_id VARCHAR(255) NULL UNIQUE
  AFTER reminder_count;

-- 7. Stripe metadata - Payment Intent ID
ALTER TABLE invoices ADD COLUMN 
  stripe_payment_intent_id VARCHAR(255) NULL UNIQUE
  AFTER stripe_session_id;

-- 8. Timestamp paiement
ALTER TABLE invoices ADD COLUMN 
  paid_at DATETIME NULL 
  AFTER stripe_payment_intent_id;

-- Index pour recherche rapide
CREATE INDEX idx_payment_token ON invoices(payment_link_token);
CREATE INDEX idx_email_sent ON invoices(email_sent_at);
CREATE INDEX idx_reminder_count ON invoices(reminder_count);
CREATE INDEX idx_overdue_pending ON invoices(due_date, status);

-- Log success
SELECT '✅ Migration complete: 8 colonnes ajoutées à invoices' AS status;
