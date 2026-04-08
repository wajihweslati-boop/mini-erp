USE mini_erp;
UPDATE users 
SET password = '$2a$10$42xUlmD8ontu7KMfbSiBH.HjqjNpmxcN0ThHyKs5TO/inD0QUp4.G' 
WHERE email = 'admin@erp.com';
SELECT id, name, email, role FROM users WHERE email = 'admin@erp.com';
