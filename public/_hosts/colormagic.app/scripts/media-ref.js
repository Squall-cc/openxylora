;(function () {
  var url

  try {
    url = new URL(window.location.href)
  } catch (_) {
    return
  }

  var ref = url.searchParams.get('ref')
  if (ref === null) return

  // Preserve the old Nginx allow-list: the partner identifier is an opaque
  // tracking value, never HTML or executable input.
  var partnerId = /^[A-Za-z0-9_-]{1,200}$/.test(ref) ? ref : ''

  if (partnerId) {
    window.__aniviewPartnerId = partnerId
    window.__aniviewAttribution = {
      partner_id: partnerId,
      partner: partnerId,
      source: partnerId,
      ref: partnerId,
    }
  }

  // Do not leave the attribution token in the visible URL or browser history.
  url.searchParams.delete('ref')
  var cleanUrl = url.pathname + url.search + url.hash
  window.history.replaceState(window.history.state, document.title, cleanUrl)
})()
