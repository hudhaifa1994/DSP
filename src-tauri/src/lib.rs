
use rusqlite::{params, Connection};
use serde::Serialize;
use std::{collections::HashMap, fs, path::PathBuf, sync::Mutex};
use tauri::{Manager, State};

struct AppDb(Mutex<Connection>);
#[derive(Serialize)]
struct ProjectRecord { id: String, title: String, updated_at: String, favorite: bool, category: String, document_json: String }
const CURRENT_SCHEMA_VERSION: i64 = 1;
const DATABASE_MIGRATIONS: &[(i64, &str)] = &[(1, include_str!("database/schema.sql"))];

fn apply_migrations(conn: &mut Connection) -> Result<(), String> {
    conn.execute_batch("PRAGMA foreign_keys = ON;").map_err(|e| e.to_string())?;
    let mut version = conn.pragma_query_value(None, "user_version", |row| row.get::<_, i64>(0)).map_err(|e| e.to_string())?;
    if version > CURRENT_SCHEMA_VERSION {
        return Err(format!("Database schema version {version} is newer than this app supports ({CURRENT_SCHEMA_VERSION})"));
    }
    for &(migration_version, sql) in DATABASE_MIGRATIONS {
        if migration_version <= version { continue; }
        let tx = conn.transaction().map_err(|e| e.to_string())?;
        tx.execute_batch(sql).map_err(|e| format!("Database migration {migration_version} failed: {e}"))?;
        tx.execute("INSERT OR IGNORE INTO schema_migrations(version) VALUES (?1)", params![migration_version]).map_err(|e| e.to_string())?;
        tx.pragma_update(None, "user_version", migration_version).map_err(|e| e.to_string())?;
        tx.commit().map_err(|e| format!("Database migration {migration_version} could not commit: {e}"))?;
        version = migration_version;
    }
    Ok(())
}

fn init_db(path: &PathBuf) -> Result<Connection, String> {
    if let Some(parent) = path.parent() { fs::create_dir_all(parent).map_err(|e| e.to_string())?; }
    let mut conn = Connection::open(path).map_err(|e| e.to_string())?;
    apply_migrations(&mut conn)?;
    Ok(conn)
}
#[tauri::command]
fn save_project_record(state: State<'_, AppDb>, id: String, title: String, updated_at: String, favorite: bool, category: String, document_json: String) -> Result<(), String> {
    let document: serde_json::Value = serde_json::from_str(&document_json).map_err(|e| format!("Invalid document JSON: {e}"))?;
    if document.get("id").and_then(|v|v.as_str()) != Some(id.as_str()) { return Err("Project ID does not match document ID".into()); }
    let pages = document.get("pages").and_then(|v|v.as_array()).ok_or("Document has no pages array")?;
    if pages.is_empty() || pages.len() > 200 { return Err("Page count must be between 1 and 200".into()); }
    let object_count: usize = pages.iter().map(|p|p.get("objects").and_then(|v|v.as_array()).map_or(0,|a|a.len())).sum();
    if object_count > 10_000 { return Err("Document exceeds the 10,000 object limit".into()); }
    let mut conn = state.0.lock().map_err(|e| e.to_string())?;
    let tx = conn.transaction().map_err(|e|e.to_string())?;
    tx.execute("INSERT INTO projects(id,title,updated_at,favorite,category,document_json) VALUES (?1,?2,?3,?4,?5,?6) ON CONFLICT(id) DO UPDATE SET title=excluded.title,updated_at=excluded.updated_at,favorite=excluded.favorite,category=excluded.category,document_json=excluded.document_json", params![id,title,updated_at,favorite as i32,category,document_json]).map_err(|e| e.to_string())?;
    let doc_id=document.get("id").and_then(|v|v.as_str()).unwrap_or(&id);
    let version=document.get("version").and_then(|v|v.as_i64()).unwrap_or(1);
    let metadata=document.get("metadata").cloned().unwrap_or_else(||serde_json::json!({})).to_string();
    tx.execute("INSERT INTO documents(id,project_id,version,metadata_json) VALUES (?1,?2,?3,?4) ON CONFLICT(id) DO UPDATE SET version=excluded.version,metadata_json=excluded.metadata_json",params![doc_id,id,version,metadata]).map_err(|e|e.to_string())?;
    tx.execute("DELETE FROM pages WHERE document_id=?1",params![doc_id]).map_err(|e|e.to_string())?;
    for (page_index,page) in pages.iter().enumerate() {
        let page_id=page.get("id").and_then(|v|v.as_str()).ok_or("Page is missing id")?;
        let width=page.get("width").and_then(|v|v.as_f64()).filter(|v|*v>0.0).ok_or("Page width is invalid")?;
        let height=page.get("height").and_then(|v|v.as_f64()).filter(|v|*v>0.0).ok_or("Page height is invalid")?;
        let name=page.get("name").and_then(|v|v.as_str()).unwrap_or("Page");
        let background=page.get("background").and_then(|v|v.as_str()).unwrap_or("#ffffff");
        tx.execute("INSERT INTO pages(id,document_id,name,width,height,background,sort_order) VALUES (?1,?2,?3,?4,?5,?6,?7)",params![page_id,doc_id,name,width,height,background,page_index as i64]).map_err(|e|e.to_string())?;
        if let Some(layers)=page.get("layers").and_then(|v|v.as_array()) {
            for (layer_index,layer) in layers.iter().enumerate() {
                let layer_id=layer.get("id").and_then(|v|v.as_str()).ok_or("Layer is missing id")?;
                let layer_name=layer.get("name").and_then(|v|v.as_str()).unwrap_or("Layer");
                let visible=layer.get("visible").and_then(|v|v.as_bool()).unwrap_or(true);
                let locked=layer.get("locked").and_then(|v|v.as_bool()).unwrap_or(false);
                tx.execute("INSERT INTO layers(id,page_id,name,visible,locked,sort_order) VALUES (?1,?2,?3,?4,?5,?6)",params![layer_id,page_id,layer_name,visible as i32,locked as i32,layer_index as i64]).map_err(|e|e.to_string())?;
            }
        }
        if let Some(objects)=page.get("objects").and_then(|v|v.as_array()) {
            for (object_index,obj) in objects.iter().enumerate() {
                let object_id=obj.get("id").and_then(|v|v.as_str()).ok_or("Object is missing id")?;
                let object_type=obj.get("type").and_then(|v|v.as_str()).unwrap_or("unknown");
                let layer_id=obj.get("layerId").and_then(|v|v.as_str());
                tx.execute("INSERT INTO design_objects(id,page_id,layer_id,object_type,sort_order,object_json) VALUES (?1,?2,?3,?4,?5,?6)",params![object_id,page_id,layer_id,object_type,object_index as i64,obj.to_string()]).map_err(|e|e.to_string())?;
            }
        }
    }
    tx.commit().map_err(|e|e.to_string())?;
    Ok(())
}
#[tauri::command]
fn list_project_records(state: State<'_, AppDb>) -> Result<Vec<ProjectRecord>, String> {
    let conn = state.0.lock().map_err(|e| e.to_string())?;
    let mut stmt = conn.prepare("SELECT id,title,updated_at,favorite,category,document_json FROM projects ORDER BY updated_at DESC").map_err(|e| e.to_string())?;
    let rows = stmt.query_map([], |r| Ok(ProjectRecord { id:r.get(0)?, title:r.get(1)?, updated_at:r.get(2)?, favorite:r.get::<_,i32>(3)? != 0, category:r.get(4)?, document_json:r.get(5)? })).map_err(|e| e.to_string())?;
    rows.collect::<Result<Vec<_>,_>>().map_err(|e| e.to_string())
}
#[tauri::command]
fn delete_project_record(state: State<'_, AppDb>, id: String) -> Result<(), String> {
    state.0.lock().map_err(|e| e.to_string())?.execute("DELETE FROM projects WHERE id=?1", params![id]).map_err(|e| e.to_string())?; Ok(())
}
#[tauri::command]
fn save_app_data(state: State<'_, AppDb>, key: String, value_json: String) -> Result<(), String> {
    const ALLOWED: [&str; 3] = ["dsp.settings", "dsp.brands", "dsp.certificates"];
    if !ALLOWED.contains(&key.as_str()) { return Err("Unsupported app data key".into()); }
    if value_json.len() > 20 * 1024 * 1024 { return Err("App data exceeds 20 MB".into()); }
    let _: serde_json::Value = serde_json::from_str(&value_json).map_err(|e|format!("Invalid app data JSON: {e}"))?;
    let conn=state.0.lock().map_err(|e|e.to_string())?;
    conn.execute("INSERT INTO app_settings(key,value_json,updated_at) VALUES (?1,?2,?3) ON CONFLICT(key) DO UPDATE SET value_json=excluded.value_json,updated_at=excluded.updated_at",params![key,value_json,chrono_free_timestamp()]).map_err(|e|e.to_string())?;
    Ok(())
}
#[tauri::command]
fn load_app_data(state: State<'_, AppDb>) -> Result<HashMap<String,String>, String> {
    let conn=state.0.lock().map_err(|e|e.to_string())?;
    let mut stmt=conn.prepare("SELECT key,value_json FROM app_settings WHERE key IN ('dsp.settings','dsp.brands','dsp.certificates')").map_err(|e|e.to_string())?;
    let rows=stmt.query_map([],|r|Ok((r.get::<_,String>(0)?,r.get::<_,String>(1)?))).map_err(|e|e.to_string())?;
    let mut data=HashMap::new();for row in rows{let(k,v)=row.map_err(|e|e.to_string())?;data.insert(k,v);}Ok(data)
}
#[tauri::command]
fn check_database_integrity(state: State<'_, AppDb>) -> Result<Vec<String>, String> {
    let conn=state.0.lock().map_err(|e|e.to_string())?;
    let mut stmt=conn.prepare("PRAGMA integrity_check").map_err(|e|e.to_string())?;
    let rows=stmt.query_map([],|r|r.get::<_,String>(0)).map_err(|e|e.to_string())?;
    rows.collect::<Result<Vec<_>,_>>().map_err(|e|e.to_string())
}
#[tauri::command]
fn backup_database(app: tauri::AppHandle, state: State<'_, AppDb>) -> Result<String, String> {
    let dir = app.path().app_data_dir().map_err(|e| e.to_string())?;
    let backups = dir.join("Backups"); fs::create_dir_all(&backups).map_err(|e| e.to_string())?;
    let dst = backups.join(format!("backup-{}.sqlite", chrono_free_timestamp()));
    let path = dst.to_string_lossy().to_string();
    state.0.lock().map_err(|e| e.to_string())?.execute("VACUUM INTO ?1", params![path]).map_err(|e| e.to_string())?;
    Ok(dst.to_string_lossy().to_string())
}
fn chrono_free_timestamp() -> String { std::time::SystemTime::now().duration_since(std::time::UNIX_EPOCH).unwrap_or_default().as_secs().to_string() }

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_dialog::init())
        .setup(|app| {
            let path = app.path().app_data_dir()?.join("design-studio.sqlite");
            let conn = init_db(&path).map_err(std::io::Error::other)?;
            app.manage(AppDb(Mutex::new(conn)));
            Ok(())
        })
        .invoke_handler(tauri::generate_handler![save_project_record, list_project_records, delete_project_record, backup_database, check_database_integrity, save_app_data, load_app_data])
        .run(tauri::generate_context!())
        .expect("error while running Design Studio Pro");
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn migrations_initialize_once_and_record_schema_version() {
        let mut conn = Connection::open_in_memory().unwrap();
        apply_migrations(&mut conn).unwrap();
        let version: i64 = conn.pragma_query_value(None, "user_version", |row| row.get(0)).unwrap();
        assert_eq!(version, CURRENT_SCHEMA_VERSION);
        let applied: i64 = conn.query_row("SELECT COUNT(*) FROM schema_migrations WHERE version=1", [], |row| row.get(0)).unwrap();
        assert_eq!(applied, 1);
        apply_migrations(&mut conn).unwrap();
        let rows: i64 = conn.query_row("SELECT COUNT(*) FROM schema_migrations", [], |row| row.get(0)).unwrap();
        assert_eq!(rows, 1);
    }

    #[test]
    fn rejects_a_database_created_by_a_newer_app() {
        let mut conn = Connection::open_in_memory().unwrap();
        conn.pragma_update(None, "user_version", CURRENT_SCHEMA_VERSION + 1).unwrap();
        let error = apply_migrations(&mut conn).unwrap_err();
        assert!(error.contains("newer than this app supports"));
    }

    #[test]
    fn init_db_creates_a_persistent_database_file() {
        let path = std::env::temp_dir().join(format!(
            "dsp-init-db-{}-{}.sqlite",
            std::process::id(),
            std::time::SystemTime::now()
                .duration_since(std::time::UNIX_EPOCH)
                .unwrap()
                .as_nanos()
        ));
        let conn = init_db(&path).unwrap();
        let version: i64 = conn
            .pragma_query_value(None, "user_version", |row| row.get(0))
            .unwrap();
        assert_eq!(version, CURRENT_SCHEMA_VERSION);
        drop(conn);
        assert!(path.is_file());
        fs::remove_file(path).unwrap();
    }
}
