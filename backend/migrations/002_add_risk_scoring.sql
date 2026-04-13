-- ============================================
-- Migration: Add risk scoring system
-- ============================================
-- Date: 2026-04-11
-- Description:
--   - Ajouter score/niveau/date calcul risque sur invoices
--   - Ajouter blocage devis sur clients
--   - Créer table client_risk_history

USE mini_erp;

ALTER TABLE invoices
  ADD COLUMN risk_score INT DEFAULT 0 AFTER amount,
  ADD COLUMN risk_level ENUM('low', 'medium', 'high', 'critical') DEFAULT 'low' AFTER risk_score,
  ADD COLUMN last_risk_calculation TIMESTAMP NULL AFTER risk_level;

ALTER TABLE clients
  ADD COLUMN quote_blocked BOOLEAN DEFAULT FALSE AFTER actif,
  ADD COLUMN quote_block_reason VARCHAR(255) NULL AFTER quote_blocked,
  ADD COLUMN quote_blocked_at TIMESTAMP NULL AFTER quote_block_reason;

CREATE TABLE client_risk_history (
  id INT PRIMARY KEY AUTO_INCREMENT,
  client_id INT NOT NULL,
  unpaid_count INT DEFAULT 0,
  total_overdue_amount DECIMAL(10, 2) DEFAULT 0,
  max_days_overdue INT DEFAULT 0,
  last_overdue_date DATE,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uniq_client_risk_history_client (client_id),
  FOREIGN KEY (client_id) REFERENCES clients(id) ON DELETE CASCADE
);

CREATE INDEX idx_invoices_risk_level ON invoices(risk_level);
CREATE INDEX idx_invoices_overdue_risk ON invoices(status, due_date, risk_level);
CREATE INDEX idx_clients_quote_blocked ON clients(quote_blocked);

SELECT '✅ Migration complete: système de scoring risque ajouté' AS status;
