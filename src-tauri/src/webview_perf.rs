//! Native WebView2 memory target and lifecycle suspension helpers.

use tauri::AppHandle;
#[cfg(target_os = "windows")]
use tauri::Manager;

/// Browser flags passed to WebView2 windows on Windows to reduce background overhead.
#[cfg(target_os = "windows")]
pub const BROWSER_ARGS: &str = "--disable-background-networking --disable-component-update --disable-features=msEdgeMouseGestureDefaultEnabled,Translate,OptimizationHints";

/// Hint the embedded webview to lower or restore its working-set / GPU / V8 memory target.
pub fn set_memory_target(app: &AppHandle, low: bool) {
    #[cfg(target_os = "windows")]
    {
        use webview2_com::Microsoft::Web::WebView2::Win32::{
            ICoreWebView2_19, COREWEBVIEW2_MEMORY_USAGE_TARGET_LEVEL_LOW,
            COREWEBVIEW2_MEMORY_USAGE_TARGET_LEVEL_NORMAL,
        };
        use windows_core::Interface;

        let level = if low {
            COREWEBVIEW2_MEMORY_USAGE_TARGET_LEVEL_LOW
        } else {
            COREWEBVIEW2_MEMORY_USAGE_TARGET_LEVEL_NORMAL
        };
        for w in app.webview_windows().values() {
            let _ = w.with_webview(move |wv| unsafe {
                if let Ok(core) = wv.controller().CoreWebView2() {
                    if let Ok(wv19) = core.cast::<ICoreWebView2_19>() {
                        let _ = wv19.SetMemoryUsageTargetLevel(level);
                    }
                }
            });
        }
    }
    #[cfg(not(target_os = "windows"))]
    let _ = (app, low);
}

/// Suspend or resume a webview window cleanly. Suspension only takes effect when the
/// window is already minimized or hidden so a visible window is never frozen.
pub fn set_window_suspended(app: &AppHandle, label: &str, suspend: bool) {
    #[cfg(target_os = "windows")]
    {
        use webview2_com::Microsoft::Web::WebView2::Win32::ICoreWebView2_3;
        use webview2_com::TrySuspendCompletedHandler;
        use windows_core::Interface;

        let Some(w) = app.get_webview_window(label) else {
            return;
        };
        if suspend {
            let away = w.is_minimized().unwrap_or(false) || !w.is_visible().unwrap_or(true);
            if !away {
                return;
            }
        }
        let _ = w.with_webview(move |wv| unsafe {
            let ctrl = wv.controller();
            let Ok(core) = ctrl.CoreWebView2() else {
                return;
            };
            let Ok(wv3) = core.cast::<ICoreWebView2_3>() else {
                return;
            };
            if suspend {
                let _ = ctrl.SetIsVisible(false);
                let handler = TrySuspendCompletedHandler::create(Box::new(|_, _| Ok(())));
                let _ = wv3.TrySuspend(&handler);
            } else {
                let _ = wv3.Resume();
                let _ = ctrl.SetIsVisible(true);
            }
        });
    }
    #[cfg(not(target_os = "windows"))]
    let _ = (app, label, suspend);
}
