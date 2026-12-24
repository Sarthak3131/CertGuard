export function refreshWorkspace() {
  window.dispatchEvent(new Event('certguard:refresh'));
}
