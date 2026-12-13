/* Lightweight GA4 instrumentation for TinyRests. All events no-op if analytics has not loaded yet. */
(function () {
  'use strict';

  function track(name, params) {
    try {
      if (typeof window.tinyTrack === 'function') window.tinyTrack(name, params || {});
    } catch (e) {}
  }

  var fired = {};
  var body = document.body;
  var slug = body.dataset.postSlug || '';

  document.addEventListener('click', function (event) {
    var el = event.target.closest && event.target.closest('[data-ga-event]');
    if (!el) return;
    var params = {};
    try { params = JSON.parse(el.dataset.gaParams || '{}'); } catch (err) {}
    track(el.dataset.gaEvent, params);
  });

  document.addEventListener('click', function (event) {
    var link = event.target.closest && event.target.closest('a[href]');
    if (!link || link.hasAttribute('data-ga-event')) return;

    try {
      var url = new URL(link.href, window.location.href);
      if (url.hostname !== window.location.hostname && /^https?:$/.test(url.protocol)) {
        var editorialLink = link.closest('.blog-content, .age-guide-content, .evidence-note, .source-list');
        track(editorialLink ? 'citation_click' : 'external_link_click', { domain: url.hostname, page_path: window.location.pathname });
      }
    } catch (e) {}
  });

  var ticking = false;
  function documentHeight() {
    return Math.max(body.scrollHeight, document.documentElement.scrollHeight, 1);
  }

  function onScroll() {
    var pct = Math.round((window.scrollY + window.innerHeight) / documentHeight() * 100);
    [25, 50, 75, 100].forEach(function (threshold) {
      if (pct >= threshold && !fired['scroll' + threshold]) {
        fired['scroll' + threshold] = true;
        track('scroll_depth', { percent: threshold, page_path: window.location.pathname });
      }
    });
    ticking = false;
  }

  window.addEventListener('scroll', function () {
    if (!ticking) {
      ticking = true;
      requestAnimationFrame(onScroll);
    }
  }, { passive: true });

  if (slug) {
    var visibleMs = 0;
    var shownAt = document.hidden ? 0 : Date.now();
    var readTimer;

    function checkReadComplete() {
      if (fired.readComplete || document.hidden) return;
      var elapsed = visibleMs + (shownAt ? Date.now() - shownAt : 0);
      var remaining = 45000 - elapsed;
      clearTimeout(readTimer);
      if (remaining > 0) {
        readTimer = setTimeout(checkReadComplete, remaining);
      } else if (fired.scroll75) {
        fired.readComplete = true;
        track('read_complete', { post_slug: slug });
      }
    }

    document.addEventListener('visibilitychange', function () {
      if (document.hidden) {
        if (shownAt) visibleMs += Date.now() - shownAt;
        shownAt = 0;
      } else {
        shownAt = Date.now();
        if (fired.scroll75) checkReadComplete();
      }
    });

    var readCheck = setInterval(function () {
      if (fired.scroll75) {
        clearInterval(readCheck);
        checkReadComplete();
      }
    }, 1000);
  }
})();
