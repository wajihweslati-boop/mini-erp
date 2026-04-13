-- ============================================
-- Migration: Create avoirs and avoir_items tables
-- ============================================
-- Date: 2026-04-13
-- Description:
--   - Add credit note (avoir) workflow tables
--   - Support line-based amount computation and approval lifecycle

USE mini_erp;

CREATE TABLE IF NOT EXISTS avoirs (
  id INT PRIMARY KEY AUTO_INCREMENT,
  facture_liee INT NOT NULL,
  client_id INT NOT NULL,
  motif ENUM('retour_produit', 'erreur', 'remise', 'annulation') NOT NULL,
  montant_ttc DECIMAL(10,2) NOT NULL DEFAULT 0,
  mode_reglement ENUM('deduction', 'remboursement_cash') NOT NULL DEFAULT 'deduction',
  statut ENUM('draft', 'en_attente', 'approuve', 'rembourse', 'deduit', 'annule') NOT NULL DEFAULT 'en_attente',
  note TEXT,
  companyId INT NOT NULL,
  created_by INT,
  approved_by INT,
  approved_at DATETIME NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (facture_liee) REFERENCES invoices(id) ON DELETE CASCADE,
  FOREIGN KEY (client_id) REFERENCES clients(id) ON DELETE CASCADE,
  FOREIGN KEY (companyId) REFERENCES companies(id) ON DELETE CASCADE,
  FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE SET NULL,
  FOREIGN KEY (approved_by) REFERENCES users(id) ON DELETE SET NULL,
  INDEX idx_avoirs_company_created (companyId, created_at),
  INDEX idx_avoirs_invoice (facture_liee),
  INDEX idx_avoirs_status (statut)
);

CREATE TABLE IF NOT EXISTS avoir_items (
  id INT PRIMARY KEY AUTO_INCREMENT,
  avoir_id INT NOT NULL,
  invoice_item_id INT,
  product_id INT,
  description VARCHAR(255) NOT NULL,
  quantity INT NOT NULL,
  unit_price DECIMAL(10,2) NOT NULL,
  tva DECIMAL(5,2) DEFAULT 19.00,
  total_ht DECIMAL(10,2) NOT NULL,
  total_ttc DECIMAL(10,2) NOT NULL,
  companyId INT NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (avoir_id) REFERENCES avoirs(id) ON DELETE CASCADE,
  FOREIGN KEY (invoice_item_id) REFERENCES invoice_items(id) ON DELETE SET NULL,
  FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE SET NULL,
  FOREIGN KEY (companyId) REFERENCES companies(id) ON DELETE CASCADE,
  INDEX idx_avoir_items_avoir (avoir_id),
  INDEX idx_avoir_items_invoice_item (invoice_item_id),
  INDEX idx_avoir_items_company (companyId)
);

SELECT '✅ Migration complete: avoirs tables created' AS status;
