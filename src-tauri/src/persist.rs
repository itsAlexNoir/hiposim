//! Crash-safe, debounced persistence for the app's single JSON state file.
//!
//! The frontend's Zustand `persist` middleware serialises the whole store on
//! every change — i.e. on every keystroke. Writing each of those to disk
//! straight from the webview (as the old `@tauri-apps/plugin-fs` adapter
//! did) had two problems:
//!
//! * **Ordering**: each write was an independent async IPC call, so two
//!   quick edits could land on disk in the wrong order and leave the older
//!   state persisted.
//! * **Atomicity**: `writeTextFile` truncates then writes in place. A crash
//!   or power loss mid-write left a truncated, unparsable file — and with
//!   it, every vivienda the user had entered.
//!
//! Here `save` only swaps the latest snapshot into memory (cheap, never
//! blocks on I/O); a background writer coalesces bursts and writes once the
//! input has been quiet for [`DEBOUNCE`], using write-to-temp + fsync +
//! rename so the file on disk is always either the old or the new complete
//! state. The previous good state is kept as a `.bak`, which `load` falls
//! back to if the main file is ever unreadable. [`Persister::flush`] writes
//! any pending snapshot synchronously and is called on app exit, so the
//! debounce never loses the last edit.

use std::fs::{self, File};
use std::io::Write;
use std::path::{Path, PathBuf};
use std::sync::{Arc, Condvar, Mutex};
use std::thread;
use std::time::{Duration, Instant};

/// How long the input must be idle before a snapshot is written to disk.
pub const DEBOUNCE: Duration = Duration::from_millis(400);

const FILE_NAME: &str = "hiposim-state.json";

#[derive(Default)]
struct Pending {
    snapshot: Option<String>,
    last_update: Option<Instant>,
}

struct Shared {
    dir: PathBuf,
    pending: Mutex<Pending>,
    wake: Condvar,
    /// Serialises actual disk writes between the background writer and `flush`.
    write_lock: Mutex<()>,
}

#[derive(Clone)]
pub struct Persister {
    shared: Arc<Shared>,
}

impl Persister {
    /// Creates the persister and spawns its background writer thread.
    pub fn new(dir: PathBuf) -> Self {
        let shared = Arc::new(Shared {
            dir,
            pending: Mutex::new(Pending::default()),
            wake: Condvar::new(),
            write_lock: Mutex::new(()),
        });
        let worker = Arc::clone(&shared);
        thread::Builder::new()
            .name("hiposim-persist".into())
            .spawn(move || writer_loop(&worker))
            .expect("failed to spawn persistence thread");
        Self { shared }
    }

    /// Reads the stored state, falling back to the last good backup if the
    /// main file is missing its closing bytes or otherwise not valid JSON.
    pub fn load(&self) -> Option<String> {
        load_from(&self.shared.dir)
    }

    /// Queues `snapshot` as the latest state. Never touches the disk itself.
    pub fn save(&self, snapshot: String) {
        let mut p = self.shared.pending.lock().unwrap_or_else(|e| e.into_inner());
        p.snapshot = Some(snapshot);
        p.last_update = Some(Instant::now());
        self.shared.wake.notify_one();
    }

    /// Synchronously writes any pending snapshot. Safe to call repeatedly.
    pub fn flush(&self) -> std::io::Result<()> {
        let snapshot = {
            let mut p = self.shared.pending.lock().unwrap_or_else(|e| e.into_inner());
            p.last_update = None;
            p.snapshot.take()
        };
        match snapshot {
            Some(s) => write_locked(&self.shared, &s),
            None => Ok(()),
        }
    }

    /// Deletes the stored state and its backup, discarding anything pending.
    pub fn clear(&self) -> std::io::Result<()> {
        {
            let mut p = self.shared.pending.lock().unwrap_or_else(|e| e.into_inner());
            p.snapshot = None;
            p.last_update = None;
        }
        let _guard = self.shared.write_lock.lock().unwrap_or_else(|e| e.into_inner());
        for path in [main_path(&self.shared.dir), backup_path(&self.shared.dir)] {
            match fs::remove_file(&path) {
                Ok(()) => {}
                Err(e) if e.kind() == std::io::ErrorKind::NotFound => {}
                Err(e) => return Err(e),
            }
        }
        Ok(())
    }
}

fn writer_loop(shared: &Shared) {
    loop {
        let snapshot = {
            let mut p = shared.pending.lock().unwrap_or_else(|e| e.into_inner());
            // Sleep until there is something to write...
            while p.snapshot.is_none() {
                p = shared.wake.wait(p).unwrap_or_else(|e| e.into_inner());
            }
            // ...then until the input has been quiet for DEBOUNCE. Every new
            // `save` pushes `last_update` forward, so a burst of keystrokes
            // results in a single write.
            while let Some(last) = p.last_update {
                let elapsed = last.elapsed();
                if elapsed >= DEBOUNCE {
                    break;
                }
                p = shared
                    .wake
                    .wait_timeout(p, DEBOUNCE - elapsed)
                    .unwrap_or_else(|e| e.into_inner())
                    .0;
            }
            p.last_update = None;
            p.snapshot.take()
        };
        if let Some(s) = snapshot {
            if let Err(e) = write_locked(shared, &s) {
                eprintln!("hiposim: no se pudo guardar el estado: {e}");
            }
        }
    }
}

fn write_locked(shared: &Shared, snapshot: &str) -> std::io::Result<()> {
    let _guard = shared.write_lock.lock().unwrap_or_else(|e| e.into_inner());
    write_atomic(&shared.dir, snapshot)
}

fn main_path(dir: &Path) -> PathBuf {
    dir.join(FILE_NAME)
}

fn backup_path(dir: &Path) -> PathBuf {
    dir.join(format!("{FILE_NAME}.bak"))
}

fn tmp_path(dir: &Path) -> PathBuf {
    dir.join(format!("{FILE_NAME}.tmp"))
}

/// write tmp → fsync → (main → .bak) → (tmp → main). `rename` replaces the
/// destination atomically on every platform Tauri targets (on Windows Rust
/// uses `MoveFileExW(MOVEFILE_REPLACE_EXISTING)`).
pub(crate) fn write_atomic(dir: &Path, contents: &str) -> std::io::Result<()> {
    fs::create_dir_all(dir)?;
    let tmp = tmp_path(dir);
    {
        let mut f = File::create(&tmp)?;
        f.write_all(contents.as_bytes())?;
        f.sync_all()?;
    }
    let main = main_path(dir);
    if is_valid_json_file(&main) {
        // Only rotate a *good* file into the backup slot, so a corrupt main
        // file can never overwrite the last known-good backup.
        fs::rename(&main, backup_path(dir))?;
    }
    fs::rename(&tmp, &main)?;
    Ok(())
}

pub(crate) fn load_from(dir: &Path) -> Option<String> {
    [main_path(dir), backup_path(dir)]
        .into_iter()
        .filter_map(|p| fs::read_to_string(p).ok())
        .find(|s| serde_json::from_str::<serde::de::IgnoredAny>(s).is_ok())
}

fn is_valid_json_file(path: &Path) -> bool {
    fs::read_to_string(path)
        .map(|s| serde_json::from_str::<serde::de::IgnoredAny>(&s).is_ok())
        .unwrap_or(false)
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::sync::atomic::{AtomicU32, Ordering};

    fn temp_dir() -> PathBuf {
        static N: AtomicU32 = AtomicU32::new(0);
        let dir = std::env::temp_dir().join(format!(
            "hiposim-persist-test-{}-{}",
            std::process::id(),
            N.fetch_add(1, Ordering::Relaxed)
        ));
        let _ = fs::remove_dir_all(&dir);
        dir
    }

    #[test]
    fn round_trips_and_keeps_a_backup() {
        let dir = temp_dir();
        write_atomic(&dir, r#"{"v":1}"#).unwrap();
        write_atomic(&dir, r#"{"v":2}"#).unwrap();
        assert_eq!(load_from(&dir).as_deref(), Some(r#"{"v":2}"#));
        assert_eq!(fs::read_to_string(backup_path(&dir)).unwrap(), r#"{"v":1}"#);
        assert!(!tmp_path(&dir).exists());
        fs::remove_dir_all(dir).unwrap();
    }

    #[test]
    fn falls_back_to_backup_when_main_is_truncated() {
        let dir = temp_dir();
        write_atomic(&dir, r#"{"v":1}"#).unwrap();
        write_atomic(&dir, r#"{"v":2}"#).unwrap();
        fs::write(main_path(&dir), r#"{"v":"#).unwrap(); // simulated torn write
        assert_eq!(load_from(&dir).as_deref(), Some(r#"{"v":1}"#));
        // A corrupt main file must not clobber the good backup on the next write.
        write_atomic(&dir, r#"{"v":3}"#).unwrap();
        assert_eq!(fs::read_to_string(backup_path(&dir)).unwrap(), r#"{"v":1}"#);
        assert_eq!(load_from(&dir).as_deref(), Some(r#"{"v":3}"#));
        fs::remove_dir_all(dir).unwrap();
    }

    #[test]
    fn missing_directory_loads_nothing() {
        assert_eq!(load_from(&temp_dir()), None);
    }

    #[test]
    fn debounces_bursts_and_flush_writes_the_latest() {
        let dir = temp_dir();
        let p = Persister::new(dir.clone());
        for i in 0..50 {
            p.save(format!(r#"{{"v":{i}}}"#));
        }
        // Nothing hits the disk while the burst is still "hot"...
        assert_eq!(load_from(&dir), None);
        // ...and an explicit flush (as on app exit) writes only the last one.
        p.flush().unwrap();
        assert_eq!(load_from(&dir).as_deref(), Some(r#"{"v":49}"#));
        assert!(!backup_path(&dir).exists(), "a burst must produce one write, not 50");
        p.clear().unwrap();
        assert_eq!(load_from(&dir), None);
        let _ = fs::remove_dir_all(dir);
    }

    #[test]
    fn background_writer_persists_after_the_debounce() {
        let dir = temp_dir();
        let p = Persister::new(dir.clone());
        p.save(r#"{"v":"late"}"#.into());
        thread::sleep(DEBOUNCE + Duration::from_millis(400));
        assert_eq!(load_from(&dir).as_deref(), Some(r#"{"v":"late"}"#));
        let _ = fs::remove_dir_all(dir);
    }
}
