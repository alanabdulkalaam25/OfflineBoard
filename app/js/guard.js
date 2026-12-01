export function guardEnvironment(){
  const errors=[];
  if(!window.isSecureContext)errors.push("OfflineBoard requires localhost or HTTPS.");
  if(!("serviceWorker" in navigator))errors.push("Service Worker is unavailable. Serve this app from localhost or HTTPS.");
  if(!window.crypto?.subtle)errors.push("WebCrypto is unavailable. Use localhost or HTTPS.");
  return errors;
}
