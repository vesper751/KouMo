// Browser confirm is synchronous. The Tauri dialog plugin supplies an asynchronous
// implementation on desktop WebViews. Both must resolve before changing user data.
export async function confirmAction(message: string): Promise<boolean> {
  try {
    return await window.confirm(message)
  } catch (error) {
    console.warn('叩墨无法打开确认对话框。', error)
    return false
  }
}
