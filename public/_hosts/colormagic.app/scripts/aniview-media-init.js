;(window.__runAfterBannerContext || function (callback) {
  callback()
})(function () {
  var PUBLISHER_ID = '6790d84deebcdb6d320f0455'
  var CHANNEL_ID = '67abba0f15ee30037c0a5b5e'
  var container = document.getElementById('av-container')

  if (!container) return

  var partnerId = window.__aniviewPartnerId || ''
  var attributionRef = window.__aniviewAttribution || {}
  var script = document.createElement('script')
  script.async = true
  script.id = 'AV' + CHANNEL_ID

  var scriptUrl = new URL('/_hosts/tg1.colormagic.app/api/adserver/spt')
  scriptUrl.searchParams.set('AV_TAGID', CHANNEL_ID)
  scriptUrl.searchParams.set('AV_PUBLISHERID', PUBLISHER_ID)

  if (partnerId) {
    scriptUrl.searchParams.set('cd1', partnerId)
    scriptUrl.searchParams.set('AV_CD1', partnerId)
  }

  script.src = scriptUrl.toString()
  script.onload = function () {
    if (window.__mediaRuntimeStart) window.__mediaRuntimeStart()
  }

  container.appendChild(script)
})
