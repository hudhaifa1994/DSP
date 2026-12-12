PRAGMA foreign_keys = ON;
CREATE TABLE IF NOT EXISTS schema_migrations(version INTEGER PRIMARY KEY, applied_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP);
CREATE TABLE IF NOT EXISTS projects (
 id TEXT PRIMARY KEY, title TEXT NOT NULL, updated_at TEXT NOT NULL,
 favorite INTEGER NOT NULL DEFAULT 0, category TEXT NOT NULL DEFAULT 'General', document_json TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_projects_updated ON projects(updated_at DESC);
CREATE TABLE IF NOT EXISTS documents (
 id TEXT PRIMARY KEY, project_id TEXT NOT NULL UNIQUE, version INTEGER NOT NULL DEFAULT 1,
 metadata_json TEXT NOT NULL DEFAULT '{}', FOREIGN KEY(project_id) REFERENCES projects(id) ON DELETE CASCADE
);
CREATE TABLE IF NOT EXISTS pages (
 id TEXT PRIMARY KEY, document_id TEXT NOT NULL, name TEXT NOT NULL, width REAL NOT NULL CHECK(width>0),
 height REAL NOT NULL CHECK(height>0), background TEXT NOT NULL DEFAULT '#ffffff', sort_order INTEGER NOT NULL,
 FOREIGN KEY(document_id) REFERENCES documents(id) ON DELETE CASCADE
);
CREATE TABLE IF NOT EXISTS layers (
 id TEXT PRIMARY KEY, page_id TEXT NOT NULL, name TEXT NOT NULL, visible INTEGER NOT NULL DEFAULT 1,
 locked INTEGER NOT NULL DEFAULT 0, sort_order INTEGER NOT NULL, FOREIGN KEY(page_id) REFERENCES pages(id) ON DELETE CASCADE
);
CREATE TABLE IF NOT EXISTS design_objects (
 id TEXT PRIMARY KEY, page_id TEXT NOT NULL, layer_id TEXT, object_type TEXT NOT NULL,
 sort_order INTEGER NOT NULL, object_json TEXT NOT NULL,
 FOREIGN KEY(page_id) REFERENCES pages(id) ON DELETE CASCADE,
 FOREIGN KEY(layer_id) REFERENCES layers(id) ON DELETE SET NULL
);
CREATE INDEX IF NOT EXISTS idx_objects_page_order ON design_objects(page_id,sort_order);
CREATE TABLE IF NOT EXISTS template_categories (id TEXT PRIMARY KEY, name TEXT NOT NULL UNIQUE, sort_order INTEGER NOT NULL DEFAULT 0);
CREATE TABLE IF NOT EXISTS templates (
 id TEXT PRIMARY KEY, category_id TEXT, name TEXT NOT NULL, version INTEGER NOT NULL DEFAULT 1,
 width REAL NOT NULL, height REAL NOT NULL, template_json TEXT NOT NULL, source TEXT NOT NULL DEFAULT 'bundled',
 FOREIGN KEY(category_id) REFERENCES template_categories(id) ON DELETE SET NULL
);
CREATE TABLE IF NOT EXISTS fonts (
 id TEXT PRIMARY KEY, family TEXT NOT NULL, file_path TEXT, category TEXT NOT NULL,
 license TEXT NOT NULL, source TEXT NOT NULL, installed_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS icons (
 id TEXT PRIMARY KEY, name TEXT NOT NULL, category TEXT NOT NULL, source TEXT NOT NULL,
 license TEXT NOT NULL, svg TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS assets (
 id TEXT PRIMARY KEY, name TEXT NOT NULL, asset_type TEXT NOT NULL, file_path TEXT NOT NULL UNIQUE,
 mime_type TEXT NOT NULL, byte_size INTEGER NOT NULL CHECK(byte_size>=0), source TEXT NOT NULL DEFAULT 'user',
 license TEXT NOT NULL DEFAULT 'User-provided', created_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS brand_profiles (
 id TEXT PRIMARY KEY, name TEXT NOT NULL, profile_json TEXT NOT NULL, updated_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS beneficiaries (
 id TEXT PRIMARY KEY, full_name TEXT NOT NULL, email TEXT, external_key TEXT,
 UNIQUE(external_key)
);
CREATE TABLE IF NOT EXISTS certificate_verifications (
 id TEXT PRIMARY KEY, number TEXT UNIQUE NOT NULL, beneficiary_id TEXT, beneficiary TEXT NOT NULL,
 organization TEXT NOT NULL, issue_date TEXT NOT NULL, status TEXT NOT NULL CHECK(status IN ('valid','revoked')),
 qr_payload TEXT NOT NULL, created_at TEXT NOT NULL,
 FOREIGN KEY(beneficiary_id) REFERENCES beneficiaries(id) ON DELETE SET NULL
);
CREATE TABLE IF NOT EXISTS export_jobs (
 id TEXT PRIMARY KEY, project_id TEXT, status TEXT NOT NULL, total_count INTEGER NOT NULL DEFAULT 0,
 completed_count INTEGER NOT NULL DEFAULT 0, error_json TEXT NOT NULL DEFAULT '[]', created_at TEXT NOT NULL, updated_at TEXT NOT NULL,
 FOREIGN KEY(project_id) REFERENCES projects(id) ON DELETE SET NULL
);
CREATE TABLE IF NOT EXISTS export_history (
 id TEXT PRIMARY KEY, project_id TEXT, format TEXT NOT NULL, file_path TEXT NOT NULL,
 created_at TEXT NOT NULL, FOREIGN KEY(project_id) REFERENCES projects(id) ON DELETE SET NULL
);
CREATE TABLE IF NOT EXISTS app_settings (key TEXT PRIMARY KEY, value_json TEXT NOT NULL, updated_at TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS recent_files (file_path TEXT PRIMARY KEY, opened_at TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS favorites (
 id TEXT PRIMARY KEY, item_type TEXT NOT NULL, item_id TEXT NOT NULL, created_at TEXT NOT NULL,
 UNIQUE(item_type,item_id)
);
CREATE TABLE IF NOT EXISTS backups (
 id TEXT PRIMARY KEY, backup_path TEXT NOT NULL UNIQUE, created_at TEXT NOT NULL, byte_size INTEGER NOT NULL DEFAULT 0
);
