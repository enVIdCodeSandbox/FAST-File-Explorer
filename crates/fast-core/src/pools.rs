//! Dedicated bounded worker pools so background scans never starve active UI requests.

use crate::resources::Budget;
use parking_lot::RwLock;
use rayon::{ThreadPool, ThreadPoolBuilder};
use std::sync::Arc;

struct Slot {
    threads: usize,
    pool: Arc<ThreadPool>,
}

/// Separate thread pools for interactive I/O, background indexing/usage/cache flushes,
/// visible viewport thumbnails, and background/slow thumbnails.
pub struct WorkerPools {
    active_io: RwLock<Slot>,
    background_io: RwLock<Slot>,
    thumb_fast: RwLock<Slot>,
    thumb_bg: RwLock<Slot>,
}

fn target_counts(budget: &Budget) -> (usize, usize, usize, usize) {
    let active = if budget.background { 1 } else { budget.io_threads.max(1) };
    let bg = budget.index_threads.max(1);
    let tf = budget.thumb_threads.max(1);
    let tb = budget.slow_thumb_threads.max(1);
    (active, bg, tf, tb)
}

fn build_pool(prefix: &'static str, threads: usize) -> Arc<ThreadPool> {
    let count = threads.max(1);
    let pool = ThreadPoolBuilder::new()
        .num_threads(count)
        .thread_name(move |idx| format!("{prefix}-{idx}"))
        .build()
        .unwrap_or_else(|_| ThreadPoolBuilder::new().num_threads(1).build().expect("single-thread fallback pool"));
    Arc::new(pool)
}

fn update_slot(slot: &RwLock<Slot>, prefix: &'static str, desired: usize) {
    let desired = desired.max(1);
    if slot.read().threads == desired {
        return;
    }
    let mut w = slot.write();
    if w.threads == desired {
        return;
    }
    w.threads = desired;
    w.pool = build_pool(prefix, desired);
}

impl WorkerPools {
    pub fn new(budget: &Budget) -> Self {
        let (active, bg, tf, tb) = target_counts(budget);
        Self {
            active_io: RwLock::new(Slot { threads: active, pool: build_pool("fast-active-io", active) }),
            background_io: RwLock::new(Slot { threads: bg, pool: build_pool("fast-bg-io", bg) }),
            thumb_fast: RwLock::new(Slot { threads: tf, pool: build_pool("fast-thumb-fast", tf) }),
            thumb_bg: RwLock::new(Slot { threads: tb, pool: build_pool("fast-thumb-bg", tb) }),
        }
    }

    /// Update pool sizes when the resource budget changes. Pools whose size
    /// did not change are left untouched.
    pub fn resize(&self, budget: &Budget) {
        let (active, bg, tf, tb) = target_counts(budget);
        update_slot(&self.active_io, "fast-active-io", active);
        update_slot(&self.background_io, "fast-bg-io", bg);
        update_slot(&self.thumb_fast, "fast-thumb-fast", tf);
        update_slot(&self.thumb_bg, "fast-thumb-bg", tb);
    }

    /// Active folder listing, interactive stats, columns, and search queries.
    pub fn active_io(&self) -> Arc<ThreadPool> {
        self.active_io.read().pool.clone()
    }

    /// Background indexing, folder size sweeps, disk usage scans, and cache persistence.
    pub fn background_io(&self) -> Arc<ThreadPool> {
        self.background_io.read().pool.clone()
    }

    /// Viewport-visible fast thumbnail decoding.
    pub fn thumb_fast(&self) -> Arc<ThreadPool> {
        self.thumb_fast.read().pool.clone()
    }

    /// Off-screen prewarm and slow video/remote thumbnail decoding.
    pub fn thumb_bg(&self) -> Arc<ThreadPool> {
        self.thumb_bg.read().pool.clone()
    }

    pub fn counts(&self) -> (usize, usize, usize, usize) {
        (
            self.active_io.read().threads,
            self.background_io.read().threads,
            self.thumb_fast.read().threads,
            self.thumb_bg.read().threads,
        )
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::sync::atomic::{AtomicBool, AtomicUsize, Ordering};
    use std::time::Duration;

    #[test]
    fn separate_pools_run_concurrently_without_starving_active_io() {
        let mut b = Budget::minimal();
        b.io_threads = 2;
        b.index_threads = 1;
        let pools = WorkerPools::new(&b);

        let bg_entered = Arc::new(AtomicBool::new(false));
        let bg_release = Arc::new(AtomicBool::new(false));
        let bg_entered2 = bg_entered.clone();
        let bg_release2 = bg_release.clone();

        pools.background_io().spawn(move || {
            bg_entered2.store(true, Ordering::SeqCst);
            while !bg_release2.load(Ordering::SeqCst) {
                std::thread::sleep(Duration::from_millis(5));
            }
        });

        while !bg_entered.load(Ordering::SeqCst) {
            std::thread::sleep(Duration::from_millis(2));
        }

        // Active I/O must finish immediately even while background_io's sole thread is busy.
        let active_ran = AtomicUsize::new(0);
        pools.active_io().install(|| {
            active_ran.fetch_add(1, Ordering::SeqCst);
        });
        assert_eq!(active_ran.load(Ordering::SeqCst), 1);

        bg_release.store(true, Ordering::SeqCst);
    }

    #[test]
    fn resize_updates_thread_counts() {
        let mut b = Budget::minimal();
        b.io_threads = 2;
        b.index_threads = 1;
        b.thumb_threads = 2;
        b.slow_thumb_threads = 1;
        let pools = WorkerPools::new(&b);
        assert_eq!(pools.counts(), (2, 1, 2, 1));

        b.io_threads = 6;
        b.index_threads = 4;
        b.thumb_threads = 4;
        b.slow_thumb_threads = 2;
        pools.resize(&b);
        assert_eq!(pools.counts(), (6, 4, 4, 2));

        // Background mode caps active_io to 1 while preserving bg/thumb floors.
        b.background = true;
        pools.resize(&b);
        assert_eq!(pools.counts(), (1, 4, 4, 2));
    }
}
