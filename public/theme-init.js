(function () {
  var THEME_STORAGE_KEY = 'estimamus.theme'
  var LIGHT_THEME_COLOR = '#f3e4c4'
  var DARK_THEME_COLOR = '#0c141d'
  var preference = 'light'

  try {
    var stored = window.localStorage.getItem(THEME_STORAGE_KEY)
    if (stored === 'light' || stored === 'dark' || stored === 'system') {
      preference = stored
    }
  } catch {
    // Sin acceso a localStorage se usa el tema claro por defecto.
  }

  var prefersDark =
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-color-scheme: dark)').matches
  var isDark = preference === 'dark' || (preference === 'system' && prefersDark)

  document.documentElement.classList.toggle('dark', isDark)
  document.documentElement.style.colorScheme = isDark ? 'dark' : 'light'

  var meta = document.querySelector('meta[name="theme-color"]')
  if (meta) {
    meta.setAttribute('content', isDark ? DARK_THEME_COLOR : LIGHT_THEME_COLOR)
  }
})()
