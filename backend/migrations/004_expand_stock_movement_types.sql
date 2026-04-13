-- ============================================
-- Migration: Expand stock movement enum values
-- ============================================
-- Date: 2026-04-13
-- Description:
--   - Allow business event movement types emitted by stock event listeners.

USE mini_erp;

ALTER TABLE stock_movements
  MODIFY COLUMN type ENUM('entry', 'exit', 'stock_initial', 'suppression', 'vente', 'ajustement', 'retour') NOT NULL;

SELECT '✅ Migration complete: stock_movements.type enum expanded' AS status;
