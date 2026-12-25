use serde_json::{json, Value};
use std::{
    fs,
    io::{self, Write},
    path::{Path, PathBuf},
    time::UNIX_EPOCH,
};

const LIMIT: u64 = 30 * 1024 * 1024;
// MoveFileW fails if the destination already exists, even on volumes without hard links.
fn move_new(src: &Path, dst: &Path) -> io::Result<()> {
    use std::os::windows::ffi::OsStrExt;
    #[link(name = "kernel32")]
    extern "system" {
        fn MoveFileW(from: *const u16, to: *const u16) -> i32;
    }
    let wide = |p: &Path| {
        p.as_os_str()
            .encode_wide()
            .chain(Some(0))
            .collect::<Vec<u16>>()
    };
    let (from, to) = (wide(src), wide(dst));
    // Both buffers are NUL-terminated and live through the call.
    if unsafe { MoveFileW(from.as_ptr(), to.as_ptr()) } == 0 {
        return Err(io::Error::last_os_error());
    }
    Ok(())
}
fn invalid(msg: &str) -> io::Error {
    io::Error::new(io::ErrorKind::InvalidInput, msg)
}

fn file(dir: &Path, name: &str) -> io::Result<PathBuf> {
    if name.len() > 180
        || name.starts_with('.')
        || !name.to_ascii_lowercase().ends_with(".json")
        || name
            .chars()
            .any(|c| c.is_control() || r#"<>:"/\|?*"#.contains(c))
    {
        return Err(invalid("Invalid character filename"));
    }
    let path = dir.join(name);
    if let Ok(m) = path.symlink_metadata() {
        if !m.is_file() {
            return Err(invalid("Expected a regular file"));
        }
    }
    Ok(path)
}

fn stamp(path: &Path) -> io::Result<u64> {
    Ok(path
        .metadata()?
        .modified()?
        .duration_since(UNIX_EPOCH)
        .map_err(|_| invalid("Invalid timestamp"))?
        .as_micros() as u64)
}

fn check(path: &Path, expected: Option<u64>) -> io::Result<()> {
    let actual = if path.try_exists()? {
        Some(stamp(path)?)
    } else {
        None
    };
    if actual != expected {
        return Err(invalid(
            "File changed outside Astral Ledger. Check the folder first.",
        ));
    }
    Ok(())
}

fn archive(dir: &Path, path: &Path) -> io::Result<()> {
    let history = dir.join("Recovery");
    fs::create_dir_all(&history)?;
    let name = path.file_name().unwrap().to_string_lossy();
    let id = std::time::SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .unwrap()
        .as_nanos();
    fs::copy(path, history.join(format!("{id}-{name}")))?;
    // Bound automatic history per file.
    let suffix = format!("-{name}");
    let mut copies: Vec<_> = fs::read_dir(history)?
        .flatten()
        .filter(|e| {
            let s = e.file_name();
            let s = s.to_string_lossy();
            s.strip_suffix(&suffix)
                .is_some_and(|p| p.parse::<u128>().is_ok())
        })
        .map(|e| e.path())
        .collect();
    copies.sort();
    for old in copies.iter().rev().skip(20) {
        let _ = fs::remove_file(old);
    }
    Ok(())
}

pub fn run(
    dir: &Path,
    op: &str,
    name: &str,
    data: &str,
    expected: Option<u64>,
) -> io::Result<Value> {
    fs::create_dir_all(dir)?;
    if op == "list" {
        let mut files = vec![];
        for ent in fs::read_dir(dir)? {
            let ent = ent?;
            let name = ent.file_name().to_string_lossy().into_owned();
            if let Ok(p) = file(dir, &name) {
                files.push(json!({"name":name,"mtime":stamp(&p)?,"size":p.metadata()?.len()}));
            }
        }
        return Ok(json!({"path":dir,"files":files}));
    }
    if op == "open" {
        std::process::Command::new("explorer.exe")
            .arg(dir)
            .spawn()?;
        return Ok(Value::Null);
    }
    let p = file(dir, name)?;
    check(&p, expected)?;
    match op {
        "read" => {
            if p.metadata()?.len() > LIMIT {
                return Err(invalid("File exceeds 30 MB"));
            }
            Ok(json!(fs::read_to_string(p)?))
        }
        "remove" => {
            archive(dir, &p)?;
            fs::remove_file(p)?;
            Ok(json!(true))
        }
        "rename" => {
            let dest = file(dir, data)?;
            if dest.try_exists()? {
                return Ok(json!(false));
            }
            move_new(&p, &dest)?;
            Ok(json!(stamp(&dest)?))
        }
        "write" => {
            if data.len() as u64 > LIMIT {
                return Err(invalid("File exceeds 30 MB"));
            }
            let obj: Value = serde_json::from_str(data)?;
            if !obj["state"]["classes"].is_array() {
                return Err(invalid("Expected a character"));
            }
            // A file left by a crash must never block a later save, so every write gets its own name.
            static WRITES: std::sync::atomic::AtomicU64 = std::sync::atomic::AtomicU64::new(0);
            let unique = std::time::SystemTime::now()
                .duration_since(UNIX_EPOCH)
                .map_or(0, |d| d.as_nanos());
            let tmp = dir.join(format!(
                ".{}-{unique}-{}-{}.saving",
                std::process::id(),
                WRITES.fetch_add(1, std::sync::atomic::Ordering::Relaxed),
                name
            ));
            let mut out = fs::OpenOptions::new()
                .write(true)
                .create_new(true)
                .open(&tmp)?;
            let result = (|| {
                out.write_all(data.as_bytes())?;
                out.sync_all()?;
                drop(out);
                check(&p, expected)?;
                if expected.is_some() {
                    archive(dir, &p)?;
                    check(&p, expected)?;
                    fs::rename(&tmp, &p)?;
                } else {
                    move_new(&tmp, &p)?;
                }
                Ok(json!(stamp(&p)?))
            })();
            let _ = fs::remove_file(tmp);
            result
        }
        _ => Err(invalid("Unknown operation")),
    }
}

#[test]
fn isolated_storage() {
    let dir = std::env::temp_dir().join(format!(
        "al-test-{}-{}",
        std::process::id(),
        std::time::SystemTime::now()
            .duration_since(UNIX_EPOCH)
            .unwrap()
            .as_nanos()
    ));
    fs::create_dir(&dir).unwrap();
    let name = "Demo.json";
    let save = r#"{"state":{"classes":[]}}"#;
    for n in [
        "../a.json",
        "a\\b.json",
        "a.txt",
        ".hidden.json",
        "x:y.json",
    ] {
        assert!(file(&dir, n).is_err())
    }
    let t = run(&dir, "write", name, save, None).unwrap().as_u64();
    assert!(run(&dir, "write", name, save, None).is_err());
    assert!(run(&dir, "remove", name, "", Some(1)).is_err());
    assert_eq!(run(&dir, "read", name, "", t).unwrap(), save);
    let t = run(&dir, "write", name, save, t).unwrap().as_u64();
    let t = run(&dir, "rename", name, "B.json", t).unwrap().as_u64();
    // A staging file left by an earlier crash must not block saving.
    fs::write(dir.join(format!(".{}-C.json.saving", std::process::id())), "x").unwrap();
    run(&dir, "write", "C.json", save, None).unwrap();
    run(&dir, "remove", "B.json", "", t).unwrap();
    assert_eq!(fs::read_dir(dir.join("Recovery")).unwrap().count(), 2);
    fs::remove_dir_all(dir).unwrap();
}
