//! System tray icon & menu when opt-in background running is enabled.

use crate::state::Shared;
use std::sync::atomic::Ordering;
use tauri::menu::{Menu, MenuItem};
use tauri::tray::{MouseButton, MouseButtonState, TrayIconBuilder, TrayIconEvent};
use tauri::{AppHandle, Manager};

pub const TRAY_ID: &str = "fast-tray";
const MENU_OPEN: &str = "tray-open";
const MENU_QUIT: &str = "tray-quit";

pub fn restore_main_window(app: &AppHandle) {
    crate::webview_perf::set_window_suspended(app, "main", false);
    if let Some(w) = app.get_webview_window("main") {
        let _ = w.unminimize();
        let _ = w.show();
        let _ = w.set_focus();
        crate::commands::attention_changed_debounced(app);
    }
}

pub fn quit_app(app: &AppHandle) {
    if let Some(st) = app.try_state::<Shared>() {
        st.explicit_quit.store(true, Ordering::SeqCst);
        st.shutdown.store(true, Ordering::SeqCst);
        st.index_wake.notify_all();
    }
    app.exit(0);
}

/// Ensure the tray icon exists iff `enabled` is true.
pub fn sync_tray(app: &AppHandle, enabled: bool) {
    if !enabled {
        if let Some(icon) = app.tray_by_id(TRAY_ID) {
            let _ = icon.set_visible(false);
        }
        let _ = app.remove_tray_by_id(TRAY_ID);
        return;
    }
    if app.tray_by_id(TRAY_ID).is_some() {
        return;
    }
    let Ok(open_item) = MenuItem::with_id(app, MENU_OPEN, "Open FAST File Explorer", true, None::<&str>) else {
        return;
    };
    let Ok(quit_item) = MenuItem::with_id(app, MENU_QUIT, "Quit FAST File Explorer", true, None::<&str>) else {
        return;
    };
    let Ok(menu) = Menu::with_items(app, &[&open_item, &quit_item]) else {
        return;
    };

    let mut builder = TrayIconBuilder::with_id(TRAY_ID)
        .tooltip("FAST File Explorer (running in background)")
        .menu(&menu)
        .show_menu_on_left_click(false)
        .on_menu_event(|app, ev| match ev.id().as_ref() {
            MENU_OPEN => restore_main_window(app),
            MENU_QUIT => quit_app(app),
            _ => {}
        })
        .on_tray_icon_event(|tray, event| {
            if let TrayIconEvent::Click {
                button: MouseButton::Left,
                button_state: MouseButtonState::Up,
                ..
            } = event
            {
                restore_main_window(tray.app_handle());
            }
        });
    if let Some(icon) = app.default_window_icon().cloned() {
        builder = builder.icon(icon);
    }
    let _ = builder.build(app);
}
