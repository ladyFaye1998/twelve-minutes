if ('serviceWorker' in navigator && !crossOriginIsolated && !/localhost:80(97|98)/.test(location.host)) {
  navigator.serviceWorker.register('sw.js').then(() => navigator.serviceWorker.ready).then(() => { const n = +sessionStorage.getItem('again') || 0; if (n < 2) { sessionStorage.setItem('again', n + 1); location.reload() } }).catch(() => {})
} else sessionStorage.removeItem('again')
