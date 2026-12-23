(() => {
  'use strict';

  const $ = (selector, scope = document) => scope.querySelector(selector);
  const $$ = (selector, scope = document) => Array.from(scope.querySelectorAll(selector));
  const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

  const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
  let prefersReducedMotion = motionQuery.matches;
  if (typeof motionQuery.addEventListener === 'function') {
    motionQuery.addEventListener('change', (event) => {
      prefersReducedMotion = event.matches;
    });
  }

  /* ---------- Header state ---------- */

  const header = $('#site-header');
  const updateHeader = () => {
    if (header) header.classList.toggle('is-scrolled', window.scrollY > 24);
  };
  updateHeader();
  window.addEventListener('scroll', updateHeader, { passive: true });

  /* ---------- Reveal on scroll ---------- */

  const revealEls = $$('.reveal');
  const revealAll = () => revealEls.forEach((el) => el.classList.add('is-visible'));
  if (prefersReducedMotion || !('IntersectionObserver' in window)) {
    revealAll();
  } else {
    const revealObserver = new IntersectionObserver((entries, observer) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add('is-visible');
        observer.unobserve(entry.target);
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
    revealEls.forEach((el) => revealObserver.observe(el));
  }

  /* ---------- Hero video ---------- */

  const hero = $('#top');
  const video = $('#hero-video');
  const toggleBtn = $('#video-toggle');
  const progress = $('#video-progress');
  const timeLabel = $('#player-time');
  const mediaLabel = $('#hero-media-label');

  if (hero && video && toggleBtn && progress && timeLabel) {
    let userPaused = prefersReducedMotion;
    let heroVisible = true;
    let videoReady = false;
    let videoBroken = false;

    const formatTime = (seconds) => {
      if (!Number.isFinite(seconds) || seconds < 0) return '0:00';
      const total = Math.floor(seconds);
      const minutes = Math.floor(total / 60);
      return `${minutes}:${String(total % 60).padStart(2, '0')}`;
    };

    const updatePlayerUI = () => {
      const paused = !videoReady || video.paused || userPaused;
      hero.classList.toggle('is-paused', paused);
      toggleBtn.setAttribute('aria-pressed', String(paused));
      toggleBtn.setAttribute('aria-label', paused ? '播放背景视频' : '暂停背景视频');
    };

    const updateProgress = () => {
      const duration = video.duration;
      if (!Number.isFinite(duration) || duration <= 0) return;
      const pct = clamp((video.currentTime / duration) * 100, 0, 100);
      progress.value = String(pct);
      progress.style.setProperty('--vp', `${pct}%`);
      const text = `${formatTime(video.currentTime)} / ${formatTime(duration)}`;
      timeLabel.textContent = text;
      progress.setAttribute('aria-valuetext', text);
    };

    const tryPlay = () => {
      if (videoBroken || userPaused || !heroVisible || document.hidden) {
        updatePlayerUI();
        return;
      }
      const attempt = video.play();
      if (attempt && typeof attempt.catch === 'function') {
        attempt.catch(() => updatePlayerUI());
      }
    };

    const markReady = () => {
      if (videoReady || videoBroken) return;
      videoReady = true;
      video.classList.add('is-ready');
      updateProgress();
      updatePlayerUI();
    };

    const handleVideoError = () => {
      if (videoBroken) return;
      videoBroken = true;
      videoReady = false;
      hero.classList.add('video-unavailable');
      toggleBtn.disabled = true;
      toggleBtn.setAttribute('aria-label', '背景视频不可用');
      if (mediaLabel) mediaLabel.textContent = '影像 · AI 生成概念海报';
    };

    video.addEventListener('loadedmetadata', updateProgress);
    video.addEventListener('loadeddata', markReady);
    video.addEventListener('playing', markReady);
    video.addEventListener('timeupdate', updateProgress);
    video.addEventListener('seeked', updateProgress);
    video.addEventListener('durationchange', updateProgress);
    video.addEventListener('play', updatePlayerUI);
    video.addEventListener('pause', updatePlayerUI);
    video.addEventListener('error', handleVideoError);
    const videoSource = video.querySelector('source');
    if (videoSource) videoSource.addEventListener('error', handleVideoError);

    toggleBtn.addEventListener('click', () => {
      if (videoBroken) return;
      if (video.paused || userPaused) {
        userPaused = false;
        tryPlay();
      } else {
        userPaused = true;
        video.pause();
      }
      updatePlayerUI();
    });

    progress.addEventListener('input', () => {
      const pct = Number(progress.value);
      progress.style.setProperty('--vp', `${pct}%`);
      const duration = video.duration;
      if (Number.isFinite(duration) && duration > 0) {
        video.currentTime = (pct / 100) * duration;
        const text = `${formatTime(video.currentTime)} / ${formatTime(duration)}`;
        timeLabel.textContent = text;
        progress.setAttribute('aria-valuetext', text);
      }
    });

    if ('IntersectionObserver' in window) {
      const heroObserver = new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
          heroVisible = entry.isIntersecting;
          if (heroVisible) {
            tryPlay();
          } else if (!video.paused) {
            video.pause();
          }
        });
      }, { threshold: 0.08 });
      heroObserver.observe(hero);
    }

    document.addEventListener('visibilitychange', () => {
      if (document.hidden) {
        if (!video.paused) video.pause();
      } else {
        tryPlay();
      }
    });

    if (typeof motionQuery.addEventListener === 'function') {
      motionQuery.addEventListener('change', (event) => {
        if (event.matches) {
          userPaused = true;
          video.pause();
          updatePlayerUI();
        }
      });
    }

    if (prefersReducedMotion) video.pause();
    updatePlayerUI();
    updateProgress();
    tryPlay();
  }

  /* ---------- Dive simulator ---------- */

  const slider = $('#depth-slider');

  if (slider) {
    const depthDisplay = $('#depth-display');
    const sliderOutput = $('#slider-output');
    const zoneCode = $('#zone-code');
    const zoneName = $('#zone-name');
    const zoneRange = $('#zone-range');
    const zoneDesc = $('#zone-desc');
    const legendItems = $$('.zone-legend li');
    const presets = $$('.preset');
    const lightValue = $('#light-value');
    const lightBar = $('#light-bar');
    const tempValue = $('#temp-value');
    const pressureValue = $('#pressure-value');
    const bioValue = $('#bio-value');
    const bioDots = $$('#bio-dots i');
    const nearbyList = $('#nearby-species');
    const consoleEl = $('#dive-console');
    const chartHost = $('#light-chart');

    const ZONES = [
      {
        id: 'sunlight',
        code: 'SUNLIGHT ZONE',
        name: '透光带',
        rangeLabel: '0–200 m',
        min: 0,
        desc: '阳光充足，浮游植物在这里进行光合作用。生物发光并不常见，更多被用来迷惑捕食者，或在受惊时短暂闪光。',
        bio: '偶见 · 阳光主导',
        level: 2,
      },
      {
        id: 'twilight',
        code: 'TWILIGHT ZONE',
        name: '弱光带',
        rangeLabel: '200–1,000 m',
        min: 200,
        desc: '阳光只剩海面的 1% 甚至更少，而且只有蓝光还能抵达。许多动物白天躲在这里，入夜后上浮觅食；诱饵、警报与反照明伪装在这一层都很常见。',
        bio: '常见 · 微光与生物光并存',
        level: 6,
      },
      {
        id: 'midnight',
        code: 'MIDNIGHT ZONE',
        name: '无光带',
        rangeLabel: '1,000–4,000 m',
        min: 1000,
        desc: '阳光几乎完全消失，水温逼近 4°C。开阔大洋中约 76% 的远洋生物能够发光——在永恒的黑暗里，生物光成了唯一的光源。',
        bio: '普遍 · 黑暗中唯一光源',
        level: 10,
      },
      {
        id: 'abyssal',
        code: 'ABYSSAL ZONE',
        name: '深渊带',
        rangeLabel: '4,000–6,000 m',
        min: 4000,
        desc: '接近冰点的水温，每平方厘米要承受数百公斤的压力，食物却极其稀少。这里的发光信号往往精确而节省能量：一次闪光只为一顿饭、一次求救，或一次求偶。',
        bio: '普遍 · 精确而节省的信号',
        level: 11,
      },
    ];

    const TEMP_PROFILE = [
      [0, 22],
      [100, 16],
      [200, 12],
      [500, 7],
      [1000, 4],
      [2000, 2.8],
      [4000, 1.6],
      [6000, 1.2],
    ];

    const SPECIES = [
      { id: 'firefly', name: '萤火鱿', min: 0, max: 600, color: '#7ce9ff' },
      { id: 'angler', name: '角鮟鱇', min: 200, max: 1500, color: '#d7f6ff' },
      { id: 'atolla', name: '警报水母', min: 500, max: 5000, color: '#ff9584' },
      { id: 'vampire', name: '吸血鬼乌贼', min: 600, max: 900, color: '#7ea6ff' },
    ];

    const SUPERSCRIPT = {
      '-': '⁻',
      0: '⁰',
      1: '¹',
      2: '²',
      3: '³',
      4: '⁴',
      5: '⁵',
      6: '⁶',
      7: '⁷',
      8: '⁸',
      9: '⁹',
    };

    const superscript = (value) => String(value).split('').map((ch) => SUPERSCRIPT[ch] || ch).join('');
    const fmtInt = (value) => Math.round(value).toLocaleString('en-US');
    const log10Light = (depth) => 2 - 0.01 * depth;

    const trimFixed = (value, digits) => {
      let text = value.toFixed(digits);
      if (text.includes('.')) text = text.replace(/0+$/, '').replace(/\.$/, '');
      return text;
    };

    const formatLight = (depth) => {
      const exponent = log10Light(depth);
      if (exponent >= -4) {
        const pct = Math.pow(10, exponent);
        if (pct >= 10) return `${trimFixed(pct, 0)}%`;
        if (pct >= 1) return `${trimFixed(pct, 2)}%`;
        if (pct >= 0.01) return `${trimFixed(pct, 3)}%`;
        return `${trimFixed(pct, 5)}%`;
      }
      let exp = Math.floor(exponent);
      let mantissa = Math.pow(10, exponent - exp);
      if (mantissa >= 9.9995) {
        mantissa = 1;
        exp += 1;
      }
      const mantissaText = trimFixed(mantissa, 2);
      return mantissaText === '1' ? `10${superscript(exp)}%` : `${mantissaText}×10${superscript(exp)}%`;
    };

    const tempAt = (depth) => {
      for (let i = 1; i < TEMP_PROFILE.length; i += 1) {
        const [d0, t0] = TEMP_PROFILE[i - 1];
        const [d1, t1] = TEMP_PROFILE[i];
        if (depth <= d1) return t0 + (t1 - t0) * ((depth - d0) / (d1 - d0));
      }
      return TEMP_PROFILE[TEMP_PROFILE.length - 1][1];
    };

    const getZone = (depth) => {
      let zone = ZONES[0];
      for (const candidate of ZONES) {
        if (depth >= candidate.min) zone = candidate;
      }
      return zone;
    };

    let chartNodes = null;

    const CHART_COMPACT_BELOW = 470;

    const chartIsCompact = () => {
      const hostWidth = chartHost ? chartHost.clientWidth : 0;
      return hostWidth > 0 ? hostWidth < CHART_COMPACT_BELOW : window.innerWidth <= 560;
    };

    const buildChart = () => {
      if (!chartHost) return null;
      const compact = chartIsCompact();
      const width = compact ? 380 : 680;
      const height = compact ? 252 : 250;
      const left = compact ? 52 : 84;
      const right = compact ? 24 : 34;
      const top = compact ? 34 : 38;
      const bottom = compact ? 42 : 38;
      const plotRight = width - right;
      const plotBottom = height - bottom;
      const xScale = (depth) => left + (depth / 1000) * (plotRight - left);
      const yScale = (exponent) => top + ((2 - exponent) / 10) * (plotBottom - top);

      const yTicks = [
        [2, '100%'],
        [0, '1%'],
        [-2, '0.01%'],
        [-4, `10${superscript(-4)}%`],
        [-6, `10${superscript(-6)}%`],
        [-8, `10${superscript(-8)}%`],
      ];
      const xTicks = compact ? [0, 500, 1000] : [0, 200, 400, 600, 800, 1000];

      const gridLines = [
        ...yTicks.map(([exp]) => `<line class="light-grid" x1="${left}" y1="${yScale(exp)}" x2="${plotRight}" y2="${yScale(exp)}"></line>`),
        ...xTicks.slice(1, -1).map((d) => `<line class="light-grid" x1="${xScale(d)}" y1="${top}" x2="${xScale(d)}" y2="${plotBottom}"></line>`),
      ].join('');

      const yLabels = yTicks
        .map(([exp, label]) => `<text class="light-axis-text" x="${left - 10}" y="${yScale(exp) + 4}" text-anchor="end">${label}</text>`)
        .join('');
      const xLabels = xTicks
        .map((d) => `<text class="light-axis-text" x="${xScale(d)}" y="${plotBottom + 20}" text-anchor="middle">${d === 1000 ? '1,000' : d}</text>`)
        .join('');

      const boundaryX = xScale(200);
      const boundaryLabel = compact ? '透光带边界' : '透光带边界 · 约 1%';

      chartHost.innerHTML = `
        <svg class="light-svg${compact ? ' is-compact' : ''}" viewBox="0 0 ${width} ${height}" role="img" aria-labelledby="light-chart-title light-chart-desc">
          <title id="light-chart-title">阳光随深度衰减曲线</title>
          <desc id="light-chart-desc">当前 0 米处，阳光约为海面的 100%。</desc>
          <defs>
            <linearGradient id="light-area-grad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" style="stop-color: var(--site-accent); stop-opacity: 0.3"></stop>
              <stop offset="100%" style="stop-color: var(--site-accent); stop-opacity: 0"></stop>
            </linearGradient>
          </defs>
          <text class="light-axis-title" x="${plotRight}" y="14" text-anchor="end">相对阳光强度 · 对数刻度</text>
          ${gridLines}
          <line class="light-boundary" x1="${boundaryX}" y1="${top}" x2="${boundaryX}" y2="${plotBottom}"></line>
          <text class="light-boundary-text" x="${boundaryX + 7}" y="${plotBottom - 9}">${boundaryLabel}</text>
          <path class="light-area" d="M ${left} ${yScale(2)} L ${plotRight} ${yScale(-8)} L ${left} ${plotBottom} Z"></path>
          <path class="light-line" d="M ${left} ${yScale(2)} L ${plotRight} ${yScale(-8)}"></path>
          <line class="light-axis" x1="${left}" y1="${top}" x2="${left}" y2="${plotBottom}"></line>
          <line class="light-axis" x1="${left}" y1="${plotBottom}" x2="${plotRight}" y2="${plotBottom}"></line>
          ${yLabels}
          ${xLabels}
          <text class="light-axis-title" x="${plotRight}" y="${height - 6}" text-anchor="end">深度（m）</text>
          <line class="light-guide light-guide-v" x1="${left}" y1="${top}" x2="${left}" y2="${plotBottom}"></line>
          <line class="light-guide light-guide-h" x1="${left}" y1="${top}" x2="${left}" y2="${top}"></line>
          <circle class="light-marker-halo" cx="${left}" cy="${top}" r="14"></circle>
          <circle class="light-marker" cx="${left}" cy="${top}" r="5"></circle>
          <text class="light-marker-label" x="${left + 12}" y="${top - 11}" text-anchor="start">0 m</text>
          <text class="light-marker-sub" x="${left + 12}" y="${top + 5}" text-anchor="start" style="display: none"></text>
        </svg>
      `;

      const svg = chartHost.querySelector('svg');
      return {
        svg,
        desc: svg.querySelector('#light-chart-desc'),
        marker: svg.querySelector('.light-marker'),
        halo: svg.querySelector('.light-marker-halo'),
        guideV: svg.querySelector('.light-guide-v'),
        guideH: svg.querySelector('.light-guide-h'),
        labelMain: svg.querySelector('.light-marker-label'),
        labelSub: svg.querySelector('.light-marker-sub'),
        compact,
        geometry: { xScale, yScale, plotRight, plotBottom, left, top },
      };
    };

    const updateChart = (depth) => {
      if (!chartNodes) return;
      const { xScale, yScale, plotRight, plotBottom, left } = chartNodes.geometry;
      const cx = xScale(Math.min(depth, 1000));
      const cy = yScale(clamp(log10Light(depth), -8, 2));
      const cxText = cx.toFixed(2);
      const cyText = cy.toFixed(2);

      chartNodes.halo.setAttribute('cx', cxText);
      chartNodes.halo.setAttribute('cy', cyText);
      chartNodes.marker.setAttribute('cx', cxText);
      chartNodes.marker.setAttribute('cy', cyText);
      chartNodes.guideV.setAttribute('x1', cxText);
      chartNodes.guideV.setAttribute('x2', cxText);
      chartNodes.guideV.setAttribute('y1', cyText);
      chartNodes.guideV.setAttribute('y2', plotBottom);
      chartNodes.guideH.setAttribute('x1', left);
      chartNodes.guideH.setAttribute('x2', cxText);
      chartNodes.guideH.setAttribute('y1', cyText);
      chartNodes.guideH.setAttribute('y2', cyText);

      const beyond = depth > 1000;
      const nearRight = cx > plotRight - 100;
      const anchor = nearRight ? 'end' : 'start';
      const labelX = (nearRight ? cx - 18 : cx + 18).toFixed(2);
      const mainY = (nearRight ? cy - 22 : cy - 12).toFixed(2);

      chartNodes.labelMain.setAttribute('x', labelX);
      chartNodes.labelMain.setAttribute('y', mainY);
      chartNodes.labelMain.setAttribute('text-anchor', anchor);
      chartNodes.labelMain.textContent = `${fmtInt(depth)} m`;

      if (beyond) {
        chartNodes.labelSub.setAttribute('x', labelX);
        chartNodes.labelSub.setAttribute('y', (cy - 8).toFixed(2));
        chartNodes.labelSub.setAttribute('text-anchor', anchor);
        chartNodes.labelSub.textContent = '低于 10⁻⁸%（图轴下限）';
        chartNodes.labelSub.style.display = '';
      } else {
        chartNodes.labelSub.textContent = '';
        chartNodes.labelSub.style.display = 'none';
      }

      if (chartNodes.desc) {
        chartNodes.desc.textContent = `当前 ${fmtInt(depth)} 米处，阳光约为海面的 ${formatLight(depth)}。`;
      }
    };

    const renderNearby = (depth) => {
      if (!nearbyList) return;
      const matches = SPECIES.filter((item) => depth >= item.min && depth <= item.max);
      const key = matches.map((item) => item.id).join(',') || 'empty';
      if (nearbyList.dataset.key === key) return;
      nearbyList.dataset.key = key;

      if (!matches.length) {
        nearbyList.innerHTML = '<span class="nearby-empty">这一深度已超出四位居民的常见栖息范围。</span><button class="nearby-chip" type="button" data-dive-target="1500">回到 1,500 m</button>';
        return;
      }

      nearbyList.innerHTML = matches
        .map((item) => `<button class="nearby-chip" type="button" data-species-link="${item.id}" style="--chip: ${item.color}"><i aria-hidden="true"></i>${item.name}<span>查看档案 →</span></button>`)
        .join('');
    };

    let currentDepth = 0;

    const renderDepth = (rawDepth) => {
      const depth = clamp(Math.round(rawDepth / 10) * 10, 0, 6000);
      currentDepth = depth;
      const zone = getZone(depth);

      if (depthDisplay) depthDisplay.textContent = fmtInt(depth);
      if (sliderOutput) sliderOutput.textContent = `${fmtInt(depth)} m`;
      slider.value = String(depth);
      slider.setAttribute('aria-valuetext', `${fmtInt(depth)} 米，${zone.name}`);

      if (zoneCode) zoneCode.textContent = zone.code;
      if (zoneName) zoneName.textContent = zone.name;
      if (zoneRange) zoneRange.textContent = zone.rangeLabel;
      if (zoneDesc && zoneDesc.textContent !== zone.desc) zoneDesc.textContent = zone.desc;

      legendItems.forEach((item) => item.classList.toggle('is-active', item.dataset.zone === zone.id));
      presets.forEach((btn) => {
        btn.setAttribute('aria-pressed', String(Number(btn.dataset.depth) === depth));
      });

      const lightText = formatLight(depth);
      const pct = clamp(Math.pow(10, log10Light(depth)), 0, 100);
      if (lightValue && lightValue.textContent !== lightText) lightValue.textContent = lightText;
      if (lightBar) lightBar.style.width = `${pct > 0 ? Math.max(pct, 1) : 0}%`;
      if (tempValue) tempValue.textContent = tempAt(depth).toFixed(1);
      if (pressureValue) pressureValue.textContent = fmtInt(1 + 0.1 * depth);
      if (bioValue && bioValue.textContent !== zone.bio) bioValue.textContent = zone.bio;
      bioDots.forEach((dot, index) => dot.classList.toggle('is-on', index < zone.level));

      renderNearby(depth);
      updateChart(depth);
    };

    let tweenFrame = 0;
    const cancelTween = () => {
      if (tweenFrame) {
        cancelAnimationFrame(tweenFrame);
        tweenFrame = 0;
      }
    };

    const setDepth = (target, options = {}) => {
      const { animate = true } = options;
      const end = clamp(Math.round(target / 10) * 10, 0, 6000);
      cancelTween();
      if (!animate || prefersReducedMotion) {
        renderDepth(end);
        return;
      }
      const start = currentDepth;
      if (start === end) {
        renderDepth(end);
        return;
      }
      const duration = clamp(Math.abs(end - start) * 1.15, 420, 720);
      const startTime = performance.now();
      const step = (now) => {
        const progress = clamp((now - startTime) / duration, 0, 1);
        const eased = 1 - Math.pow(1 - progress, 3);
        renderDepth(start + (end - start) * eased);
        if (progress < 1) {
          tweenFrame = requestAnimationFrame(step);
        } else {
          tweenFrame = 0;
          renderDepth(end);
        }
      };
      tweenFrame = requestAnimationFrame(step);
    };

    slider.addEventListener('input', () => {
      cancelTween();
      renderDepth(Number(slider.value));
    });

    presets.forEach((btn) => {
      btn.addEventListener('click', () => {
        setDepth(Number(btn.dataset.depth), { animate: true });
      });
    });

    const flashTimers = new WeakMap();
    const flash = (el) => {
      if (!el) return;
      const existing = flashTimers.get(el);
      if (existing) window.clearTimeout(existing);
      el.classList.remove('is-flash');
      void el.offsetWidth;
      el.classList.add('is-flash');
      const timer = window.setTimeout(() => {
        el.classList.remove('is-flash');
        flashTimers.delete(el);
      }, 1800);
      flashTimers.set(el, timer);
    };

    document.addEventListener('click', (event) => {
      const diveTrigger = event.target.closest('[data-dive-target]');
      if (diveTrigger) {
        event.preventDefault();
        const target = Number(diveTrigger.dataset.diveTarget);
        if (!Number.isFinite(target)) return;
        setDepth(target, { animate: true });
        if (consoleEl) {
          consoleEl.scrollIntoView({ behavior: prefersReducedMotion ? 'auto' : 'smooth', block: 'start' });
          flash(consoleEl);
        }
        window.setTimeout(() => {
          try {
            slider.focus({ preventScroll: true });
          } catch (error) {
            slider.focus();
          }
        }, prefersReducedMotion ? 0 : 420);
        return;
      }

      const speciesTrigger = event.target.closest('[data-species-link]');
      if (speciesTrigger) {
        event.preventDefault();
        const card = document.getElementById(`species-${speciesTrigger.dataset.speciesLink}`);
        if (!card) return;
        card.scrollIntoView({ behavior: prefersReducedMotion ? 'auto' : 'smooth', block: 'start' });
        try {
          card.focus({ preventScroll: true });
        } catch (error) {
          card.focus();
        }
        flash(card);
      }
    });

    chartNodes = buildChart();
    renderDepth(0);

    let chartResizeFrame = 0;
    window.addEventListener('resize', () => {
      if (chartResizeFrame) return;
      chartResizeFrame = requestAnimationFrame(() => {
        chartResizeFrame = 0;
        if (!chartNodes || chartNodes.compact === chartIsCompact()) return;
        chartNodes = buildChart();
        updateChart(currentDepth);
      });
    });
  }
})();
