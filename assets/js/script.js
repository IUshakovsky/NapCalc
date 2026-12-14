function parseTime(timeStr) {
  const [h, m] = timeStr.split(':').map(Number);
  return h * 60 + m;
}

function formatTime(totalMinutes) {
  totalMinutes = (totalMinutes + 1440) % 1440;
  const h = Math.floor(totalMinutes / 60);
  const m = totalMinutes % 60;
  return `${h.toString().padStart(2, '0')}:${m.toString().padStart(2, '0')}`;
}

function trackEvent(name, params) {
  if (typeof window.tinyTrack === 'function') {
    window.tinyTrack(name, params || {});
  }
}

function getSiteBaseUrl() {
  const pathArray = window.location.pathname.split('/');
  if (pathArray[1] === 'TinyRests') {
    return '/TinyRests';
  }
  return '';
}

function generateShareableUrl(params) {
  const hostname = window.location.protocol + '//' + window.location.host;
  const ageGuidePaths = {
    4: '/nap-schedule/4-month-old/',
    5: '/nap-schedule/5-month-old/',
    6: '/nap-schedule/6-month-old/',
    7: '/nap-schedule/7-month-old/',
    8: '/nap-schedule/8-month-old/',
    9: '/nap-schedule/9-month-old/',
    12: '/nap-schedule/12-month-old/',
    15: '/nap-schedule/15-month-old/',
    18: '/nap-schedule/18-month-old/',
    24: '/nap-schedule/2-year-old/'
  };
  const path = ageGuidePaths[parseInt(params.age, 10)] || '/';
  const baseUrl = hostname + getSiteBaseUrl() + path;
  const queryString = Object.keys(params)
    .filter(key => params[key] !== null && params[key] !== undefined && params[key] !== '')
    .map(key => `${encodeURIComponent(key)}=${encodeURIComponent(params[key])}`)
    .join('&');

  return `${baseUrl}?${queryString}`;
}

function isValidTimeFormat(timeStr) {
  if (!timeStr) return false;
  return /^([01]?[0-9]|2[0-3]):[0-5][0-9]$/.test(timeStr);
}

function parseUrlParams() {
  const params = {};
  const queryString = window.location.search.substring(1);

  if (queryString) {
    queryString.split('&').forEach(pair => {
      if (!pair) return;
      const [key, value] = pair.split('=');
      if (key && value) {
        params[decodeURIComponent(key)] = decodeURIComponent(value);
      }
    });
  }

  return params;
}

function getAgeRangeText(age) {
  if (age <= 3) return '0–3-month-old baby';
  if (age === 24) return '2-year-old';
  if (age === 36) return '3-year-old';
  return `${age}-month-old child`;
}

function getAgeDefaults(age) {
  if (age <= 3) return { naps: 4, wakeWindow: 90, napLength: 60 };
  if (age === 4) return { naps: 4, wakeWindow: 105, napLength: 60 };
  if (age === 5) return { naps: 3, wakeWindow: 120, napLength: 75 };
  if (age === 6) return { naps: 3, wakeWindow: 135, napLength: 75 };
  if (age === 7) return { naps: 3, wakeWindow: 150, napLength: 75 };
  if (age === 8) return { naps: 3, wakeWindow: 165, napLength: 75 };
  if (age === 9) return { naps: 2, wakeWindow: 180, napLength: 85 };
  if (age <= 11) return { naps: 2, wakeWindow: 190, napLength: 90 };
  if (age === 12) return { naps: 2, wakeWindow: 200, napLength: 90 };
  if (age <= 14) return { naps: 2, wakeWindow: 210, napLength: 90 };
  if (age <= 16) return { naps: 2, wakeWindow: 225, napLength: 90 };
  if (age === 17) return { naps: 1, wakeWindow: 255, napLength: 105 };
  if (age <= 20) return { naps: 1, wakeWindow: 270, napLength: 120 };
  if (age <= 24) return { naps: 1, wakeWindow: 300, napLength: 120 };
  if (age <= 30) return { naps: 1, wakeWindow: 330, napLength: 105 };
  return { naps: 1, wakeWindow: 360, napLength: 90 };
}

function handleFaqLinkClick(targetId) {
  const targetElement = document.getElementById(targetId);
  if (!targetElement) return;

  const details = targetElement.closest('details');
  if (details) details.open = true;
  requestAnimationFrame(() => {
    targetElement.scrollIntoView({ behavior: 'smooth', block: 'start' });
  });
}

function distributeWakeTime(totalWakeTime, slots) {
  const weights = Array.from({ length: slots }, () => 1);
  if (slots > 1) {
    weights[0] = 0.92;
    weights[slots - 1] = 1.08;
  }
  const weightTotal = weights.reduce((sum, weight) => sum + weight, 0);
  const windows = weights.map(weight => Math.max(30, Math.round((totalWakeTime * weight / weightTotal) / 5) * 5));
  let difference = totalWakeTime - windows.reduce((sum, value) => sum + value, 0);
  windows[slots - 1] = Math.max(30, windows[slots - 1] + difference);
  return windows;
}


function getTargetWakeWindow(age, naps) {
  if (naps >= 4) return age <= 3 ? 90 : 110;
  if (naps === 3) {
    if (age <= 5) return 125;
    if (age <= 7) return 150;
    return 170;
  }
  if (naps === 2) {
    if (age <= 8) return 195;
    if (age <= 16) return 210;
    return 225;
  }
  if (age <= 16) return 300;
  if (age <= 24) return 315;
  if (age <= 30) return 330;
  return 345;
}

function getTargetNapLength(age, naps) {
  if (naps >= 4) return age <= 4 ? 60 : 45;
  if (naps === 3) return age <= 7 ? 75 : 60;
  if (naps === 2) return 90;
  if (age <= 24) return 120;
  if (age <= 30) return 105;
  return 90;
}

function chooseAutoNapCount(age, defaults, totalAvailable, customNapLength) {
  const candidates = [];
  for (let count = Math.max(1, defaults.naps - 1); count <= defaults.naps; count++) {
    const napLength = customNapLength || getTargetNapLength(age, count);
    const totalWakeTime = totalAvailable - count * napLength;
    const minimumWakeTime = (count + 1) * 30;
    if (totalWakeTime < minimumWakeTime) continue;

    const averageWindow = totalWakeTime / (count + 1);
    const timingScore = Math.abs(averageWindow - getTargetWakeWindow(age, count));
    const transitionPenalty = Math.abs(count - defaults.naps) * 20;
    candidates.push({ count, napLength, score: timingScore + transitionPenalty });
  }

  if (!candidates.length) return { count: defaults.naps, napLength: customNapLength || defaults.napLength };
  candidates.sort((a, b) => {
    if (a.score !== b.score) return a.score - b.score;
    const aDistance = Math.abs(a.count - defaults.naps);
    const bDistance = Math.abs(b.count - defaults.naps);
    return aDistance - bDistance || a.count - b.count;
  });
  return candidates[0];
}

function eventDate(baseDate, minutesFromWake) {
  const date = new Date(baseDate.getTime());
  date.setMinutes(date.getMinutes() + minutesFromWake);
  return date;
}

function nextWakeDate(wakeMinutes) {
  const now = new Date();
  const base = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0, 0);
  const nowMinutes = now.getHours() * 60 + now.getMinutes();
  if (wakeMinutes <= nowMinutes) {
    base.setDate(base.getDate() + 1);
  }
  return base;
}

function icsDate(date) {
  return date.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
}

function googleCalendarDate(date) {
  return icsDate(date);
}

function escapeIcsText(text) {
  return String(text).replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\n/g, '\\n');
}

function createIcs(events, age, wakeMinutes, bedMinutes) {
  const baseDate = nextWakeDate(wakeMinutes);
  const stamp = icsDate(new Date());
  const icsEvents = events.filter(event => event.type === 'nap').map((event, index) => {
    const start = eventDate(baseDate, event.start);
    const end = eventDate(baseDate, event.end);
    return [
      'BEGIN:VEVENT',
      `UID:tinyrests-${Date.now()}-${index}@tinyrests.com`,
      `DTSTAMP:${stamp}`,
      `DTSTART:${icsDate(start)}`,
      `DTEND:${icsDate(end)}`,
      `SUMMARY:${escapeIcsText(event.label + ' — TinyRests')}`,
      `DESCRIPTION:${escapeIcsText('Suggested nap for a ' + getAgeRangeText(age) + '. Adjust to your child\'s cues.')}`,
      'END:VEVENT'
    ].join('\r\n');
  });

  return [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//TinyRests//Nap Schedule//EN',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    ...icsEvents,
    'END:VCALENDAR'
  ].join('\r\n');
}

function googleCalendarUrl(event, age, wakeMinutes) {
  const baseDate = nextWakeDate(wakeMinutes);
  const start = eventDate(baseDate, event.start);
  const end = eventDate(baseDate, event.end);
  const params = new URLSearchParams({
    action: 'TEMPLATE',
    text: `${event.label} — TinyRests`,
    dates: `${googleCalendarDate(start)}/${googleCalendarDate(end)}`,
    details: `Suggested nap for a ${getAgeRangeText(age)}. Adjust to your child's cues.`
  });
  return `https://calendar.google.com/calendar/render?${params.toString()}`;
}

function iconSvg(name) {
  const icons = {
    print: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="6 9 6 2 18 2 18 9"/><path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><rect x="6" y="14" width="12" height="8"/></svg>',
    copy: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>',
    share: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><line x1="8.59" x2="15.42" y1="13.51" y2="17.49"/><line x1="15.41" x2="8.59" y1="6.51" y2="10.49"/></svg>',
    calendar: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" x2="16" y1="2" y2="6"/><line x1="8" x2="8" y1="2" y2="6"/><line x1="3" x2="21" y1="10" y2="10"/><path d="M12 14v4"/><path d="M10 16h4"/></svg>',
    download: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" x2="12" y1="15" y2="3"/></svg>'
  };
  return icons[name] || '';
}

function renderSchedule(events) {
  return events.map(event => {
    if (event.type === 'nap') {
      return `<li class="event nap"><strong>${event.label}:</strong> ${formatTime(event.start)} – ${formatTime(event.end)} <span>(${event.length} min)</span></li>`;
    }
    const className = event.type === 'wake-up' ? 'wake-up' : 'bedtime';
    return `<li class="event ${className}"><strong>${event.label}:</strong> ${formatTime(event.start)}</li>`;
  }).join('');
}

function schedulePlainText(events, age, wakeMinutes, bedMinutes) {
  const lines = [
    `Nap schedule for a ${getAgeRangeText(age)}`,
    `Wake-up: ${formatTime(wakeMinutes)} | Bedtime: ${formatTime(bedMinutes)}`,
    ''
  ];
  events.filter(event => event.type === 'nap').forEach(event => {
    lines.push(`${event.label}: ${formatTime(event.start)} – ${formatTime(event.end)}`);
  });
  return lines.join('\n');
}

function createPrintTemplate(events, age, wakeMinutes, bedMinutes, warning) {
  const printableItems = renderSchedule(events);
  return `
    <!DOCTYPE html>
    <html>
    <head>
      <title>Nap Schedule — TinyRests</title>
      <style>
        body { font-family: Arial, sans-serif; padding: 20px; max-width: 800px; margin: 0 auto; color: #1e293b; }
        .print-header { text-align: center; margin-bottom: 30px; }
        .print-header h1 { font-size: 24px; margin-bottom: 8px; }
        .timeline-list { list-style: none; padding-left: 30px; border-left: 3px solid #e2e8f0; margin: 20px 0; }
        .timeline-list li { position: relative; padding: 10px 10px 10px 20px; margin-bottom: 12px; }
        .timeline-list li::before { content: ''; position: absolute; left: -16px; top: 12px; width: 14px; height: 14px; border-radius: 50%; background-color: #6366f1; }
        .timeline-list li.event.wake-up::before { background-color: #22c55e; }
        .timeline-list li.event.nap::before { background-color: #6366f1; }
        .timeline-list li.event.bedtime::before { background-color: #334155; }
        .fine-print { margin-top: 30px; font-size: 12px; color: #64748b; }
        @media print { body { padding: 0; } @page { margin: 2cm; } }
      </style>
    </head>
    <body>
      <div class="print-header">
        <h1>Nap schedule for a ${getAgeRangeText(age)}</h1>
        <p>Wake-up time: ${formatTime(wakeMinutes)} | Bedtime: ${formatTime(bedMinutes)}</p>
      </div>
      <ul class="timeline-list">${printableItems}</ul>
      ${warning ? `<div style="margin-top: 20px; padding: 10px; border-left: 4px solid #f59e0b; background-color: #fffbeb;">${warning}</div>` : ''}
      <p class="fine-print">Generated with TinyRests.com. This is a planning aid, not medical advice.</p>
    </body>
    </html>
  `;
}

function initInternalLinks() {
  document.querySelectorAll('a[href^="#"]').forEach(link => {
    link.addEventListener('click', event => {
      const targetId = link.getAttribute('href').substring(1);
      if (!targetId) return;
      const target = document.getElementById(targetId);
      if (!target) return;
      event.preventDefault();
      handleFaqLinkClick(targetId);
    });
  });
}

function initEmailCapture() {
  document.addEventListener('submit', async function(event) {
    const form = event.target.closest('[data-email-capture]');
    if (!form) return;
    event.preventDefault();

    const status = form.querySelector('.form-status');
    const submitButton = form.querySelector('button[type="submit"]');
    const honey = form.querySelector('input[name="_honey"]');
    if (honey && honey.value) return;

    if (submitButton) submitButton.disabled = true;
    if (status) status.textContent = 'Saving your email…';

    const data = Object.fromEntries(new FormData(form).entries());
    const formType = form.dataset.formType || 'signup';
    data._subject = data._subject || (formType === 'contact' ? 'TinyRests contact form' : 'TinyRests email signup');
    data._captcha = 'false';

    try {
      const response = await fetch(form.dataset.endpoint || 'https://formsubmit.co/ajax/salmorejo2024@outlook.com', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json'
        },
        body: JSON.stringify(data)
      });

      if (!response.ok) throw new Error('Email service returned ' + response.status);
      if (formType === 'contact') {
        trackEvent('contact_form_submitted', { source: data.source || 'unknown' });
      } else {
        trackEvent('email_signup', {
          method: 'email',
          source: data.source || 'unknown',
          age_months: data.age_months || ''
        });
      }
      form.reset();
      if (status) status.textContent = formType === 'contact' ? 'Message sent. I will reply by email when possible.' : 'You are on the list. Thank you.';
    } catch (error) {
      console.error('Email signup failed:', error);
      if (status) {
        const isContact = formType === 'contact';
        const subject = encodeURIComponent(isContact ? 'TinyRests contact' : 'TinyRests email signup');
        const body = encodeURIComponent(isContact ? 'I tried to contact you through the TinyRests form.' : 'Please add me to the TinyRests email list.');
        status.innerHTML = `The form service did not respond. You can <a href="mailto:salmorejo2024@outlook.com?subject=${subject}&body=${body}">${isContact ? 'email us instead' : 'join by email instead'}</a>.`;
      }
      trackEvent(formType === 'contact' ? 'contact_form_error' : 'email_signup_error', { source: data.source || 'unknown' });
    } finally {
      if (submitButton) submitButton.disabled = false;
    }
  });
}

document.addEventListener('DOMContentLoaded', function() {
  initInternalLinks();
  initEmailCapture();

  const form = document.getElementById('napForm');
  if (!form) return;

  const output = document.getElementById('output');
  let calculatorStarted = false;
  ['input', 'change', 'click'].forEach(type => {
    form.addEventListener(type, function() {
      if (calculatorStarted) return;
      calculatorStarted = true;
      trackEvent('calculator_start', { page_path: window.location.pathname });
    }, { capture: true, passive: true });
  });

  const urlParams = parseUrlParams();
  const calculatorParamKeys = ['age', 'wakeTime', 'bedTime', 'napCount', 'napLength'];
  const hasCalculatorParams = calculatorParamKeys.some(key => Boolean(urlParams[key]));
  if (hasCalculatorParams) {
    const ageValue = parseInt(urlParams.age, 10);
    if (ageValue >= 1 && ageValue <= 36) document.getElementById('age').value = String(ageValue);
    if (isValidTimeFormat(urlParams.wakeTime)) document.getElementById('wakeTime').value = urlParams.wakeTime;
    if (isValidTimeFormat(urlParams.bedTime)) document.getElementById('bedTime').value = urlParams.bedTime;
    if (urlParams.napCount) document.getElementById('napCount').value = urlParams.napCount;
    if (urlParams.napLength) document.getElementById('napLength').value = urlParams.napLength;

    if (urlParams.age && urlParams.wakeTime && urlParams.bedTime) {
      requestAnimationFrame(() => form.dispatchEvent(new Event('submit', { cancelable: true })));
      trackEvent('shared_schedule_loaded', { age_months: ageValue });
    }
  } else if (form.dataset.autoCalculate === 'true') {
    requestAnimationFrame(() => form.dispatchEvent(new Event('submit', { cancelable: true })));
  }

  form.addEventListener('submit', function(e) {
    e.preventDefault();

    const age = parseInt(document.getElementById('age').value, 10);
    const wakeTime = document.getElementById('wakeTime').value;
    const bedTime = document.getElementById('bedTime').value;
    const customNaps = parseInt(document.getElementById('napCount').value, 10);
    const customNapLength = parseInt(document.getElementById('napLength').value, 10);

    if (!age || !isValidTimeFormat(wakeTime) || !isValidTimeFormat(bedTime)) {
      output.innerHTML = '<strong>Please fill out age, wake-up time, and bedtime.</strong>';
      output.classList.remove('d-none');
      trackEvent('calculator_error', { error_type: 'missing_required_fields' });
      return;
    }

    trackEvent('calculator_submitted', {
      age_months: age,
      custom_naps: !isNaN(customNaps) ? 'yes' : 'no',
      custom_nap_length: !isNaN(customNapLength) ? 'yes' : 'no',
      trigger: e.isTrusted ? 'manual' : 'auto'
    });

    const defaults = getAgeDefaults(age);
    const hasCustomNapLength = !isNaN(customNapLength) && customNapLength >= 20 && customNapLength <= 180;
    const requestedNapLength = hasCustomNapLength ? customNapLength : null;
    let naps = defaults.naps;
    let napLength = defaults.napLength;

    const wakeMinutes = parseTime(wakeTime);
    const bedMinutes = parseTime(bedTime);
    const totalAvailable = (bedMinutes + 1440 - wakeMinutes) % 1440;

    const hasCustomNaps = !isNaN(customNaps) && customNaps > 0 && customNaps <= 4;
    if (hasCustomNaps) {
      naps = customNaps;
      napLength = requestedNapLength || getTargetNapLength(age, naps);
    } else {
      const automaticPlan = chooseAutoNapCount(age, defaults, totalAvailable, requestedNapLength);
      naps = automaticPlan.count;
      napLength = automaticPlan.napLength;
    }

    if (totalAvailable < 360) {
      output.innerHTML = '<div class="text-danger"><strong>Not enough daytime.</strong> Leave at least six hours between wake-up and bedtime.</div>';
      output.classList.remove('d-none');
      trackEvent('calculator_error', { error_type: 'insufficient_daytime', age_months: age });
      return;
    }

    const totalNapTime = naps * napLength;
    const minimumWakeTime = (naps + 1) * 30;
    if (totalAvailable - totalNapTime < minimumWakeTime) {
      output.innerHTML = '<div class="text-danger"><strong>The naps do not fit in this day.</strong> Reduce nap count or nap length, or move bedtime later.</div>';
      output.classList.remove('d-none');
      trackEvent('calculator_error', { error_type: 'naps_do_not_fit', age_months: age, naps: naps });
      return;
    }

    const totalWakeTime = totalAvailable - totalNapTime;
    const wakeWindows = distributeWakeTime(totalWakeTime, naps + 1);
    const events = [{ type: 'wake-up', label: 'Wake-up', start: wakeMinutes }];
    let current = wakeMinutes;

    for (let i = 0; i < naps; i++) {
      current += wakeWindows[i];
      const napStart = current;
      const napEnd = napStart + napLength;
      events.push({ type: 'nap', label: `Nap ${i + 1}`, start: napStart, end: napEnd, length: napLength });
      current = napEnd;
    }
    events.push({ type: 'bedtime', label: 'Bedtime', start: bedMinutes });

    const finalWakeWindow = (bedMinutes - current + 1440) % 1440;
    const averageWakeWindow = Math.round(totalWakeTime / (naps + 1));
    const targetWakeWindow = getTargetWakeWindow(age, naps);
    let warning = '';
    if (Math.abs(averageWakeWindow - targetWakeWindow) >= 30) {
      const direction = averageWakeWindow > targetWakeWindow ? 'longer' : 'shorter';
      warning += `<div class="warning-box"><strong>Wake windows look ${direction} than usual.</strong> This day averages about ${averageWakeWindow} minutes awake per period; the age-based starting point is about ${targetWakeWindow} minutes. If sleep becomes difficult, adjust bedtime, nap count, or nap length rather than treating the output as fixed.</div>`;
    }
    if (finalWakeWindow < 90) {
      warning += `<div class="warning-box"><strong>Watch the last wake window.</strong> Only ${finalWakeWindow} minutes remain before bedtime. If bedtime becomes difficult, move the last nap earlier or shorten it.</div>`;
    }

    const scheduleParams = {
      age: age,
      wakeTime: wakeTime,
      bedTime: bedTime,
      napCount: naps,
      napLength: napLength
    };
    const shareableUrl = generateShareableUrl(scheduleParams);
    output.dataset.shareableUrl = shareableUrl;

    const scheduleMarkup = renderSchedule(events);
    const plainText = schedulePlainText(events, age, wakeMinutes, bedMinutes);
    const totalNapHours = Math.round((totalNapTime / 60) * 10) / 10;
    const googleLinks = events.filter(event => event.type === 'nap').map(event => {
      const url = googleCalendarUrl(event, age, wakeMinutes);
      return `<a href="${url}" target="_blank" rel="noopener" data-calendar-event="${event.label}">${event.label}</a>`;
    }).join('');

    output.innerHTML = `
      <h2 class="output-heading">Your suggested schedule</h2>
      <ul class="timeline-list">${scheduleMarkup}</ul>
      <div class="schedule-stats">
        <span>${naps} nap${naps === 1 ? '' : 's'}</span>
        <span>${totalNapHours}h daytime sleep</span>
        <span>${finalWakeWindow} min before bed</span>
      </div>
      ${warning}
      <div class="schedule-actions-block">
        <h3>Save or share it</h3>
        <div class="action-buttons">
          <button id="printBtn" class="action-btn print-btn ripple" type="button">${iconSvg('print')}<span>Print</span></button>
          <button id="copyBtn" class="action-btn copy-btn ripple" type="button">${iconSvg('copy')}<span>Copy link</span></button>
          <button id="shareBtn" class="action-btn ripple" type="button">${iconSvg('share')}<span>Share</span></button>
          <button id="icsBtn" class="action-btn calendar-btn ripple" type="button">${iconSvg('download')}<span>Download ICS</span></button>
        </div>
        <details class="calendar-details">
          <summary>${iconSvg('calendar')} Add individual naps to Google Calendar</summary>
          <div class="google-calendar-links">${googleLinks}</div>
        </details>
        <div id="copyFeedback" class="copy-feedback" role="status">Link copied to clipboard</div>
      </div>
      <div class="email-capture-inline">
        <h3>Get age-based schedule updates</h3>
        <p>Join the TinyRests email list for occasional age-based schedule updates. Your calculated link is included so the relevant version is clear.</p>
        <form data-email-capture data-endpoint="https://formsubmit.co/ajax/salmorejo2024@outlook.com" action="https://formsubmit.co/salmorejo2024@outlook.com" method="POST">
          <input type="hidden" name="_subject" value="TinyRests schedule signup">
          <input type="hidden" name="_honey" value="">
          <input type="hidden" name="source" value="calculator_result">
          <input type="hidden" name="age_months" value="${age}">
          <input type="hidden" name="schedule_link" value="${shareableUrl}">
          <div class="email-form-row">
            <label class="visually-hidden" for="scheduleEmail">Email address</label>
            <input id="scheduleEmail" type="email" name="email" autocomplete="email" placeholder="you@example.com" required>
            <button type="submit" class="btn btn-primary">Get updates</button>
          </div>
          <p class="form-status" role="status"></p>
        </form>
      </div>
    `;

    document.getElementById('printBtn').addEventListener('click', function() {
      this.classList.add('active');
      const printWindow = window.open('', '_blank');
      const printDoc = createPrintTemplate(events, age, wakeMinutes, bedMinutes, warning);
      if (printWindow) {
        trackEvent('schedule_printed', { age_months: age, naps: naps });
        printWindow.document.open();
        printWindow.document.write(printDoc);
        printWindow.document.close();
        setTimeout(() => {
          printWindow.print();
          printWindow.onafterprint = function() { printWindow.close(); };
          this.classList.remove('active');
        }, 200);
      } else {
        alert('Your browser blocked the print window. Please allow popups for TinyRests and try again.');
        this.classList.remove('active');
      }
    });

    const copyFeedback = document.getElementById('copyFeedback');
    const showCopyFeedback = () => {
      copyFeedback.classList.add('show');
      setTimeout(() => copyFeedback.classList.remove('show'), 2000);
    };

    document.getElementById('copyBtn').addEventListener('click', function() {
      this.classList.add('active');
      const done = () => {
        showCopyFeedback();
        trackEvent('schedule_link_copied', { age_months: age, naps: naps });
        setTimeout(() => this.classList.remove('active'), 200);
      };
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(shareableUrl).then(done).catch(() => {
          window.prompt('Copy this link:', shareableUrl);
          done();
        });
      } else {
        window.prompt('Copy this link:', shareableUrl);
        done();
      }
    });

    document.getElementById('shareBtn').addEventListener('click', async () => {
      trackEvent('schedule_share_clicked', { age_months: age, naps: naps });
      if (navigator.share) {
        try {
          await navigator.share({
            title: `Nap schedule for a ${getAgeRangeText(age)}`,
            text: plainText,
            url: shareableUrl
          });
          trackEvent('schedule_shared', { method: 'native', age_months: age });
        } catch (err) {
          if (err && err.name !== 'AbortError') console.error('Share failed:', err);
        }
      } else if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(shareableUrl);
        showCopyFeedback();
        trackEvent('schedule_shared', { method: 'clipboard', age_months: age });
      } else {
        window.prompt('Copy this link to share:', shareableUrl);
      }
    });

    document.getElementById('icsBtn').addEventListener('click', function() {
      const ics = createIcs(events, age, wakeMinutes, bedMinutes);
      const blob = new Blob([ics], { type: 'text/calendar;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `tinyrests-nap-schedule-${age}-months.ics`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
      trackEvent('calendar_downloaded', { format: 'ics', age_months: age, naps: naps });
    });

    output.querySelectorAll('.google-calendar-links a').forEach(link => {
      link.addEventListener('click', function() {
        trackEvent('calendar_opened', {
          format: 'google_calendar',
          event_label: this.dataset.calendarEvent || '',
          age_months: age
        });
      });
    });

    output.classList.remove('d-none');
    const resultGear = document.querySelector('.result-gear');
    if (resultGear) resultGear.classList.remove('d-none');
    trackEvent('calculator_completed', {
      age_months: age,
      naps: naps,
      nap_length: napLength,
      final_wake_window: finalWakeWindow,
      trigger: e.isTrusted ? 'manual' : 'auto',
      page_path: window.location.pathname
    });
  });
});
