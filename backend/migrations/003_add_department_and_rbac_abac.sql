-- ============================================
-- Migration: Add department + role migration for RBAC/ABAC
-- ============================================
-- Date: 2026-04-11

USE mini_erp;

-- 1) Add departments for ABAC checks
ALTER TABLE users
  ADD COLUMN department VARCHAR(100) NULL AFTER role;

ALTER TABLE invoices
  ADD COLUMN department VARCHAR(100) NULL AFTER companyId;

-- 2) Populate invoice department from creator profile when possible
UPDATE invoices i
LEFT JOIN users u ON u.id = i.createdBy
SET i.department = u.department
WHERE i.department IS NULL;

-- 3) Migrate role values from commercial -> user
UPDATE users SET role = 'user' WHERE role = 'commercial';
UPDATE user_companies SET role = 'user' WHERE role = 'commercial';

ALTER TABLE users
  MODIFY COLUMN role ENUM('admin', 'manager', 'user') DEFAULT 'user';

ALTER TABLE user_companies
  MODIFY COLUMN role ENUM('admin', 'manager', 'user') DEFAULT 'user';

-- 4) Indexes for ABAC filters
CREATE INDEX idx_users_department ON users(department);
CREATE INDEX idx_invoices_department ON invoices(department);

SELECT '✅ Migration complete: department + role user ready for RBAC/ABAC' AS status;
