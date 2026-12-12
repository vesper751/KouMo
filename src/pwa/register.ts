const desktop = '__TAURI_INTERNALS__' in window || '__TAURI__' in window
if (import.meta.env.PROD && !desktop && window.isSecureContext && 'serviceWorker' in navigator) {
  const base = new URL(import.meta.env.BASE_URL, document.baseURI)
  void navigator.serviceWorker.register(new URL('sw.js', base), {
    scope: base.href,
    updateViaCache: 'none',
  }).catch((error: unknown) => console.warn('叩墨离线缓存暂不可用。', error))
}
