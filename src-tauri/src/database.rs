//! Private SQLite store for the Windows preview. No SQL or filenames cross IPC.
//! The Windows SDK SQLite library uses SQLite's C ABI. Statements borrow both
//! their connection and the bound strings until finalized.
use serde_json::{json, Value};
use std::{
    ffi::{c_char, c_int, c_void, CStr, CString},
    marker::PhantomData,
    path::Path,
    ptr,
};
type Handle = *mut c_void;
type Result<T> = std::result::Result<T, String>;
#[link(name = "winsqlite3", kind = "raw-dylib")]
extern "C" {
    fn sqlite3_open(filename: *const c_char, out: *mut Handle) -> c_int;
    fn sqlite3_close(db: Handle) -> c_int;
    fn sqlite3_errmsg(db: Handle) -> *const c_char;
    fn sqlite3_busy_timeout(db: Handle, ms: c_int) -> c_int;
    fn sqlite3_prepare_v2(
        db: Handle,
        sql: *const c_char,
        len: c_int,
        out: *mut Handle,
        tail: *mut *const c_char,
    ) -> c_int;
    fn sqlite3_bind_text(
        stmt: Handle,
        i: c_int,
        text: *const c_char,
        len: c_int,
        destructor: Option<unsafe extern "C" fn(Handle)>,
    ) -> c_int;
    fn sqlite3_step(stmt: Handle) -> c_int;
    fn sqlite3_column_text(stmt: Handle, i: c_int) -> *const u8;
    fn sqlite3_column_bytes(stmt: Handle, i: c_int) -> c_int;
    fn sqlite3_finalize(stmt: Handle) -> c_int;
}
struct Db(Handle);
struct Statement<'a> {
    ptr: Handle,
    _owner: PhantomData<&'a Db>,
}
impl Drop for Db {
    fn drop(&mut self) {
        unsafe {
            sqlite3_close(self.0);
        }
    }
}
impl Drop for Statement<'_> {
    fn drop(&mut self) {
        unsafe {
            sqlite3_finalize(self.ptr);
        }
    }
}
impl Statement<'_> {
    fn text(&self, i: c_int) -> Result<String> {
        // Read only while sqlite3_step reports a current row.
        unsafe {
            let p = sqlite3_column_text(self.ptr, i);
            if p.is_null() {
                return Err("Unreadable database field".into());
            }
            let size = sqlite3_column_bytes(self.ptr, i);
            String::from_utf8(std::slice::from_raw_parts(p, size as usize).to_vec())
                .map_err(|e| e.to_string())
        }
    }
}
impl Db {
    fn open(path: &Path) -> Result<Self> {
        let file = CString::new(path.to_str().ok_or("Invalid data directory")?)
            .map_err(|e| e.to_string())?;
        let mut raw = ptr::null_mut();
        let rc = unsafe { sqlite3_open(file.as_ptr(), &mut raw) };
        if raw.is_null() {
            return Err("Cannot open SQLite".into());
        }
        let db = Self(raw);
        db.check(rc)?;
        db.check(unsafe { sqlite3_busy_timeout(raw, 5000) })?;
        db.execute("PRAGMA synchronous=FULL", &[])?;
        Ok(db)
    }
    fn check(&self, rc: c_int) -> Result<()> {
        if rc == 0 {
            Ok(())
        } else {
            Err(unsafe { CStr::from_ptr(sqlite3_errmsg(self.0)) }
                .to_string_lossy()
                .into_owned())
        }
    }
    fn query(
        &self,
        sql: &str,
        args: &[&str],
        mut row: impl FnMut(&Statement) -> Result<()>,
    ) -> Result<()> {
        let mut ptr = ptr::null_mut();
        let sql = CString::new(sql).map_err(|e| e.to_string())?;
        self.check(unsafe {
            sqlite3_prepare_v2(self.0, sql.as_ptr(), -1, &mut ptr, ptr::null_mut())
        })?;
        if ptr.is_null() {
            return Err("Missing statement".into());
        }
        let stmt = Statement {
            ptr,
            _owner: PhantomData,
        };
        for (i, arg) in args.iter().enumerate() {
            let len = c_int::try_from(arg.len()).map_err(|_| "Record too large")?;
            // SQLITE_STATIC is safe here because args outlive stmt.
            self.check(unsafe {
                sqlite3_bind_text(ptr, (i + 1) as i32, arg.as_ptr().cast(), len, None)
            })?;
        }
        loop {
            match unsafe { sqlite3_step(ptr) } {
                100 => row(&stmt)?,
                101 => return Ok(()),
                rc => return self.check(rc),
            }
        }
    }
    fn execute(&self, sql: &str, args: &[&str]) -> Result<()> {
        self.query(sql, args, |_| Ok(()))
    }
    fn write(&self, changes: &Value) -> Result<()> {
        for (key, val) in changes.as_object().ok_or("Expected a change set")? {
            if !key.starts_with("hsr-path-intensity-") {
                return Err("Unexpected storage key".into());
            }
            match val {
                Value::String(text) => self.execute(
                    "INSERT OR REPLACE INTO records(name,body) VALUES(?1,?2)",
                    &[key, text],
                )?,
                Value::Null => self.execute("DELETE FROM records WHERE name=?1", &[key])?,
                _ => return Err("Invalid record".into()),
            }
        }
        Ok(())
    }
}
pub fn transaction(path: &Path, op: &str, changes: Value) -> Result<Value> {
    let db = Db::open(path)?;
    // Any error before COMMIT drops the connection and rolls back the entire batch.
    db.execute("BEGIN IMMEDIATE", &[])?;
    let mut version = String::new();
    db.query("PRAGMA user_version", &[], |r| {
        version = r.text(0)?;
        Ok(())
    })?;
    if version == "0" && op == "load" {
        db.execute(
            "CREATE TABLE records(name TEXT PRIMARY KEY,body TEXT NOT NULL) WITHOUT ROWID",
            &[],
        )?;
        db.write(&changes)?;
        db.execute("PRAGMA user_version=1", &[])?;
    } else if version != "1" {
        return Err("Unknown or missing database schema. Reopen Astral Ledger.".into());
    }
    let mut out = json!({});
    match op {
        "load" => db.query("SELECT name,body FROM records", &[], |r| {
            out[r.text(0)?] = Value::String(r.text(1)?);
            Ok(())
        })?,
        "save" => db.write(&changes)?,
        _ => return Err("Unknown database operation".into()),
    }
    db.execute("COMMIT", &[])?;
    Ok(out)
}
#[test]
fn migration_and_atomic_reopen() {
    let path = std::env::temp_dir().join(format!(
        "ledger-{}-{}.sqlite3",
        std::process::id(),
        std::time::SystemTime::now()
            .duration_since(std::time::UNIX_EPOCH)
            .unwrap()
            .as_nanos()
    ));
    let key = "hsr-path-intensity-char-demo";
    let seed = json!({(key):"Sylvia's 雪 ❄\0data"});
    assert_eq!(transaction(&path, "load", seed.clone()).unwrap(), seed);
    let big = "x".repeat(12 * 1024 * 1024);
    let batch = json!({(key):big,"hsr-path-intensity-roster-v1":"new"});
    transaction(&path, "save", batch.clone()).unwrap();
    assert_eq!(transaction(&path, "load", seed).unwrap(), batch);
    assert!(transaction(
        &path,
        "save",
        json!({(key):null,"hsr-path-intensity-invalid":42})
    )
    .is_err());
    assert_eq!(transaction(&path, "load", json!({})).unwrap(), batch);
    transaction(&path, "save", json!({(key):null})).unwrap();
    assert_eq!(
        transaction(&path, "load", json!({})).unwrap(),
        json!({"hsr-path-intensity-roster-v1":"new"})
    );
    std::fs::remove_file(path).unwrap();
}
