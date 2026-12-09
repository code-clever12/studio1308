// ---------------------------------------------------------------------------
// Traffic source: where did this visitor come from?
// Works it out on every landing page and keeps it in localStorage, so the
// thank-you page can pass it to the booking-value API (shown as the "Source"
// column in the admin's Value Logs). The names must match BookingValueLog::SOURCES
// in the Laravel app: Google Ads, Facebook Ads, Organic, Referral, Direct.
// ---------------------------------------------------------------------------
(function () {
  var KEY = 'studio1308_traffic_source';
  var MAX_AGE_MS = 30 * 24 * 60 * 60 * 1000; // a paid click is remembered for 30 days
  var SEARCH_ENGINES = /(^|\.)(google|bing|yahoo|duckduckgo|ecosia|baidu|yandex|ask|aol|brave|startpage|qwant)\./i;

  function classify() {
    var q = new URLSearchParams(window.location.search);
    var utmSource = (q.get('utm_source') || '').toLowerCase();
    var utmMedium = (q.get('utm_medium') || '').toLowerCase();

    // Paid: ad-click IDs / UTM tags always win over the referrer.
    if (q.get('gclid') || q.get('gad_campaignid') || q.get('gbraid') || q.get('wbraid') ||
        (utmSource === 'google' && /^(cpc|ppc|paid)/.test(utmMedium))) return 'Google Ads';
    if (q.get('fbclid') || ['facebook', 'fb', 'ig', 'instagram'].indexOf(utmSource) !== -1) return 'Facebook Ads';

    var host = '';
    try { host = document.referrer ? new URL(document.referrer).hostname.replace(/^www\./, '') : ''; } catch (e) {}
    if (!host) return 'Direct';
    if (host === window.location.hostname.replace(/^www\./, '')) return null; // moving around our own site: no new information
    return SEARCH_ENGINES.test(host) ? 'Organic' : 'Referral';
  }

  try {
    var current = classify();
    if (!current) return;

    var stored = null;
    try { stored = JSON.parse(localStorage.getItem(KEY)); } catch (e) {}
    var fresh = !!stored && (Date.now() - stored.t) < MAX_AGE_MS;
    var storedPaid = fresh && (stored.s === 'Google Ads' || stored.s === 'Facebook Ads');
    var currentPaid = current === 'Google Ads' || current === 'Facebook Ads';

    // A new paid click always replaces what was saved. Otherwise a remembered paid
    // click is kept for 30 days, and a plain "Direct" visit never replaces another source.
    if (currentPaid || (!storedPaid && (!fresh || current !== 'Direct'))) {
      localStorage.setItem(KEY, JSON.stringify({ s: current, t: Date.now() }));
    }
  } catch (e) { /* storage blocked: the booking just gets no source */ }
})();

window.dataLayer = window.dataLayer || [];

document.addEventListener('click', function (e) {
  const link = e.target.closest('a[href^="tel:"]');
  if (!link) return;

  window.dataLayer.push({
    event: 'phone_call_click',
    cta_section: (link.closest('section') || {}).id || 'unknown'
  });
});

(function() {
  const sections = document.querySelectorAll('section[data-section-name]');
  const seen = new Set();
  const observer = new IntersectionObserver(function(entries) {
    entries.forEach(function(entry) {
      if (!entry.isIntersecting || seen.has(entry.target.id)) return;
      seen.add(entry.target.id);
      window.dataLayer.push({
        event: 'section_view',
        section_name: entry.target.dataset.sectionName,
        section_id: entry.target.id || 'unknown'
      });
    });
  }, { threshold: 0, rootMargin: '-15% 0px -15% 0px' });
  sections.forEach(function(s) { 
    observer.observe(s); 
  });
})();

(function() {
  const thresholds = [10, 30, 60, 120, 180, 300]; // seconds
  let activeSeconds = 0;
  let nextIndex = 0;

  setInterval(function() {
    if (document.visibilityState !== 'visible') return;

    activeSeconds += 1;

    if (nextIndex < thresholds.length && activeSeconds >= thresholds[nextIndex]) {
      window.dataLayer.push({
        event: 'time_on_page',
        seconds_on_page: thresholds[nextIndex]
      });

      console.log('Time on Page Milestone:', thresholds[nextIndex] + 's');
      nextIndex += 1;
    }
  }, 1000);
})();