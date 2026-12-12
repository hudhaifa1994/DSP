import pathlib
import sqlite3
import unittest

ROOT = pathlib.Path(__file__).resolve().parents[2]
SCHEMA = ROOT / 'src-tauri' / 'src' / 'database' / 'schema.sql'

class SqliteSchemaTests(unittest.TestCase):
    def setUp(self):
        self.connection = sqlite3.connect(':memory:')
        self.connection.execute('PRAGMA foreign_keys=ON')
        self.connection.executescript(SCHEMA.read_text(encoding='utf-8'))

    def tearDown(self):
        self.connection.close()

    def test_core_tables_exist(self):
        names = {row[0] for row in self.connection.execute("SELECT name FROM sqlite_master WHERE type='table'")}
        self.assertTrue({'projects','documents','pages','layers','design_objects','brand_profiles','certificate_verifications','export_jobs','backups','schema_migrations'} <= names)

    def test_foreign_key_cascade_removes_document_tree(self):
        db = self.connection
        db.execute("INSERT INTO projects VALUES ('doc','Test','2026-01-01',0,'General','{}')")
        db.execute("INSERT INTO documents VALUES ('doc','doc',1,'{}')")
        db.execute("INSERT INTO pages VALUES ('page','doc','Page 1',100,100,'#fff',0)")
        db.execute("INSERT INTO layers VALUES ('layer','page','Layer 1',1,0,0)")
        db.execute("INSERT INTO design_objects VALUES ('object','page','layer','text',0,'{}')")
        db.execute("DELETE FROM projects WHERE id='doc'")
        for table in ('documents','pages','layers','design_objects'):
            self.assertEqual(db.execute(f'SELECT COUNT(*) FROM {table}').fetchone()[0], 0, table)

    def test_invalid_page_dimensions_are_rejected(self):
        db = self.connection
        db.execute("INSERT INTO projects VALUES ('doc','Test','2026-01-01',0,'General','{}')")
        db.execute("INSERT INTO documents VALUES ('doc','doc',1,'{}')")
        with self.assertRaises(sqlite3.IntegrityError):
            db.execute("INSERT INTO pages VALUES ('page','doc','Page 1',0,100,'#fff',0)")

    def test_settings_upsert_keeps_the_latest_local_value(self):
        db=self.connection
        db.execute("INSERT INTO app_settings(key,value_json,updated_at) VALUES ('dsp.settings','{\"lang\":\"ar\"}','one')")
        db.execute("INSERT INTO app_settings(key,value_json,updated_at) VALUES ('dsp.settings','{\"lang\":\"en\"}','two') ON CONFLICT(key) DO UPDATE SET value_json=excluded.value_json,updated_at=excluded.updated_at")
        self.assertEqual(db.execute("SELECT value_json FROM app_settings WHERE key='dsp.settings'").fetchone()[0],'{\"lang\":\"en\"}')

    def test_integrity_check(self):
        self.assertEqual(self.connection.execute('PRAGMA integrity_check').fetchone()[0], 'ok')

if __name__ == '__main__':
    unittest.main()
