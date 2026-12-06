//! Rich properties for the details pane: more than Explorer shows, and
//! computed off the UI thread.

use crate::drives::{self, Drive};
use crate::index::{Index, NO_PARENT};
use crate::{to_millis, CoreError, Result};
use serde::Serialize;
use std::collections::HashMap;
use std::fs;
use std::path::Path;
use std::sync::atomic::AtomicBool;

#[derive(Serialize, Debug, Clone)]
#[serde(rename_all = "camelCase")]
pub struct UnixInfo {
    /// e.g. `rwxr-xr-x`
    pub mode: String,
    /// e.g. `755`
    pub octal: String,
    pub uid: u32,
    pub gid: u32,
    pub inode: u64,
    pub hard_links: u64,
}

#[derive(Serialize, Debug, Clone)]
#[serde(rename_all = "camelCase")]
pub struct Details {
    pub name: String,
    pub path: String,
    pub parent: Option<String>,
    /// "file", "folder" or "symlink"
    pub kind: String,
    pub size: u64,
    /// Space actually allocated on disk, where the OS reports it.
    pub size_on_disk: Option<u64>,
    pub created: Option<i64>,
    pub modified: Option<i64>,
    pub accessed: Option<i64>,
    pub readonly: bool,
    pub hidden: bool,
    pub extension: Option<String>,
    pub mime: Option<String>,
    pub symlink_target: Option<String>,
    pub unix: Option<UnixInfo>,
    /// Windows attribute names (Archive, System, Compressed, ...).
    pub attributes: Vec<String>,
    /// Pixel dimensions for images.
    pub image: Option<(usize, usize)>,
    /// Direct children, for folders.
    pub item_count: Option<u64>,
    pub volume: Option<Drive>,
    /// What a photo, song or video says about itself (camera, tags, length…).
    pub media: Vec<crate::media::Fact>,
}

pub fn details(path: &Path, drives: &[Drive]) -> Result<Details> {
    let lmeta = fs::symlink_metadata(path).map_err(|e| CoreError::io(path, e))?;
    let is_symlink = lmeta.file_type().is_symlink();
    // Describe the target for symlinks when it resolves, else the link itself.
    let meta = if is_symlink { fs::metadata(path).unwrap_or_else(|_| lmeta.clone()) } else { lmeta };
    let name = path
        .file_name()
        .map(|n| n.to_string_lossy().into_owned())
        .unwrap_or_else(|| path.to_string_lossy().into_owned());
    let is_dir = meta.is_dir();
    let extension = if is_dir { None } else { path.extension().map(|e| e.to_string_lossy().to_lowercase()) };
    let mime = if is_dir { None } else { mime_guess::from_path(path).first().map(|m| m.to_string()) };
    let image = match &mime {
        Some(m) if m.starts_with("image/") => imagesize::size(path).ok().map(|s| (s.width, s.height)),
        _ => None,
    };
    let item_count = if is_dir { crate::entry::count_dir(path).ok() } else { None };

    Ok(Details {
        hidden: crate::entry::is_hidden(&name, Some(&meta)),
        name,
        path: path.to_string_lossy().into_owned(),
        parent: path.parent().map(|p| p.to_string_lossy().into_owned()),
        kind: if is_symlink { "symlink" } else if is_dir { "folder" } else { "file" }.into(),
        size: if is_dir { 0 } else { meta.len() },
        size_on_disk: size_on_disk(&meta),
        created: to_millis(meta.created()),
        modified: to_millis(meta.modified()),
        accessed: to_millis(meta.accessed()),
        readonly: meta.permissions().readonly(),
        extension,
        mime,
        symlink_target: if is_symlink {
            fs::read_link(path).ok().map(|t| t.to_string_lossy().into_owned())
        } else {
            None
        },
        unix: unix_info(&meta),
        attributes: attributes(&meta),
        image,
        item_count,
        media: if is_dir { Vec::new() } else { crate::media::read(path) },
        volume: drives::volume_for(path, drives).cloned(),
    })
}

#[cfg(unix)]
fn size_on_disk(meta: &fs::Metadata) -> Option<u64> {
    use std::os::unix::fs::MetadataExt;
    Some(meta.blocks() * 512)
}
#[cfg(not(unix))]
fn size_on_disk(_meta: &fs::Metadata) -> Option<u64> {
    None
}

#[cfg(unix)]
fn unix_info(meta: &fs::Metadata) -> Option<UnixInfo> {
    use std::os::unix::fs::MetadataExt;
    let bits = meta.mode() & 0o777;
    let mut mode = String::with_capacity(9);
    for (i, c) in "rwxrwxrwx".chars().enumerate() {
        mode.push(if bits & (0o400 >> i) != 0 { c } else { '-' });
    }
    Some(UnixInfo {
        mode,
        octal: format!("{bits:o}"),
        uid: meta.uid(),
        gid: meta.gid(),
        inode: meta.ino(),
        hard_links: meta.nlink(),
    })
}
#[cfg(not(unix))]
fn unix_info(_meta: &fs::Metadata) -> Option<UnixInfo> {
    None
}

#[cfg(windows)]
fn attributes(meta: &fs::Metadata) -> Vec<String> {
    use std::os::windows::fs::MetadataExt;
    const NAMES: &[(u32, &str)] = &[
        (0x1, "Read-only"), (0x2, "Hidden"), (0x4, "System"), (0x20, "Archive"),
        (0x100, "Temporary"), (0x200, "Sparse"), (0x400, "Reparse point"),
        (0x800, "Compressed"), (0x1000, "Offline"), (0x2000, "Not indexed"),
        (0x4000, "Encrypted"),
    ];
    let a = meta.file_attributes();
    NAMES.iter().filter(|(bit, _)| a & bit != 0).map(|(_, n)| n.to_string()).collect()
}
#[cfg(not(windows))]
fn attributes(_meta: &fs::Metadata) -> Vec<String> {
    Vec::new()
}

#[derive(Serialize, Debug, Clone)]
#[serde(rename_all = "camelCase")]
pub struct TypeUsage {
    pub extension: String,
    pub count: u64,
    pub bytes: u64,
}

#[derive(Serialize, Debug, Clone)]
#[serde(rename_all = "camelCase")]
pub struct PathStat {
    pub path: String,
    pub value: i64,
}

#[derive(Serialize, Debug, Clone)]
#[serde(rename_all = "camelCase")]
pub struct CategoryUsage {
    pub category: String,
    pub count: u64,
    pub bytes: u64,
}

#[derive(Serialize, Debug, Clone)]
#[serde(rename_all = "camelCase")]
pub struct AttrCount {
    pub name: String,
    pub count: u64,
}

/// Rich collective metrics for a multi-item selection, populated automatically from
/// the index and folder-size cache where available, and computed in parallel.
#[derive(Serialize, Debug, Clone)]
#[serde(rename_all = "camelCase")]
pub struct MultiStats {
    pub total_items: usize,
    pub file_count: usize,
    pub folder_count: usize,
    pub symlink_count: usize,
    pub hidden_count: usize,
    pub readonly_count: usize,
    pub zero_byte_count: usize,
    pub nested_files: u64,
    pub nested_folders: u64,
    pub empty_folders: u64,
    pub max_depth: u32,
    pub folders_measured: usize,
    pub folders_from_cache: usize,
    pub total_bytes: u64,
    pub direct_file_bytes: u64,
    pub folder_bytes: u64,
    pub total_size_on_disk: u64,
    pub min_size: Option<u64>,
    pub max_size: Option<u64>,
    pub average_size: Option<u64>,
    pub median_size: Option<u64>,
    pub newest_modified: Option<PathStat>,
    pub oldest_modified: Option<PathStat>,
    pub newest_created: Option<PathStat>,
    pub oldest_created: Option<PathStat>,
    pub common_parent: Option<String>,
    pub unique_parents: usize,
    pub unique_extensions: usize,
    pub categories: Vec<CategoryUsage>,
    pub by_type: Vec<TypeUsage>,
    pub largest: Vec<PathStat>,
    pub attributes: Vec<AttrCount>,
    pub complete: bool,
}

fn category_for_ext(ext: &str) -> &'static str {
    match ext {
        "jpg" | "jpeg" | "png" | "gif" | "webp" | "bmp" | "svg" | "avif" | "heic" | "heif" | "tif" | "tiff" | "ico" | "raw" | "dng" | "cr2" | "nef" | "arw" => "Images",
        "mp4" | "mkv" | "mov" | "avi" | "webm" | "wmv" | "flv" | "m4v" | "mts" | "m2ts" | "mpg" | "mpeg" | "3gp" => "Video",
        "mp3" | "flac" | "wav" | "aac" | "ogg" | "m4a" | "opus" | "wma" | "aiff" | "alac" => "Audio",
        "pdf" | "doc" | "docx" | "xls" | "xlsx" | "ppt" | "pptx" | "txt" | "md" | "rtf" | "odt" | "ods" | "odp" | "csv" | "epub" => "Documents",
        "rs" | "ts" | "tsx" | "js" | "jsx" | "py" | "go" | "java" | "c" | "cpp" | "h" | "hpp" | "cs" | "rb" | "php" | "swift" | "kt" | "html" | "css" | "scss" | "json" | "yaml" | "yml" | "toml" | "xml" | "sql" | "sh" | "ps1" | "bat" => "Code",
        "zip" | "7z" | "rar" | "tar" | "gz" | "bz2" | "xz" | "zst" | "iso" | "cab" => "Archives",
        "exe" | "msi" | "dll" | "so" | "dylib" | "app" | "deb" | "rpm" | "apk" => "Programs",
        _ => "Other",
    }
}

fn update_max(slot: &mut Option<PathStat>, path: &str, ts: i64) {
    if slot.as_ref().is_none_or(|cur| ts > cur.value) {
        *slot = Some(PathStat { path: path.to_string(), value: ts });
    }
}

fn update_min(slot: &mut Option<PathStat>, path: &str, ts: i64) {
    if slot.as_ref().is_none_or(|cur| ts < cur.value) {
        *slot = Some(PathStat { path: path.to_string(), value: ts });
    }
}

/// Compute collective multi-selection metrics using cached index/size data first and
/// parallel filesystem stats on `pool`.
pub fn multi_selection_stats(
    paths: &[std::path::PathBuf],
    index: &crate::indexset::IndexSet,
    size_hints: &HashMap<std::path::PathBuf, crate::sizecache::SizeEntry>,
    measure_uncached: bool,
    force_live: bool,
    pool: &rayon::ThreadPool,
) -> MultiStats {
    use rayon::prelude::*;

    enum Item {
        File {
            path: String,
            parent: Option<String>,
            ext: String,
            size: u64,
            on_disk: u64,
            modified: Option<i64>,
            created: Option<i64>,
            hidden: bool,
            readonly: bool,
            symlink: bool,
            attrs: Vec<String>,
        },
        Dir {
            path: String,
            parent: Option<String>,
            modified: Option<i64>,
            created: Option<i64>,
            hidden: bool,
            readonly: bool,
            symlink: bool,
            attrs: Vec<String>,
            stats: Option<FolderStats>,
            from_cache: bool,
        },
    }

    let items: Vec<Item> = pool.install(|| {
        paths
            .par_iter()
            .filter_map(|p| {
                let lmeta = fs::symlink_metadata(p).ok()?;
                let symlink = lmeta.file_type().is_symlink();
                // Do not chase remote symlink targets during collective stat bursts.
                let is_dir = lmeta.is_dir();
                let p_str = p.to_string_lossy().into_owned();
                let name = p.file_name().map(|n| n.to_string_lossy().into_owned()).unwrap_or_else(|| p_str.clone());
                let parent = p.parent().map(|pp| pp.to_string_lossy().into_owned());
                let modified = to_millis(lmeta.modified());
                let created = to_millis(lmeta.created());
                let hidden = crate::entry::is_hidden(&name, Some(&lmeta));
                let readonly = lmeta.permissions().readonly();
                let attrs = attributes(&lmeta);

                if is_dir {
                    let (stats, from_cache) = if !force_live {
                        if let Some(indexed) = index.folder_stats(p) {
                            (Some(indexed), true)
                        } else if measure_uncached {
                            (Some(folder_stats(p, 2, None)), false)
                        } else if let Some(hint) = size_hints.get(p) {
                            (
                                Some(FolderStats {
                                    files: hint.files,
                                    folders: 0,
                                    total_bytes: hint.bytes,
                                    max_depth: 0,
                                    largest: Vec::new(),
                                    by_type: Vec::new(),
                                    newest: None,
                                    oldest: None,
                                    empty_folders: 0,
                                    complete: true,
                                }),
                                true,
                            )
                        } else {
                            (None, false)
                        }
                    } else {
                        (Some(folder_stats(p, 2, None)), false)
                    };
                    Some(Item::Dir {
                        path: p_str,
                        parent,
                        modified,
                        created,
                        hidden,
                        readonly,
                        symlink,
                        attrs,
                        stats,
                        from_cache,
                    })
                } else {
                    let size = lmeta.len();
                    let on_disk = size_on_disk(&lmeta).unwrap_or(size);
                    let ext = match name.rfind('.') {
                        Some(i) if i > 0 && i + 1 < name.len() => name[i + 1..].to_ascii_lowercase(),
                        _ => "(none)".to_string(),
                    };
                    Some(Item::File {
                        path: p_str,
                        parent,
                        ext,
                        size,
                        on_disk,
                        modified,
                        created,
                        hidden,
                        readonly,
                        symlink,
                        attrs,
                    })
                }
            })
            .collect()
    });

    let mut file_count = 0usize;
    let mut folder_count = 0usize;
    let mut symlink_count = 0usize;
    let mut hidden_count = 0usize;
    let mut readonly_count = 0usize;
    let mut zero_byte_count = 0usize;
    let mut nested_files = 0u64;
    let mut nested_folders = 0u64;
    let mut empty_folders = 0u64;
    let mut max_depth = 0u32;
    let mut folders_measured = 0usize;
    let mut folders_from_cache = 0usize;
    let mut direct_file_bytes = 0u64;
    let mut folder_bytes = 0u64;
    let mut total_size_on_disk = 0u64;
    let mut file_sizes: Vec<u64> = Vec::new();
    let mut parents: std::collections::HashSet<String> = std::collections::HashSet::new();
    let mut by_ext: HashMap<String, (u64, u64)> = HashMap::new();
    let mut by_cat: HashMap<&'static str, (u64, u64)> = HashMap::new();
    let mut attr_map: HashMap<String, u64> = HashMap::new();
    let mut largest: Vec<PathStat> = Vec::new();
    let mut newest_modified: Option<PathStat> = None;
    let mut oldest_modified: Option<PathStat> = None;
    let mut newest_created: Option<PathStat> = None;
    let mut oldest_created: Option<PathStat> = None;
    let mut complete = true;

    for item in items {
        match item {
            Item::File { path, parent, ext, size, on_disk, modified, created, hidden, readonly, symlink, attrs } => {
                file_count += 1;
                if symlink { symlink_count += 1; }
                if hidden { hidden_count += 1; }
                if readonly { readonly_count += 1; }
                if size == 0 { zero_byte_count += 1; }
                direct_file_bytes += size;
                total_size_on_disk += on_disk;
                file_sizes.push(size);
                if let Some(par) = parent { parents.insert(par); }
                let ee = by_ext.entry(ext.clone()).or_default();
                ee.0 += 1;
                ee.1 += size;
                let cat = by_cat.entry(category_for_ext(&ext)).or_default();
                cat.0 += 1;
                cat.1 += size;
                for a in attrs {
                    *attr_map.entry(a).or_default() += 1;
                }
                largest.push(PathStat { path: path.clone(), value: size as i64 });
                if let Some(m) = modified {
                    update_max(&mut newest_modified, &path, m);
                    update_min(&mut oldest_modified, &path, m);
                }
                if let Some(c) = created {
                    update_max(&mut newest_created, &path, c);
                    update_min(&mut oldest_created, &path, c);
                }
            }
            Item::Dir { path, parent, modified, created, hidden, readonly, symlink, attrs, stats, from_cache } => {
                folder_count += 1;
                if symlink { symlink_count += 1; }
                if hidden { hidden_count += 1; }
                if readonly { readonly_count += 1; }
                if let Some(par) = parent { parents.insert(par); }
                for a in attrs {
                    *attr_map.entry(a).or_default() += 1;
                }
                if let Some(m) = modified {
                    update_max(&mut newest_modified, &path, m);
                    update_min(&mut oldest_modified, &path, m);
                }
                if let Some(c) = created {
                    update_max(&mut newest_created, &path, c);
                    update_min(&mut oldest_created, &path, c);
                }
                if let Some(st) = stats {
                    folders_measured += 1;
                    if from_cache { folders_from_cache += 1; }
                    if !st.complete { complete = false; }
                    folder_bytes += st.total_bytes;
                    total_size_on_disk += st.total_bytes;
                    nested_files += st.files;
                    nested_folders += st.folders;
                    empty_folders += st.empty_folders;
                    max_depth = max_depth.max(st.max_depth);
                    for t in st.by_type {
                        let ee = by_ext.entry(t.extension.clone()).or_default();
                        ee.0 += t.count;
                        ee.1 += t.bytes;
                        let cat = by_cat.entry(category_for_ext(&t.extension)).or_default();
                        cat.0 += t.count;
                        cat.1 += t.bytes;
                    }
                    for lf in st.largest {
                        largest.push(lf);
                    }
                    if let Some(n) = st.newest {
                        update_max(&mut newest_modified, &n.path, n.value);
                    }
                    if let Some(o) = st.oldest {
                        update_min(&mut oldest_modified, &o.path, o.value);
                    }
                } else {
                    complete = false;
                }
            }
        }
    }

    file_sizes.sort_unstable();
    let min_size = file_sizes.first().copied();
    let max_size = file_sizes.last().copied();
    let average_size = if file_sizes.is_empty() {
        None
    } else {
        Some(direct_file_bytes / file_sizes.len() as u64)
    };
    let median_size = if file_sizes.is_empty() {
        None
    } else {
        let mid = file_sizes.len() / 2;
        if file_sizes.len() % 2 == 1 {
            Some(file_sizes[mid])
        } else {
            Some((file_sizes[mid - 1] + file_sizes[mid]) / 2)
        }
    };

    let unique_extensions = by_ext.len();
    let mut by_type: Vec<TypeUsage> = by_ext
        .into_iter()
        .map(|(extension, (count, bytes))| TypeUsage { extension, count, bytes })
        .collect();
    by_type.sort_by(|a, b| b.bytes.cmp(&a.bytes).then(b.count.cmp(&a.count)));
    by_type.truncate(12);

    let mut categories: Vec<CategoryUsage> = by_cat
        .into_iter()
        .map(|(category, (count, bytes))| CategoryUsage { category: category.to_string(), count, bytes })
        .collect();
    categories.sort_by(|a, b| b.bytes.cmp(&a.bytes).then(b.count.cmp(&a.count)));

    largest.sort_by(|a, b| b.value.cmp(&a.value).then(a.path.cmp(&b.path)));
    largest.dedup_by(|a, b| a.path == b.path);
    largest.truncate(8);

    let mut attributes: Vec<AttrCount> = attr_map
        .into_iter()
        .map(|(name, count)| AttrCount { name, count })
        .collect();
    attributes.sort_by(|a, b| b.count.cmp(&a.count).then(a.name.cmp(&b.name)));

    let unique_parents = parents.len();
    let common_parent = if unique_parents == 1 { parents.into_iter().next() } else { None };

    MultiStats {
        total_items: file_count + folder_count,
        file_count,
        folder_count,
        symlink_count,
        hidden_count,
        readonly_count,
        zero_byte_count,
        nested_files,
        nested_folders,
        empty_folders,
        max_depth,
        folders_measured,
        folders_from_cache,
        total_bytes: direct_file_bytes + folder_bytes,
        direct_file_bytes,
        folder_bytes,
        total_size_on_disk,
        min_size,
        max_size,
        average_size,
        median_size,
        newest_modified,
        oldest_modified,
        newest_created,
        oldest_created,
        common_parent,
        unique_parents,
        unique_extensions,
        categories,
        by_type,
        largest,
        attributes,
        complete,
    }
}

/// Deep statistics for a folder: what Explorer's Properties dialog shows,
/// plus the breakdown people usually open another tool to get.
#[derive(Serialize, Debug, Clone)]
#[serde(rename_all = "camelCase")]
pub struct FolderStats {
    pub files: u64,
    pub folders: u64,
    pub total_bytes: u64,
    pub max_depth: u32,
    pub largest: Vec<PathStat>,
    pub by_type: Vec<TypeUsage>,
    pub newest: Option<PathStat>,
    pub oldest: Option<PathStat>,
    pub empty_folders: u64,
    /// False when the scan was cancelled or hit the entry cap.
    pub complete: bool,
}

const MAX_LARGEST: usize = 10;

#[derive(Default)]
struct StatsAccum {
    files: u64,
    folders: u64,
    total_bytes: u64,
    max_depth: u32,
    empty_folders: u64,
    by_ext: HashMap<String, (u64, u64)>,
    newest: Option<PathStat>,
    oldest: Option<PathStat>,
    largest: Vec<(u64, String)>,
    min_largest: u64,
    cancelled: bool,
}

impl StatsAccum {
    fn push_largest(&mut self, size: u64, build_path: &mut dyn FnMut() -> String) {
        if self.largest.len() < MAX_LARGEST || size > self.min_largest {
            self.largest.push((size, build_path()));
            if self.largest.len() > MAX_LARGEST {
                self.largest.sort_unstable_by(|a, b| b.0.cmp(&a.0).then_with(|| a.1.cmp(&b.1)));
                self.largest.truncate(MAX_LARGEST);
                self.min_largest = self.largest.last().map(|x| x.0).unwrap_or(0);
            } else if self.largest.len() == MAX_LARGEST {
                self.min_largest = self.largest.iter().map(|x| x.0).min().unwrap_or(0);
            }
        }
    }

    fn merge(&mut self, other: StatsAccum) {
        self.files += other.files;
        self.folders += other.folders;
        self.total_bytes += other.total_bytes;
        self.empty_folders += other.empty_folders;
        self.max_depth = self.max_depth.max(other.max_depth);
        self.cancelled |= other.cancelled;
        for (ext, (cnt, bytes)) in other.by_ext {
            let e = self.by_ext.entry(ext).or_default();
            e.0 += cnt;
            e.1 += bytes;
        }
        if let Some(n) = other.newest {
            update_max(&mut self.newest, &n.path, n.value);
        }
        if let Some(o) = other.oldest {
            update_min(&mut self.oldest, &o.path, o.value);
        }
        for (sz, p) in other.largest {
            self.push_largest(sz, &mut || p.clone());
        }
    }
}

fn walk_folder_stats(
    dir: &Path,
    depth: u32,
    threads: usize,
    skip: &[std::path::PathBuf],
    cancel: Option<&AtomicBool>,
) -> (StatsAccum, bool) {
    use rayon::prelude::*;
    use std::sync::atomic::Ordering;

    let mut acc = StatsAccum::default();
    if cancel.is_some_and(|c| c.load(Ordering::Relaxed)) {
        acc.cancelled = true;
        return (acc, false);
    }

    let mut subdirs: Vec<std::path::PathBuf> = Vec::new();
    let mut folders_here = 0u64;
    let child_depth = depth + 1;
    let Ok(any) = crate::entry::scan_dir_stats(
        dir,
        &mut |name, is_symlink| {
            folders_here += 1;
            if !is_symlink {
                let child = dir.join(&name);
                if !skip.iter().any(|s| s == &child) {
                    subdirs.push(child);
                }
            }
        },
        &mut |ext, size, mtime, build_name| {
            acc.files += 1;
            acc.total_bytes += size;
            acc.max_depth = acc.max_depth.max(child_depth);
            if let Some(slot) = acc.by_ext.get_mut(ext) {
                slot.0 += 1;
                slot.1 += size;
            } else {
                acc.by_ext.insert(ext.to_string(), (1, size));
            }
            let mut full_cached: Option<String> = None;
            let mut full_path = || -> String {
                if let Some(s) = &full_cached {
                    return s.clone();
                }
                let s = dir.join(build_name()).to_string_lossy().into_owned();
                full_cached = Some(s.clone());
                s
            };
            if let Some(ms) = mtime.filter(|&v| v > 0) {
                if acc.newest.as_ref().is_none_or(|cur| ms > cur.value) {
                    acc.newest = Some(PathStat { path: full_path(), value: ms });
                }
                if acc.oldest.as_ref().is_none_or(|cur| ms < cur.value) {
                    acc.oldest = Some(PathStat { path: full_path(), value: ms });
                }
            }
            acc.push_largest(size, &mut full_path);
        },
    ) else {
        return (acc, false);
    };
    if folders_here > 0 {
        acc.folders += folders_here;
        acc.max_depth = acc.max_depth.max(child_depth);
    }

    if subdirs.is_empty() {
        return (acc, !any);
    }

    let children: Vec<(StatsAccum, bool)> = if threads > 1 && subdirs.len() > 1 && depth < 4 {
        subdirs
            .par_iter()
            .map(|sub| walk_folder_stats(sub, child_depth, threads, skip, cancel))
            .collect()
    } else {
        subdirs
            .iter()
            .map(|sub| walk_folder_stats(sub, child_depth, threads, skip, cancel))
            .collect()
    };

    for (child_acc, child_empty) in children {
        if child_empty {
            acc.empty_folders += 1;
        }
        acc.merge(child_acc);
    }
    (acc, false)
}

/// Fast single-pass parallel folder statistics without constructing a search `Index` or spawning per-call thread pools.
pub fn folder_stats(path: &Path, threads: usize, cancel: Option<&AtomicBool>) -> FolderStats {
    let skip = crate::index::default_skip_list();
    let (mut acc, _) = walk_folder_stats(path, 0, threads.max(1), &skip, cancel);
    acc.largest.sort_unstable_by(|a, b| b.0.cmp(&a.0).then_with(|| a.1.cmp(&b.1)));
    acc.largest.truncate(MAX_LARGEST);

    let mut by_type: Vec<TypeUsage> = acc
        .by_ext
        .into_iter()
        .map(|(extension, (count, bytes))| TypeUsage { extension, count, bytes })
        .collect();
    by_type.sort_by(|a, b| b.bytes.cmp(&a.bytes).then(b.count.cmp(&a.count)));
    by_type.truncate(12);

    FolderStats {
        files: acc.files,
        folders: acc.folders,
        total_bytes: acc.total_bytes,
        max_depth: acc.max_depth,
        largest: acc
            .largest
            .into_iter()
            .map(|(size, p)| PathStat { path: p, value: size as i64 })
            .collect(),
        by_type,
        newest: acc.newest,
        oldest: acc.oldest,
        empty_folders: acc.empty_folders,
        complete: !acc.cancelled,
    }
}

fn stats_cache_key(path: &Path) -> String {
    crate::foldercache::norm_key(&path.to_string_lossy())
}

fn key_is_under(path_key: &str, rule_key: &str) -> bool {
    if rule_key.is_empty() {
        return false;
    }
    if path_key == rule_key {
        return true;
    }
    let sep_ok = rule_key.ends_with('/');
    path_key.starts_with(rule_key) && (sep_ok || path_key[rule_key.len()..].starts_with('/'))
}

/// Bounded in-memory cache of recently computed [`FolderStats`] so reopening or re-selecting a folder
/// renders instantly without re-walking the filesystem.
pub struct FolderStatsCache {
    map: HashMap<String, (FolderStats, u64)>,
    order: std::collections::VecDeque<String>,
    max_entries: usize,
}

impl Default for FolderStatsCache {
    fn default() -> Self {
        Self::with_capacity(96)
    }
}

impl FolderStatsCache {
    pub fn with_capacity(max_entries: usize) -> Self {
        Self {
            map: HashMap::new(),
            order: std::collections::VecDeque::new(),
            max_entries: max_entries.max(1),
        }
    }

    pub fn get(&self, path: &Path, now_secs: u64, ttl_secs: u64) -> Option<FolderStats> {
        let key = stats_cache_key(path);
        let (stats, saved_at) = self.map.get(&key)?;
        if now_secs.saturating_sub(*saved_at) > ttl_secs {
            return None;
        }
        Some(stats.clone())
    }

    pub fn put(&mut self, path: &Path, stats: FolderStats, now_secs: u64) {
        if !stats.complete {
            return;
        }
        let key = stats_cache_key(path);
        if self.map.contains_key(&key) {
            self.order.retain(|k| k != &key);
        }
        self.map.insert(key.clone(), (stats, now_secs));
        self.order.push_back(key);
        while self.map.len() > self.max_entries {
            if let Some(evicted) = self.order.pop_front() {
                self.map.remove(&evicted);
            } else {
                break;
            }
        }
    }

    /// Invalidate any cached entry that either contains `dir` (ancestors) or lies inside `dir`.
    pub fn invalidate_affecting(&mut self, dir: &Path) {
        let key = stats_cache_key(dir);
        let keys_to_drop: Vec<String> = self
            .map
            .keys()
            .filter(|k| key_is_under(k.as_str(), &key) || key_is_under(&key, k.as_str()))
            .cloned()
            .collect();
        if !keys_to_drop.is_empty() {
            for k in &keys_to_drop {
                self.map.remove(k);
            }
            self.order.retain(|k| !keys_to_drop.iter().any(|d| d == k));
        }
    }

    pub fn remove_under(&mut self, prefix: &Path) {
        let rule = stats_cache_key(prefix);
        let keys_to_drop: Vec<String> = self
            .map
            .keys()
            .filter(|k| key_is_under(k.as_str(), &rule))
            .cloned()
            .collect();
        if !keys_to_drop.is_empty() {
            for k in &keys_to_drop {
                self.map.remove(k);
            }
            self.order.retain(|k| !keys_to_drop.iter().any(|d| d == k));
        }
    }

    pub fn trim(&mut self, keep: usize) {
        while self.map.len() > keep {
            if let Some(evicted) = self.order.pop_front() {
                self.map.remove(&evicted);
            } else {
                break;
            }
        }
    }

    pub fn clear(&mut self) {
        self.map.clear();
        self.order.clear();
    }
}

/// Compute stats for the subtree rooted at `root` in an existing index.
pub fn stats_from_index(idx: &Index, root: u32) -> FolderStats {
    let end = idx.subtree_end(root);
    let (mut files, mut folders, mut total) = (0u64, 0u64, 0u64);
    let mut by_ext: HashMap<String, (u64, u64)> = HashMap::new();
    let mut newest: Option<(u32, i64)> = None;
    let mut oldest: Option<(u32, i64)> = None;
    let mut largest: Vec<(u64, u32)> = Vec::new();
    // Depth per node relative to root; parents precede children.
    let mut depth = vec![0u32; (end - root) as usize];
    let mut child_count = vec![0u32; (end - root) as usize];
    let mut max_depth = 0;

    for id in root + 1..end {
        let n = idx.node(id);
        let rel = (id - root) as usize;
        if n.parent != NO_PARENT && n.parent >= root {
            let p = (n.parent - root) as usize;
            depth[rel] = depth[p] + 1;
            child_count[p] += 1;
        }
        max_depth = max_depth.max(depth[rel]);
        if n.is_dir() {
            folders += 1;
            continue;
        }
        files += 1;
        total += n.size;
        let name = idx.name(id);
        let ext = match name.rfind('.') {
            Some(i) if i > 0 && i + 1 < name.len() => name[i + 1..].to_lowercase(),
            _ => "(none)".to_string(),
        };
        let e = by_ext.entry(ext).or_default();
        e.0 += 1;
        e.1 += n.size;
        if n.mtime > 0 {
            if newest.map(|(_, t)| n.mtime > t).unwrap_or(true) {
                newest = Some((id, n.mtime));
            }
            if oldest.map(|(_, t)| n.mtime < t).unwrap_or(true) {
                oldest = Some((id, n.mtime));
            }
        }
        largest.push((n.size, id));
        if largest.len() > 4096 {
            largest.sort_unstable_by(|a, b| b.cmp(a));
            largest.truncate(10);
        }
    }
    largest.sort_unstable_by(|a, b| b.cmp(a));
    largest.truncate(10);

    let empty_folders = (root + 1..end)
        .filter(|&id| idx.node(id).is_dir() && child_count[(id - root) as usize] == 0)
        .count() as u64;

    let mut by_type: Vec<TypeUsage> = by_ext
        .into_iter()
        .map(|(extension, (count, bytes))| TypeUsage { extension, count, bytes })
        .collect();
    by_type.sort_by(|a, b| b.bytes.cmp(&a.bytes).then(b.count.cmp(&a.count)));
    by_type.truncate(12);

    let stat = |(id, t): (u32, i64)| PathStat { path: idx.path_of(id).to_string_lossy().into_owned(), value: t * 1000 };
    FolderStats {
        files,
        folders,
        total_bytes: total,
        max_depth,
        largest: largest
            .into_iter()
            .map(|(size, id)| PathStat { path: idx.path_of(id).to_string_lossy().into_owned(), value: size as i64 })
            .collect(),
        by_type,
        newest: newest.map(stat),
        oldest: oldest.map(stat),
        empty_folders,
        complete: !idx.truncated,
    }
}

/// SHA-256 of a file, streamed. Returns `None` if cancelled.
pub fn sha256(path: &Path, cancel: Option<&AtomicBool>) -> Result<Option<String>> {
    use sha2::{Digest, Sha256};
    use std::io::Read;
    let mut f = fs::File::open(path).map_err(|e| CoreError::io(path, e))?;
    let mut hasher = Sha256::new();
    let mut buf = vec![0u8; 1 << 20];
    loop {
        if cancel.map(|c| c.load(std::sync::atomic::Ordering::Relaxed)).unwrap_or(false) {
            return Ok(None);
        }
        let n = f.read(&mut buf).map_err(|e| CoreError::io(path, e))?;
        if n == 0 {
            break;
        }
        hasher.update(&buf[..n]);
    }
    Ok(Some(hasher.finalize().iter().map(|b| format!("{b:02x}")).collect()))
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::index::tests::sample_tree;
    use crate::index::ScanOptions;

    #[test]
    fn file_and_folder_details() {
        let d = sample_tree();
        let f = details(&d.path().join("docs/reports/q2-report.pdf"), &[]).unwrap();
        assert_eq!(f.kind, "file");
        assert_eq!(f.size, 5000);
        assert_eq!(f.extension.as_deref(), Some("pdf"));
        assert_eq!(f.mime.as_deref(), Some("application/pdf"));
        assert!(f.modified.is_some());
        #[cfg(unix)]
        assert_eq!(f.unix.as_ref().unwrap().mode.len(), 9);

        let dir = details(&d.path().join("docs"), &[]).unwrap();
        assert_eq!(dir.kind, "folder");
        assert_eq!(dir.item_count, Some(2));
        assert!(details(&d.path().join("nope"), &[]).is_err());
    }

    #[test]
    fn folder_statistics() {
        let d = sample_tree();
        fs::create_dir(d.path().join("hollow")).unwrap();
        let s = folder_stats(d.path(), 2, None);
        assert_eq!((s.files, s.folders, s.total_bytes), (5, 4, 28110));
        assert_eq!(s.max_depth, 3);
        assert_eq!(s.empty_folders, 1);
        assert!(s.largest[0].path.ends_with("Beach.JPG"));
        assert_eq!(s.largest[0].value, 20000);
        assert_eq!(s.by_type[0].extension, "jpg");
        let pdf = s.by_type.iter().find(|t| t.extension == "pdf").unwrap();
        assert_eq!((pdf.count, pdf.bytes), (2, 8000));
        assert!(s.complete);
    }

    #[test]
    fn hashes_files() {
        let d = tempfile::tempdir().unwrap();
        let f = d.path().join("x");
        fs::write(&f, b"abc").unwrap();
        assert_eq!(
            sha256(&f, None).unwrap().unwrap(),
            "ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad"
        );
    }

    #[test]
    fn multi_selection_aggregates_files_and_indexed_folders() {
        let d = sample_tree();
        fs::write(d.path().join("empty.txt"), b"").unwrap();
        let idx = std::sync::Arc::new(Index::scan(&[d.path().to_path_buf()], &ScanOptions { threads: 1, ..Default::default() }));
        let set = crate::indexset::IndexSet::default().with_part(idx);
        let pool = rayon::ThreadPoolBuilder::new().num_threads(2).build().unwrap();
        let paths = vec![
            d.path().join("notes.txt"),
            d.path().join("empty.txt"),
            d.path().join("docs"),
            d.path().join("photos"),
        ];
        let stats = multi_selection_stats(&paths, &set, &HashMap::new(), false, false, &pool);
        assert_eq!(stats.total_items, 4);
        assert_eq!(stats.file_count, 2);
        assert_eq!(stats.folder_count, 2);
        assert_eq!(stats.zero_byte_count, 1);
        assert_eq!(stats.folders_measured, 2);
        assert_eq!(stats.folders_from_cache, 2);
        assert_eq!(stats.direct_file_bytes, 10);
        assert_eq!(stats.folder_bytes, 28100);
        assert_eq!(stats.total_bytes, 28110);
        assert_eq!(stats.min_size, Some(0));
        assert_eq!(stats.max_size, Some(10));
        assert_eq!(stats.median_size, Some(5));
        assert!(!stats.categories.is_empty());
        assert!(!stats.by_type.is_empty());
        assert!(stats.largest[0].path.ends_with("Beach.JPG"));
        assert_eq!(stats.common_parent.as_deref(), Some(d.path().to_string_lossy().as_ref()));
    }

    #[test]
    fn folder_stats_cache_bounds_and_invalidates_ancestors() {
        let d = sample_tree();
        let sub = d.path().join("docs");
        let stats_root = folder_stats(d.path(), 1, None);
        let stats_sub = folder_stats(&sub, 1, None);
        let mut cache = FolderStatsCache::with_capacity(2);
        cache.put(d.path(), stats_root.clone(), 100);
        cache.put(&sub, stats_sub.clone(), 100);
        assert!(cache.get(d.path(), 110, 60).is_some());
        assert!(cache.get(&sub, 110, 60).is_some());
        // Adding a 3rd evicts oldest (root).
        cache.put(&d.path().join("photos"), stats_sub.clone(), 100);
        assert!(cache.get(d.path(), 110, 60).is_none());
        // Re-insert root and invalidate a child dir: root (ancestor) and child must both drop.
        cache.put(d.path(), stats_root, 100);
        cache.invalidate_affecting(&d.path().join("photos/sub"));
        assert!(cache.get(d.path(), 110, 60).is_none());
        assert!(cache.get(&d.path().join("photos"), 110, 60).is_none());
    }
}
