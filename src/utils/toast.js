
export function showToast(message, type = 'info') {
  if (typeof window === 'undefined') return

  window.dispatchEvent(
    new CustomEvent('flowforge:toast', {
      detail: { message, type },
    }),
  )
}

export const toast = {
  success: (message) => showToast(message, 'success'),
  error: (message) => showToast(message, 'error'),
  info: (message) => showToast(message, 'info'),
  action: (message, actionLabel, onAction) => {
    if (typeof window === 'undefined') return
    window.dispatchEvent(new CustomEvent('flowforge:toast', { detail: { message, type: 'success', actionLabel, onAction } }))
  },
}
