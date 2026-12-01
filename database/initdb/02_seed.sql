-- =====================================================================
--  Dữ liệu khởi tạo tối thiểu: ngôn ngữ + tài khoản admin.
--  Nội dung điểm tham quan Chùa Linh Ứng nằm trong 03_pagoda_pois.sql.
-- =====================================================================

INSERT INTO languages (code, name) VALUES
 ('vi', 'Tiếng Việt'), ('en', 'English'), ('zh', '中文'), ('ko', '한국어'), ('ja', '日本語'), ('fr', 'Français');

INSERT INTO accounts (email, password_hash, full_name, role) VALUES
 ('admin1@demo.com', crypt('123456', gen_salt('bf')), 'Admin Demo', 'admin');
