export type Platform = "macos" | "windows" | "linux" | "unknown";

/**
 * Detect the current desktop platform.
 *
 * Tauri uses the system webview, so the user agent is a reliable way to
 * distinguish the three desktop targets without adding another plugin.
 */
function detectPlatform(): Platform {
  if (typeof navigator === "undefined") {
    return "unknown";
  }

  const userAgent = navigator.userAgent || "";
  const navigatorPlatform = navigator.platform || "";

  if (/mac/i.test(navigatorPlatform) || /Mac OS X|Macintosh/i.test(userAgent)) {
    return "macos";
  }

  if (/win/i.test(navigatorPlatform) || /Windows/i.test(userAgent)) {
    return "windows";
  }

  if (/linux/i.test(navigatorPlatform) || /Linux|X11/i.test(userAgent)) {
    return "linux";
  }

  return "unknown";
}

export const platform: Platform = detectPlatform();
export const isMacOS = platform === "macos";
export const isWindows = platform === "windows";
export const isLinux = platform === "linux";
