/* ==========================================================================
   AVALEE OFFSHORE — INTERACTIVE 3D WOODEN GLOBE & 3X2 POSTCARD GALLERY
   (journal/journal.js)
   ========================================================================== */

(function () {
  "use strict";

  const VIEW_SIZE = 680;
  const GCX = 340;
  const GCY = 340;
  const BASE_R = 322;

  // Preset 3D globe camera targets: { lon, lat, zoom }
  const GLOBE_VIEWS = {
    world: { lon: -64, lat: 20, zoom: 1.0 },
    americas: { lon: -86, lat: 25, zoom: 1.38 },
    asiapacific: { lon: 128, lat: 7, zoom: 1.12 }
  };

  const CARDS_PER_PAGE = 6; // 3 across x 2 down
  const CAROUSEL_INTERVAL_MS = 2000; // ~2 seconds per slide

  // Neighbor-aware wood species assignments (0..5) inspired by IMG_6681
  // 0: Honey Oak | 1: Pale Maple | 2: Medium Walnut | 3: Espresso Walnut | 4: Warm Mahogany | 5: Golden Teak
  const COUNTRY_WOOD_OVERRIDES = {
    "Canada": 3,
    "United States of America": 2,
    "Mexico": 1,
    "Greenland": 3,
    "The Bahamas": 1,
    "Bahamas": 1,
    "Cuba": 4,
    "Brazil": 1,
    "Argentina": 2,
    "Chile": 4,
    "Bolivia": 5,
    "Peru": 0,
    "Colombia": 4,
    "Venezuela": 2,
    "Uruguay": 0,
    "Paraguay": 3,
    "Russia": 2,
    "Kazakhstan": 1,
    "Mongolia": 1,
    "China": 0,
    "India": 3,
    "Pakistan": 5,
    "Iran": 4,
    "Saudi Arabia": 5,
    "Turkey": 4,
    "Australia": 5,
    "New Zealand": 3,
    "Indonesia": 2,
    "Papua New Guinea": 0,
    "Thailand": 3,
    "Vietnam": 0,
    "Philippines": 4,
    "Malaysia": 1,
    "Myanmar": 5,
    "Japan": 3,
    "South Korea": 1,
    "North Korea": 4,
    "Taiwan": 1,
    "Norway": 3,
    "Sweden": 2,
    "Finland": 1,
    "France": 2,
    "Spain": 0,
    "United Kingdom": 4,
    "Germany": 3,
    "Poland": 1,
    "Ukraine": 1,
    "Italy": 5,
    "Algeria": 2,
    "Libya": 3,
    "Egypt": 4,
    "Sudan": 0,
    "Mali": 5,
    "Niger": 1,
    "Chad": 4,
    "Nigeria": 2,
    "Democratic Republic of the Congo": 3,
    "Kenya": 0,
    "United Republic of Tanzania": 5,
    "Angola": 1,
    "South Africa": 2,
    "Madagascar": 4
  };

  const WOOD_SPECIES = [
    { id: 0, c1: "#be9263", c2: "#b08253", c3: "#9f7245", grainDark: "#6d4826", grainLight: "#d8b489", angle: -4 },
    { id: 1, c1: "#dfc7a7", c2: "#d3b893", c3: "#c6a982", grainDark: "#8c6943", grainLight: "#efe0ca", angle: 3 },
    { id: 2, c1: "#8d6548", c2: "#7d573c", c3: "#6e4b32", grainDark: "#422817", grainLight: "#ab8364", angle: -2 },
    { id: 3, c1: "#684833", c2: "#593c29", c3: "#4b3120", grainDark: "#2a180d", grainLight: "#876349", angle: 5 },
    { id: 4, c1: "#9f6349", c2: "#90563d", c3: "#7f4932", grainDark: "#4d2617", grainLight: "#bc8369", angle: -6 },
    { id: 5, c1: "#ac7b50", c2: "#9c6b42", c3: "#8b5c36", grainDark: "#57351b", grainLight: "#ca9c72", angle: 2 }
  ];

  let goToPostcardPageForId = null;

  function prefersReducedMotion() {
    return window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  }

  function escapeHtml(str) {
    return String(str ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function clamp(v, lo, hi) {
    return Math.max(lo, Math.min(hi, v));
  }

  function wrapLon(lon) {
    let l = ((lon + 180) % 360 + 360) % 360 - 180;
    return l;
  }

  function shortestLonDelta(fromLon, toLon) {
    return ((toLon - fromLon + 540) % 360) - 180;
  }

  /* Convert (latDeg, lonDeg) to 3D unit vector on S^2 */
  function latLonToVec3(latDeg, lonDeg) {
    const phi = (latDeg * Math.PI) / 180;
    const lam = (lonDeg * Math.PI) / 180;
    const cp = Math.cos(phi);
    return [cp * Math.cos(lam), cp * Math.sin(lam), Math.sin(phi)];
  }

  /* Exact analytical inverse of Kavrayskiy VII from world-atlas-paths.js -> 3D unit vector */
  function kavrayskiyXYToVec3(x, y, proj) {
    const halfPi = Math.PI / 2 - 1e-4;
    const phi = clamp(((proj.cy - y) / proj.ry) * proj.ymax, -halfPi, halfPi);
    const xUnit = ((x - proj.cx) / proj.rx) * proj.xmax;
    const radTerm = Math.max(1e-6, (Math.PI * Math.PI) / 3 - phi * phi);
    const lam = (2 * Math.PI * xUnit) / (3 * Math.sqrt(radTerm));
    const cp = Math.cos(phi);
    return [cp * Math.cos(lam), cp * Math.sin(lam), Math.sin(phi)];
  }

  /* Subdivide spherical polygon ring so long segments curve smoothly on the 3D globe */
  function subdivideSphericalRing(rawPts3, maxChord) {
    const n = rawPts3.length;
    if (n < 3) return rawPts3;
    const out = [];
    for (let i = 0; i < n; i++) {
      const a = rawPts3[i];
      const b = rawPts3[(i + 1) % n];
      out.push(a);
      const dx = b[0] - a[0];
      const dy = b[1] - a[1];
      const dz = b[2] - a[2];
      const dist = Math.hypot(dx, dy, dz);
      if (dist > maxChord) {
        const steps = Math.min(18, Math.ceil(dist / maxChord));
        for (let k = 1; k < steps; k++) {
          const t = k / steps;
          const mx = a[0] + dx * t;
          const my = a[1] + dy * t;
          const mz = a[2] + dz * t;
          const inv = 1 / (Math.hypot(mx, my, mz) || 1);
          out.push([mx * inv, my * inv, mz * inv]);
        }
      }
    }
    return out;
  }

  /* Parse SVG path "M...L...Z" into array of 3D spherical rings */
  function parsePathTo3DRings(dStr, proj, countryName) {
    if (!dStr) return [];
    const subpaths = dStr.split("Z");
    const rings = [];
    const numRe = /[-+]?\d*\.?\d+/g;
    for (let s = 0; s < subpaths.length; s++) {
      const matches = subpaths[s].match(numRe);
      if (!matches || matches.length < 6) continue;
      if (countryName === "Fiji" && parseFloat(matches[0]) < 200) continue;
      const pts3 = [];
      for (let i = 0; i + 1 < matches.length; i += 2) {
        const x = parseFloat(matches[i]);
        const y = parseFloat(matches[i + 1]);
        pts3.push(kavrayskiyXYToVec3(x, y, proj));
      }
      if (pts3.length >= 3) {
        rings.push(subdivideSphericalRing(pts3, 0.045));
      }
    }
    return rings;
  }

  /* Build small elliptical 3D island ring on S^2 for islands omitted at 110m scale */
  function makeSmallIsland3DRing(latDeg, lonDeg, rLatDeg, rLonDeg, rotDeg) {
    const rot = (rotDeg * Math.PI) / 180;
    const cr = Math.cos(rot);
    const sr = Math.sin(rot);
    const pts = [];
    const N = 14;
    for (let i = 0; i < N; i++) {
      const th = (2 * Math.PI * i) / N;
      const dlx = rLonDeg * Math.cos(th);
      const dly = rLatDeg * Math.sin(th);
      const dLon = dlx * cr - dly * sr;
      const dLat = dlx * sr + dly * cr;
      pts.push(latLonToVec3(latDeg + dLat, lonDeg + dLon));
    }
    return [pts];
  }

  function pickWoodTone(country) {
    if (Object.prototype.hasOwnProperty.call(COUNTRY_WOOD_OVERRIDES, country.name)) {
      return COUNTRY_WOOD_OVERRIDES[country.name];
    }
    const base = typeof country.tone === "number" ? country.tone : 0;
    let hash = 0;
    const nm = country.name || "";
    for (let i = 0; i < nm.length; i++) {
      hash = (hash * 31 + nm.charCodeAt(i)) | 0;
    }
    if (base === 0 && Math.abs(hash) % 3 === 1) return 5;
    return base % 6;
  }

  /* Build SVG <defs>: 6 seamless wood-grain patterns + 3D sphere clip + spherical lighting */
  function buildGlobeDefsHtml() {
    const patternsHtml = WOOD_SPECIES.map(
      (w) => `
        <linearGradient id="wood-base-${w.id}" x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stop-color="${w.c2}"/>
          <stop offset="28%" stop-color="${w.c1}"/>
          <stop offset="55%" stop-color="${w.c2}"/>
          <stop offset="80%" stop-color="${w.c3}"/>
          <stop offset="100%" stop-color="${w.c2}"/>
        </linearGradient>
        <pattern id="wood-grain-${w.id}" width="220" height="80" patternUnits="userSpaceOnUse" patternTransform="rotate(${w.angle})">
          <rect width="220" height="80" fill="url(#wood-base-${w.id})"/>
          <rect x="0" y="6" width="220" height="20" fill="${w.grainLight}" opacity="0.055"/>
          <rect x="0" y="46" width="220" height="22" fill="${w.grainDark}" opacity="0.055"/>
          <g fill="none" stroke="${w.grainDark}" stroke-linecap="round">
            <path d="M0,7 C55,3 110,11 165,5 C192,3 206,7 220,7" stroke-width="0.62" opacity="0.24"/>
            <path d="M0,15 C50,19 105,11 160,17 C190,19 206,15 220,15" stroke-width="0.42" opacity="0.18"/>
            <path d="M0,23 C44,18 96,28 150,20 C185,16 204,23 220,23" stroke-width="0.70" opacity="0.22"/>
            <path d="M0,31 C56,27 114,35 168,29 C194,27 208,31 220,31" stroke-width="0.44" opacity="0.17"/>
            <path d="M0,39 C40,33 90,45 144,36 C180,31 202,39 220,39" stroke-width="0.76" opacity="0.25"/>
            <path d="M0,47 C54,51 108,43 164,49 C192,51 208,47 220,47" stroke-width="0.44" opacity="0.18"/>
            <path d="M0,56 C48,51 102,61 156,53 C188,49 206,56 220,56" stroke-width="0.66" opacity="0.23"/>
            <path d="M0,64 C58,60 116,68 170,62 C196,60 208,64 220,64" stroke-width="0.44" opacity="0.17"/>
            <path d="M0,73 C46,68 100,77 158,70 C190,67 206,73 220,73" stroke-width="0.68" opacity="0.23"/>
            <path d="M52,39 Q88,32 124,39 Q88,45 52,39 Z" stroke-width="0.40" opacity="0.14"/>
          </g>
          <g fill="none" stroke="${w.grainLight}" stroke-linecap="round" opacity="0.17">
            <path d="M0,19 C55,15 110,23 165,17 C192,15 206,19 220,19" stroke-width="0.44"/>
            <path d="M0,43 C55,39 110,47 165,41 C192,39 206,43 220,43" stroke-width="0.46"/>
            <path d="M0,68 C55,64 110,72 165,66 C192,64 206,68 220,68" stroke-width="0.44"/>
          </g>
        </pattern>
      `
    ).join("");

    return `
      <defs>
        <!-- Circular 3D globe clipping lens -->
        <clipPath id="globe-sphere-clip">
          <circle id="globe-clip-circle" cx="${GCX}" cy="${GCY}" r="${BASE_R}"/>
        </clipPath>

        <!-- Ambient drop-shadow cast by the globe onto the beige chart backdrop -->
        <filter id="globe-ambient-blur" x="-16%" y="-16%" width="136%" height="136%">
          <feGaussianBlur stdDeviation="14"/>
        </filter>

        <!-- Soft cast shadow under wooden continents on the ocean sphere -->
        <filter id="atlas-wood-shadow" x="-8%" y="-8%" width="118%" height="118%">
          <feGaussianBlur stdDeviation="2.4"/>
        </filter>

        <!-- 3D Spherical sunlight sheen + curved horizon limb darkening -->
        <radialGradient id="globe-3d-lighting" cx="35%" cy="29%" r="69%">
          <stop offset="0%" stop-color="#fffdf6" stop-opacity="0.22"/>
          <stop offset="36%" stop-color="#ffffff" stop-opacity="0.04"/>
          <stop offset="72%" stop-color="#0d3140" stop-opacity="0.06"/>
          <stop offset="90%" stop-color="#0a2936" stop-opacity="0.28"/>
          <stop offset="100%" stop-color="#071e29" stop-opacity="0.54"/>
        </radialGradient>

        <!-- Dynamic Great Lakes cutout mask so sunlit turquoise ocean shows through -->
        <mask id="globe-lakes-mask">
          <rect x="0" y="0" width="${VIEW_SIZE}" height="${VIEW_SIZE}" fill="white"/>
          <path id="globe-lakes-mask-path" d="" fill="black"/>
        </mask>

        ${patternsHtml}
      </defs>
    `;
  }

  /* Project a 3D ring onto the Orthographic sphere with smooth horizon retraction */
  function projectRing3D(ring, cl, sl, cp, sp, projR) {
    let hasFront = false;
    const len = ring.length;
    const vxArr = new Float64Array(len);
    const vyArr = new Float64Array(len);
    const vzArr = new Float64Array(len);

    for (let i = 0; i < len; i++) {
      const u = ring[i];
      const x1 = u[0] * cl + u[1] * sl;
      const y1 = -u[0] * sl + u[1] * cl;
      const vz = x1 * cp + u[2] * sp;
      if (vz > 0.002) hasFront = true;
      vxArr[i] = y1;
      vyArr[i] = -x1 * sp + u[2] * cp;
      vzArr[i] = vz;
    }

    if (!hasFront) return "";

    let d = "";
    for (let i = 0; i < len; i++) {
      let vx = vxArr[i];
      let vy = vyArr[i];
      if (vzArr[i] < 0) {
        const h = Math.hypot(vx, vy) || 1e-5;
        vx /= h;
        vy /= h;
      }
      const sx = GCX + vx * projR;
      const sy = GCY - vy * projR;
      d += (i === 0 ? "M" : "L") + sx.toFixed(1) + "," + sy.toFixed(1);
    }
    return d + "Z";
  }

  /* Project an open 3D polyline (for graticule meridians/parallels) clipping at vz >= 0 */
  function projectOpenCurve3D(pts3, cl, sl, cp, sp, projR) {
    let d = "";
    let penDown = false;
    for (let i = 0; i < pts3.length; i++) {
      const u = pts3[i];
      const x1 = u[0] * cl + u[1] * sl;
      const y1 = -u[0] * sl + u[1] * cl;
      const vz = x1 * cp + u[2] * sp;
      if (vz < 0) {
        penDown = false;
        continue;
      }
      const vx = y1;
      const vy = -x1 * sp + u[2] * cp;
      const sx = GCX + vx * projR;
      const sy = GCY - vy * projR;
      d += (penDown ? "L" : "M") + sx.toFixed(1) + "," + sy.toFixed(1);
      penDown = true;
    }
    return d;
  }

  /* Build classic dimensional copper teardrop SVG pin (tip at bottom center 12, 31) */
  function buildTeardropPinSvg(idSuffix) {
    const gradId = `pin-grad-${escapeHtml(idSuffix)}`;
    return `
      <svg class="jn-pin-svg" viewBox="0 0 24 32" aria-hidden="true">
        <defs>
          <radialGradient id="${gradId}" cx="36%" cy="28%" r="70%">
            <stop offset="0%" stop-color="#df7857"/>
            <stop offset="52%" stop-color="#b64f34"/>
            <stop offset="100%" stop-color="#7f2e1a"/>
          </radialGradient>
        </defs>
        <path
          d="M12,1.4 C6.1,1.4 1.4,6.1 1.4,11.9 C1.4,19.1 9.6,27.8 11.4,30.1 C11.7,30.5 12.3,30.5 12.6,30.1 C14.4,27.8 22.6,19.1 22.6,11.9 C22.6,6.1 17.9,1.4 12,1.4 Z"
          fill="url(#${gradId})"
          stroke="#fbf5e8"
          stroke-width="1.65"
          stroke-linejoin="round"
        />
        <circle cx="12" cy="11.5" r="4.1" fill="#fbf5e8"/>
      </svg>
    `;
  }

  /* Navigate to the page holding `postcardId` (if paginated) and scroll smoothly */
  function scrollToPostcard(postcardId) {
    if (!postcardId) return;
    if (typeof goToPostcardPageForId === "function") {
      goToPostcardPageForId(postcardId);
    }
    const target = document.getElementById(postcardId);
    if (!target) return;

    target.scrollIntoView({
      behavior: prefersReducedMotion() ? "auto" : "smooth",
      block: "center"
    });

    target.classList.add("is-spotlighted");
    window.setTimeout(() => {
      target.classList.remove("is-spotlighted");
    }, 1800);
  }

  /* Render white-bordered colorful stamp with black lettering */
  function renderStampMarkup(stampKey) {
    const stamps = (window.JOURNAL_DATA && window.JOURNAL_DATA.stamps) || {};
    const stamp = stamps[stampKey];
    if (!stamp) return "";

    return `
      <div class="jn-postage-stamp" aria-hidden="true">
        <div class="jn-stamp-sticker">
          <svg class="jn-stamp-svg" viewBox="0 0 88 108">
            ${stamp.svg || ""}
            <rect x="6" y="16" width="76" height="74" fill="none" stroke="#181818" stroke-width="0.75" opacity="0.28"/>
            <text x="44" y="12" text-anchor="middle" font-family="Plus Jakarta Sans, sans-serif" font-size="7.4" font-weight="600" letter-spacing="1.4" fill="#141414">${escapeHtml(stamp.topLabel || "")}</text>
            <text x="8" y="102" text-anchor="start" font-family="Plus Jakarta Sans, sans-serif" font-size="7.2" font-weight="600" letter-spacing="0.9" fill="#141414">${escapeHtml(stamp.bottomLeft || "")}</text>
            <text x="80" y="103" text-anchor="end" font-family="Cormorant Garamond, Georgia, serif" font-size="12.5" font-weight="700" fill="#141414">${escapeHtml(stamp.denom || "")}</text>
          </svg>
        </div>
      </div>
    `;
  }

  /* Render single postcard card markup */
  function renderSinglePostcard(pc) {
    const entries = Array.isArray(pc.entries) ? pc.entries : [];
    const entriesHtml = entries
      .map(
        (entry) => `
          <li class="jn-entry-item">
            <a href="${escapeHtml(entry.href)}" class="jn-entry-link">${escapeHtml(entry.title)}</a>
          </li>
        `
      )
      .join("");

    const showDistinctLocation =
      pc.location && pc.location.trim().toLowerCase() !== String(pc.title || "").trim().toLowerCase();

    return `
      <article id="${escapeHtml(pc.id)}" class="jn-postcard-wrap">
        <div class="jn-postcard-stage">
          <div
            class="jn-postcard-sheet"
            data-postcard-sheet="${escapeHtml(pc.id)}"
            tabindex="0"
            role="button"
            aria-pressed="false"
            aria-label="${escapeHtml(pc.title)} postcard — click to flip"
          >
            <!-- POSTCARD FRONT: ONLY PHOTOGRAPH + TITLE -->
            <div class="jn-postcard-face jn-postcard-front">
              <div class="jn-postcard-photo-well">
                <img src="${escapeHtml(pc.frontImage)}" alt="${escapeHtml(pc.frontAlt || pc.title)}"${pc.frontPosition ? ` style="object-position: ${escapeHtml(pc.frontPosition)};"` : ""} loading="lazy" />
                <div class="jn-postcard-scrim" aria-hidden="true"></div>
                <h3 class="jn-front-title">${escapeHtml(pc.title)}</h3>
              </div>
            </div>

            <!-- POSTCARD BACK: LEFT BLOG BUTTONS | CENTER DIVIDER | RIGHT LOCATION & STAMP -->
            <div class="jn-postcard-face jn-postcard-back">
              <div class="jn-back-columns">
                <div class="jn-back-left">
                  <ul class="jn-entry-list">
                    ${entriesHtml}
                  </ul>
                </div>

                <div class="jn-back-right">
                  <div class="jn-back-stamp-row">
                    ${renderStampMarkup(pc.stampKey)}
                  </div>

                  <div class="jn-back-location">
                    <h3 class="jn-back-title">${escapeHtml(pc.title)}</h3>
                    ${showDistinctLocation ? `<div class="jn-back-place">${escapeHtml(pc.location)}</div>` : ""}
                    ${pc.coordinates ? `<div class="jn-back-coords">${escapeHtml(pc.coordinates)}</div>` : ""}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </article>
    `;
  }

  /* Render 3x2 paginated postcard gallery + expandable arrow navigation */
  function renderPostcards(postcards) {
    const galleryEl = document.getElementById("jn-postcard-gallery");
    if (!galleryEl) return;

    const pages = [];
    for (let i = 0; i < postcards.length; i += CARDS_PER_PAGE) {
      pages.push(postcards.slice(i, i + CARDS_PER_PAGE));
    }
    if (pages.length === 0) {
      pages.push([]);
    }

    const totalPages = pages.length;
    let currentPage = 0;

    const pagesHtml = pages
      .map(
        (pageCards, pageIndex) => `
          <div class="jn-gallery-page" data-page-index="${pageIndex}" aria-hidden="${pageIndex === 0 ? "false" : "true"}">
            <div class="jn-postcard-grid">
              ${pageCards.map(renderSinglePostcard).join("")}
            </div>
          </div>
        `
      )
      .join("");

    galleryEl.innerHTML = `
      <div class="jn-gallery-viewport">
        <div id="jn-gallery-track" class="jn-gallery-track">
          ${pagesHtml}
        </div>
      </div>

      <nav class="jn-pagination" aria-label="Postcard pages">
        <button
          type="button"
          class="jn-page-arrow"
          data-page-dir="prev"
          aria-label="Previous page of postcards"
          disabled
          aria-disabled="true"
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path d="M15 18l-6-6 6-6"/>
          </svg>
        </button>

        <span id="jn-page-indicator" class="jn-page-indicator" aria-live="polite">1 / ${totalPages}</span>

        <button
          type="button"
          class="jn-page-arrow"
          data-page-dir="next"
          aria-label="${totalPages > 1 ? "Next page of postcards" : "No additional postcards yet"}"
          ${totalPages <= 1 ? 'disabled aria-disabled="true"' : 'aria-disabled="false"'}
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path d="M9 6l6 6-6 6"/>
          </svg>
        </button>
      </nav>
    `;

    const trackEl = document.getElementById("jn-gallery-track");
    const indicatorEl = document.getElementById("jn-page-indicator");
    const prevBtn = galleryEl.querySelector('[data-page-dir="prev"]');
    const nextBtn = galleryEl.querySelector('[data-page-dir="next"]');
    const pageEls = galleryEl.querySelectorAll(".jn-gallery-page");

    function setPage(nextIndex) {
      currentPage = Math.max(0, Math.min(totalPages - 1, nextIndex));
      if (trackEl) {
        trackEl.style.transform = `translate3d(-${currentPage * 100}%, 0, 0)`;
      }
      if (indicatorEl) {
        indicatorEl.textContent = `${currentPage + 1} / ${totalPages}`;
      }
      pageEls.forEach((el, idx) => {
        el.setAttribute("aria-hidden", idx === currentPage ? "false" : "true");
      });
      if (prevBtn) {
        const isPrevDisabled = currentPage <= 0;
        prevBtn.disabled = isPrevDisabled;
        prevBtn.setAttribute("aria-disabled", isPrevDisabled ? "true" : "false");
      }
      if (nextBtn) {
        const isNextDisabled = currentPage >= totalPages - 1;
        nextBtn.disabled = isNextDisabled;
        nextBtn.setAttribute("aria-disabled", isNextDisabled ? "true" : "false");
      }
    }

    goToPostcardPageForId = function (postcardId) {
      const cardIndex = postcards.findIndex((pc) => pc.id === postcardId);
      if (cardIndex >= 0) {
        const targetPage = Math.floor(cardIndex / CARDS_PER_PAGE);
        if (targetPage !== currentPage) {
          setPage(targetPage);
        }
      }
    };

    if (prevBtn) {
      prevBtn.addEventListener("click", () => setPage(currentPage - 1));
    }
    if (nextBtn) {
      nextBtn.addEventListener("click", () => setPage(currentPage + 1));
    }

    function toggleCardFlip(sheetEl) {
      if (!sheetEl) return;
      const next = !sheetEl.classList.contains("is-flipped");
      sheetEl.classList.toggle("is-flipped", next);
      sheetEl.setAttribute("aria-pressed", next ? "true" : "false");
    }

    galleryEl.addEventListener("click", (e) => {
      if (e.target.closest("a.jn-entry-link") || e.target.closest(".jn-pagination")) {
        return;
      }
      const sheet = e.target.closest(".jn-postcard-sheet");
      if (sheet) {
        toggleCardFlip(sheet);
      }
    });

    galleryEl.addEventListener("keydown", (e) => {
      if (e.target.closest("a.jn-entry-link")) {
        return;
      }
      if (e.target.classList && e.target.classList.contains("jn-postcard-sheet")) {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          toggleCardFlip(e.target);
        }
      }
    });

    if (window.location.hash) {
      const targetId = window.location.hash.slice(1);
      goToPostcardPageForId(targetId);
    }
  }

  /* Initialize Interactive 3D Wooden Globe & Postcard Gallery */
  function initJournalPage() {
    const data = window.JOURNAL_DATA;
    const atlas = window.WORLD_ATLAS_PATHS;
    if (!data) return;

    renderPostcards(data.postcards || []);

    const svgEl = document.getElementById("jn-atlas-svg");
    const pinsLayerEl = document.getElementById("jn-pins-layer");
    const albumEl = document.getElementById("jn-pin-album");
    const stageEl = document.getElementById("jn-atlas-stage");

    if (!svgEl || !pinsLayerEl || !albumEl || !stageEl || !atlas) return;

    const proj = atlas.projection;

    // 1. Precompute 3D spherical geometry for all countries, small islands, lakes, and graticule
    const countryItems = [];
    atlas.countries.forEach((c) => {
      const rings = parsePathTo3DRings(c.d, proj, c.name);
      if (rings.length) {
        countryItems.push({
          name: c.name,
          woodTone: pickWoodTone(c),
          rings,
          pathEl: null
        });
      }
    });

    // Add Antarctica carved wooden polar continent (omitted from 110m countries) so all 7 continents appear
    const antarcticaCoastLatLon = [
      [-64.0, -60.0], [-66.5, -66.0], [-70.5, -72.0], [-73.2, -85.0], [-73.8, -102.0],
      [-74.5, -118.0], [-75.5, -135.0], [-77.5, -152.0], [-78.2, -168.0], [-77.5, 178.0],
      [-72.0, 170.0], [-69.5, 158.0], [-66.8, 142.0], [-66.5, 125.0], [-66.8, 110.0],
      [-67.5, 92.0], [-68.5, 74.0], [-67.2, 56.0], [-69.5, 38.0], [-70.2, 20.0],
      [-70.5, 2.0], [-71.5, -14.0], [-75.5, -28.0], [-77.8, -44.0], [-75.0, -58.0],
      [-68.0, -60.0]
    ];
    const antarcticaRing3D = subdivideSphericalRing(
      antarcticaCoastLatLon.map(([lat, lon]) => latLonToVec3(lat, lon)),
      0.045
    );
    countryItems.push({
      name: "Antarctica",
      woodTone: 1,
      rings: [antarcticaRing3D],
      pathEl: null
    });

    // Add small island wood pieces so island pins sit on carved wood
    const extraIslands = [
      { name: "Aruba", lat: 12.52, lon: -69.97, rLat: 0.34, rLon: 0.52, rot: -25, woodTone: 1 },
      { name: "Okinawa", lat: 26.33, lon: 127.80, rLat: 0.32, rLon: 0.68, rot: -36, woodTone: 3 },
      { name: "Florida Keys", lat: 24.66, lon: -81.52, rLat: 0.24, rLon: 0.78, rot: -20, woodTone: 2 },
      { name: "Hong Kong", lat: 22.28, lon: 114.16, rLat: 0.28, rLon: 0.42, rot: -15, woodTone: 4 }
    ];
    extraIslands.forEach((isl) => {
      countryItems.push({
        name: isl.name,
        woodTone: isl.woodTone,
        rings: makeSmallIsland3DRing(isl.lat, isl.lon, isl.rLat, isl.rLon, isl.rot),
        pathEl: null
      });
    });

    // 7 Continents + 4 Main Oceans geographic labels (polar labels track current meridian so they always read upright)
    const globeLabels = [
      // 7 Continents
      { id: "lbl-na", text: "NORTH AMERICA", kind: "continent", lat: 44, lon: -102 },
      { id: "lbl-sa", text: "SOUTH AMERICA", kind: "continent", lat: -14, lon: -58 },
      { id: "lbl-eu", text: "EUROPE", kind: "continent", lat: 50, lon: 15 },
      { id: "lbl-af", text: "AFRICA", kind: "continent", lat: 7, lon: 21 },
      { id: "lbl-as", text: "ASIA", kind: "continent", lat: 47, lon: 92 },
      { id: "lbl-au", text: "AUSTRALIA", kind: "continent", lat: -25, lon: 134 },
      { id: "lbl-an", text: "ANTARCTICA", kind: "continent", lat: -80, polar: true },
      // 4 Main Oceans
      { id: "lbl-atl", text: "ATLANTIC OCEAN", kind: "ocean", lat: 14, lon: -36 },
      { id: "lbl-pac-e", text: "PACIFIC OCEAN", kind: "ocean", lat: 2, lon: -122 },
      { id: "lbl-pac-w", text: "PACIFIC OCEAN", kind: "ocean", lat: 14, lon: 162 },
      { id: "lbl-ind", text: "INDIAN OCEAN", kind: "ocean", lat: -20, lon: 78 },
      { id: "lbl-arc", text: "ARCTIC OCEAN", kind: "ocean", lat: 85, polar: true }
    ].map((lbl) => {
      const vec = lbl.polar ? [0, 0, 0] : latLonToVec3(lbl.lat, lbl.lon);
      return {
        ...lbl,
        ux: vec[0],
        uy: vec[1],
        uz: vec[2],
        el: null
      };
    });

    const lakeRings = atlas.lakes ? parsePathTo3DRings(atlas.lakes, proj) : [];

    // Precompute 3D graticule curves (every 30 deg)
    const graticuleCurves = [];
    for (let lon = -180; lon < 180; lon += 30) {
      const curve = [];
      for (let lat = -80; lat <= 80; lat += 5) {
        curve.push(latLonToVec3(lat, lon));
      }
      graticuleCurves.push(curve);
    }
    [-60, -30, 0, 30, 60].forEach((lat) => {
      const curve = [];
      for (let lon = -180; lon <= 180; lon += 5) {
        curve.push(latLonToVec3(lat, lon));
      }
      graticuleCurves.push(curve);
    });

    // 2. Build initial SVG DOM structure for the 3D Globe
    const countryPathsMarkup = countryItems
      .map(
        (c, idx) =>
          `<path id="globe-country-${idx}" class="atlas-country" fill="url(#wood-grain-${c.woodTone})" d=""><title>${escapeHtml(c.name)}</title></path>`
      )
      .join("");

    const labelsMarkup = globeLabels
      .map(
        (lbl) =>
          `<text id="${lbl.id}" class="globe-label globe-label-${lbl.kind}" text-anchor="middle" dominant-baseline="central">${escapeHtml(lbl.text)}</text>`
      )
      .join("");

    svgEl.innerHTML = `
      ${buildGlobeDefsHtml()}

      <!-- Soft ambient shadow cast onto the vintage beige chart paper -->
      <ellipse id="globe-ambient-shadow" cx="${GCX + 5}" cy="${GCY + 13}" rx="${BASE_R - 2}" ry="${BASE_R - 4}" fill="rgba(22, 34, 40, 0.22)" filter="url(#globe-ambient-blur)" pointer-events="none"/>

      <!-- Delicate vintage outer meridian ring -->
      <circle id="globe-outer-ring" cx="${GCX}" cy="${GCY}" r="${BASE_R + 5.5}" fill="none" stroke="rgba(42, 58, 66, 0.22)" stroke-width="0.85" stroke-dasharray="2 4" pointer-events="none"/>

      <!-- 3D SPHERE CLIPPED CONTENT -->
      <g clip-path="url(#globe-sphere-clip)">
        <!-- Base ocean fallback color -->
        <circle id="globe-ocean-base" cx="${GCX}" cy="${GCY}" r="${BASE_R + 34}" fill="#1b7484"/>

        <!-- Sunlit turquoise ocean photograph ("images/about-turquoise-water.jpg") inside the sphere -->
        <image
          id="globe-ocean-img"
          href="images/about-turquoise-water.jpg"
          x="-200"
          y="-160"
          width="1080"
          height="1000"
          preserveAspectRatio="xMidYMid slice"
          opacity="0.95"
          pointer-events="none"
        />

        <!-- Subtle spherical graticule lines -->
        <path id="globe-graticule-path" class="atlas-graticule" d="" pointer-events="none"/>

        <!-- Shallow coastal shelf glow around wooden continents -->
        <path id="globe-shelf-path" class="atlas-shelf-inner" d="" pointer-events="none"/>

        <!-- Cast shadow of wooden continents onto the ocean sphere -->
        <g mask="url(#globe-lakes-mask)" pointer-events="none">
          <path id="globe-shadow-path" class="atlas-wood-cast" transform="translate(2.6, 3.8)" filter="url(#atlas-wood-shadow)" d=""/>
        </g>

        <!-- 3D laser-cut carved wood side-wall extrusion -->
        <g mask="url(#globe-lakes-mask)" pointer-events="none">
          <path id="globe-extrude-path" class="atlas-wood-edge" transform="translate(1.25, 1.85)" d=""/>
        </g>

        <!-- Individual carved wooden countries -->
        <g id="globe-countries-group" mask="url(#globe-lakes-mask)">
          ${countryPathsMarkup}
        </g>

        <!-- Carved Great Lakes rim -->
        <path id="globe-lakes-rim" class="atlas-lakes-rim" d="" pointer-events="none"/>

        <!-- 7 Continents & 4 Main Oceans Labels -->
        <g id="globe-labels-group" pointer-events="none">
          ${labelsMarkup}
        </g>

        <!-- 3D Spherical sunlight & curved horizon limb shading -->
        <circle id="globe-shade-circle" cx="${GCX}" cy="${GCY}" r="${BASE_R + 1}" fill="url(#globe-3d-lighting)" pointer-events="none"/>
      </g>

      <!-- Crisp rim around the 3D ocean sphere -->
      <circle id="globe-rim-circle" cx="${GCX}" cy="${GCY}" r="${BASE_R}" fill="none" stroke="rgba(26, 48, 58, 0.42)" stroke-width="1.25" pointer-events="none"/>
    `;

    countryItems.forEach((c, idx) => {
      c.pathEl = document.getElementById(`globe-country-${idx}`);
    });
    globeLabels.forEach((lbl) => {
      lbl.el = document.getElementById(lbl.id);
    });

    const clipCircleEl = document.getElementById("globe-clip-circle");
    const ambientShadowEl = document.getElementById("globe-ambient-shadow");
    const outerRingEl = document.getElementById("globe-outer-ring");
    const shadeCircleEl = document.getElementById("globe-shade-circle");
    const rimCircleEl = document.getElementById("globe-rim-circle");
    const oceanImgEl = document.getElementById("globe-ocean-img");
    const graticuleEl = document.getElementById("globe-graticule-path");
    const shelfEl = document.getElementById("globe-shelf-path");
    const shadowEl = document.getElementById("globe-shadow-path");
    const extrudeEl = document.getElementById("globe-extrude-path");
    const lakesMaskPathEl = document.getElementById("globe-lakes-mask-path");
    const lakesRimEl = document.getElementById("globe-lakes-rim");
    const patternEls = WOOD_SPECIES.map((w) => ({
      el: document.getElementById(`wood-grain-${w.id}`),
      angle: w.angle
    }));

    // 3. Prepare all 21 locations with exact 3D unit vectors
    const mappedLocations = (data.locations || []).map((loc) => {
      const isFeatured = loc.category === "featured" || Boolean(loc.postcardId);
      const vec = latLonToVec3(loc.lat, loc.lon);
      return {
        ...loc,
        isFeatured,
        ux: vec[0],
        uy: vec[1],
        uz: vec[2],
        screenX: GCX,
        screenY: GCY,
        visible: false
      };
    });

    const orderedForDom = [
      ...mappedLocations.filter((l) => !l.isFeatured),
      ...mappedLocations.filter((l) => l.isFeatured)
    ];

    const pinElements = new Map();
    pinsLayerEl.innerHTML = orderedForDom
      .map((loc) => {
        if (loc.isFeatured) {
          return `
            <button
              type="button"
              class="jn-pin jn-pin-featured"
              data-loc-id="${escapeHtml(loc.id)}"
              aria-label="${escapeHtml(loc.name)} — preview photos or jump to postcard"
              aria-expanded="false"
              aria-controls="jn-pin-album"
            >
              ${buildTeardropPinSvg(loc.id)}
            </button>
          `;
        }
        return `
          <button
            type="button"
            class="jn-pin jn-pin-additional"
            data-loc-id="${escapeHtml(loc.id)}"
            aria-label="${escapeHtml(loc.name)}"
          >
            ${buildTeardropPinSvg(loc.id)}
            <span class="jn-pin-tooltip" aria-hidden="true">${escapeHtml(loc.name)}</span>
          </button>
        `;
      })
      .join("");

    pinsLayerEl.querySelectorAll(".jn-pin").forEach((el) => {
      pinElements.set(el.getAttribute("data-loc-id"), el);
    });

    // 4. Live 3D Globe Camera State
    let rotLon = GLOBE_VIEWS.world.lon;
    let rotLat = GLOBE_VIEWS.world.lat;
    let zoom = GLOBE_VIEWS.world.zoom;

    let animFrame = null;
    let inertiaFrame = null;
    let velLon = 0;
    let velLat = 0;

    let activeLoc = null;
    let activeTooltipId = null;
    let slideIndex = 0;
    let cycleTimer = null;
    let closeDelayTimer = null;
    let isPointerInsideAlbum = false;
    let lastPointerType = "mouse";
    let suppressPinClickUntil = 0;

    function svgToStagePct(svgX, svgY) {
      const stageW = stageEl.clientWidth || VIEW_SIZE;
      const stageH = stageEl.clientHeight || VIEW_SIZE;
      const scale = Math.min(stageW / VIEW_SIZE, stageH / VIEW_SIZE);
      const offsetX = (stageW - VIEW_SIZE * scale) / 2;
      const offsetY = (stageH - VIEW_SIZE * scale) / 2;

      return {
        pctX: ((offsetX + svgX * scale) / stageW) * 100,
        pctY: ((offsetY + svgY * scale) / stageH) * 100
      };
    }

    function anchorAlbumToLocation(loc) {
      const { pctX, pctY } = svgToStagePct(loc.screenX, loc.screenY);
      albumEl.style.left = `${pctX.toFixed(2)}%`;
      albumEl.style.top = `${pctY.toFixed(2)}%`;

      albumEl.classList.toggle("place-below", pctY < 46);
      albumEl.classList.toggle("align-left", pctX < 26);
      albumEl.classList.toggle("align-right", pctX > 74);
    }

    /* Render one frame of the 3D Globe + 3D Labels + 3D Pins */
    function renderGlobeFrame() {
      const projR = BASE_R * zoom;
      const clipR = Math.min(331, BASE_R * Math.pow(zoom, 0.08));

      if (clipCircleEl) clipCircleEl.setAttribute("r", clipR.toFixed(1));
      if (shadeCircleEl) shadeCircleEl.setAttribute("r", (clipR + 0.8).toFixed(1));
      if (rimCircleEl) rimCircleEl.setAttribute("r", clipR.toFixed(1));
      if (outerRingEl) outerRingEl.setAttribute("r", (clipR + 5.5).toFixed(1));
      if (ambientShadowEl) {
        ambientShadowEl.setAttribute("rx", (clipR - 2).toFixed(1));
        ambientShadowEl.setAttribute("ry", (clipR - 4).toFixed(1));
      }

      const rLon = (rotLon * Math.PI) / 180;
      const rLat = (rotLat * Math.PI) / 180;
      const cl = Math.cos(rLon);
      const sl = Math.sin(rLon);
      const cp = Math.cos(rLat);
      const sp = Math.sin(rLat);

      // Move wood grain & ocean water subtly in sync with globe rotation so textures stick to the globe
      const grainDx = (-rotLon * 2.1) % 220;
      const grainDy = (rotLat * 2.1) % 80;
      for (let i = 0; i < patternEls.length; i++) {
        const pObj = patternEls[i];
        if (pObj.el) {
          pObj.el.setAttribute(
            "patternTransform",
            `translate(${grainDx.toFixed(1)}, ${grainDy.toFixed(1)}) rotate(${pObj.angle})`
          );
        }
      }

      if (oceanImgEl) {
        const ox = -180 + (((-rotLon % 180) + 180) % 180 - 90) * 1.3;
        const oy = -140 + clamp(rotLat * 1.2, -85, 85);
        oceanImgEl.setAttribute("x", ox.toFixed(1));
        oceanImgEl.setAttribute("y", oy.toFixed(1));
      }

      // Graticule curves
      if (graticuleEl) {
        let gd = "";
        for (let i = 0; i < graticuleCurves.length; i++) {
          gd += projectOpenCurve3D(graticuleCurves[i], cl, sl, cp, sp, projR);
        }
        graticuleEl.setAttribute("d", gd);
      }

      // Countries + combined shadow/extrude/shelf paths
      let allLandD = "";
      for (let i = 0; i < countryItems.length; i++) {
        const c = countryItems[i];
        let cd = "";
        for (let r = 0; r < c.rings.length; r++) {
          cd += projectRing3D(c.rings[r], cl, sl, cp, sp, projR);
        }
        if (c.pathEl) {
          c.pathEl.setAttribute("d", cd);
        }
        if (cd) {
          allLandD += cd;
        }
      }

      if (shelfEl) shelfEl.setAttribute("d", allLandD);
      if (shadowEl) shadowEl.setAttribute("d", allLandD);
      if (extrudeEl) extrudeEl.setAttribute("d", allLandD);

      // Lakes cutout
      let lakesD = "";
      for (let i = 0; i < lakeRings.length; i++) {
        lakesD += projectRing3D(lakeRings[i], cl, sl, cp, sp, projR);
      }
      if (lakesMaskPathEl) lakesMaskPathEl.setAttribute("d", lakesD);
      if (lakesRimEl) lakesRimEl.setAttribute("d", lakesD);

      // 3D Continent & Ocean Labels (fade smoothly near the globe's curved horizon)
      for (let i = 0; i < globeLabels.length; i++) {
        const lbl = globeLabels[i];
        if (!lbl.el) continue;

        let ux = lbl.ux;
        let uy = lbl.uy;
        let uz = lbl.uz;
        if (lbl.polar) {
          const pv = latLonToVec3(lbl.lat, rotLon);
          ux = pv[0];
          uy = pv[1];
          uz = pv[2];
        }

        const x1 = ux * cl + uy * sl;
        const y1 = -ux * sl + uy * cl;
        const vz = x1 * cp + uz * sp;
        const vx = y1;
        const vy = -x1 * sp + uz * cp;

        const sx = GCX + vx * projR;
        const sy = GCY - vy * projR;
        const dist = Math.hypot(sx - GCX, sy - GCY);

        if (vz > 0.20 && dist <= clipR - 42) {
          const fade = clamp((vz - 0.20) / 0.28, 0, 1);
          lbl.el.setAttribute("x", sx.toFixed(1));
          lbl.el.setAttribute("y", sy.toFixed(1));
          lbl.el.setAttribute("opacity", fade.toFixed(2));
          lbl.el.style.display = "";
        } else {
          lbl.el.setAttribute("opacity", "0");
          lbl.el.style.display = "none";
        }
      }

      // 3D Pins
      for (let i = 0; i < mappedLocations.length; i++) {
        const loc = mappedLocations[i];
        const el = pinElements.get(loc.id);
        if (!el) continue;

        const x1 = loc.ux * cl + loc.uy * sl;
        const y1 = -loc.ux * sl + loc.uy * cl;
        const vz = x1 * cp + loc.uz * sp;
        const vx = y1;
        const vy = -x1 * sp + loc.uz * cp;

        const sx = GCX + vx * projR;
        const sy = GCY - vy * projR;
        loc.screenX = sx;
        loc.screenY = sy;

        const distFromCenter = Math.hypot(sx - GCX, sy - GCY);
        const isVisible = vz > 0.06 && distFromCenter <= clipR - 2;
        loc.visible = isVisible;

        if (isVisible) {
          const { pctX, pctY } = svgToStagePct(sx, sy);
          el.style.left = `${pctX.toFixed(3)}%`;
          el.style.top = `${pctY.toFixed(3)}%`;
        }
        el.classList.toggle("is-out-of-view", !isVisible);
      }

      if (activeLoc) {
        if (!activeLoc.visible) {
          closeAlbum(false);
        } else {
          anchorAlbumToLocation(activeLoc);
        }
      }
    }

    function stopAnimations() {
      if (animFrame) {
        cancelAnimationFrame(animFrame);
        animFrame = null;
      }
      if (inertiaFrame) {
        cancelAnimationFrame(inertiaFrame);
        inertiaFrame = null;
      }
      velLon = 0;
      velLat = 0;
    }

    function animateGlobeTo(targetLon, targetLat, targetZoom) {
      stopAnimations();
      if (prefersReducedMotion()) {
        rotLon = wrapLon(targetLon);
        rotLat = clamp(targetLat, -68, 68);
        zoom = clamp(targetZoom, 0.92, 2.5);
        renderGlobeFrame();
        return;
      }

      const startLon = rotLon;
      const dLon = shortestLonDelta(startLon, targetLon);
      const startLat = rotLat;
      const dLat = clamp(targetLat, -68, 68) - startLat;
      const startZoom = zoom;
      const dZoom = clamp(targetZoom, 0.92, 2.5) - startZoom;

      const startTime = performance.now();
      const duration = 640;

      function step(now) {
        const t = Math.min(1, (now - startTime) / duration);
        const ease = 1 - Math.pow(1 - t, 3);
        rotLon = wrapLon(startLon + dLon * ease);
        rotLat = clamp(startLat + dLat * ease, -68, 68);
        zoom = startZoom + dZoom * ease;
        renderGlobeFrame();
        if (t < 1) {
          animFrame = requestAnimationFrame(step);
        } else {
          animFrame = null;
        }
      }
      animFrame = requestAnimationFrame(step);
    }

    function startInertiaGlide() {
      if (prefersReducedMotion()) return;
      if (Math.hypot(velLon, velLat) < 0.08) return;

      function glide() {
        velLon *= 0.92;
        velLat *= 0.92;
        rotLon = wrapLon(rotLon + velLon);
        rotLat = clamp(rotLat + velLat, -68, 68);
        renderGlobeFrame();
        if (Math.hypot(velLon, velLat) >= 0.05) {
          inertiaFrame = requestAnimationFrame(glide);
        } else {
          inertiaFrame = null;
        }
      }
      inertiaFrame = requestAnimationFrame(glide);
    }

    // 5. Hover Photo Carousel Logic (Featured Destinations Only)
    function stopCarouselTimer() {
      if (cycleTimer) {
        clearInterval(cycleTimer);
        cycleTimer = null;
      }
    }

    function startCarouselTimer() {
      stopCarouselTimer();
      if (prefersReducedMotion()) return;
      if (!activeLoc || !activeLoc.photos || activeLoc.photos.length <= 1) return;

      cycleTimer = window.setInterval(() => {
        if (!activeLoc) return;
        setSlide((slideIndex + 1) % activeLoc.photos.length);
      }, CAROUSEL_INTERVAL_MS);
    }

    function setSlide(idx) {
      if (!activeLoc || !activeLoc.photos || !activeLoc.photos.length) return;
      slideIndex = ((idx % activeLoc.photos.length) + activeLoc.photos.length) % activeLoc.photos.length;

      const slides = albumEl.querySelectorAll(".jn-album-slide");
      const dots = albumEl.querySelectorAll(".jn-album-dot");

      slides.forEach((el, i) => el.classList.toggle("is-current", i === slideIndex));
      dots.forEach((el, i) => {
        el.classList.toggle("is-current", i === slideIndex);
        el.setAttribute("aria-pressed", i === slideIndex ? "true" : "false");
      });
    }

    function renderSlideContent(ph, fallbackName) {
      if (ph && ph.placeholder) {
        return `
          <div class="jn-album-placeholder">
            <span class="jn-album-placeholder-title">${escapeHtml(ph.label || fallbackName)}</span>
            <span class="jn-album-placeholder-hint">${escapeHtml(ph.hint || "Add photo in journal-data.js")}</span>
          </div>
        `;
      }
      return `<img src="${escapeHtml(ph.src)}" alt="${escapeHtml(ph.alt || fallbackName)}"${ph.position ? ` style="object-position: ${escapeHtml(ph.position)};"` : ""} />`;
    }

    function clearVisitedTooltips() {
      activeTooltipId = null;
      pinElements.forEach((el) => el.classList.remove("show-tooltip"));
    }

    function openAlbumFor(loc) {
      if (!loc || !loc.isFeatured || !loc.visible) return;
      clearVisitedTooltips();
      clearTimeout(closeDelayTimer);

      const isSame = activeLoc && activeLoc.id === loc.id && albumEl.classList.contains("is-open");
      activeLoc = loc;

      pinElements.forEach((btn, id) => {
        const active = id === loc.id;
        btn.classList.toggle("is-active", active);
        if (btn.classList.contains("jn-pin-featured")) {
          btn.setAttribute("aria-expanded", active ? "true" : "false");
        }
      });

      if (!isSame) {
        slideIndex = 0;
        const photos = loc.photos || [];

        const slidesHtml = photos
          .map(
            (ph, i) => `
              <div class="jn-album-slide ${i === 0 ? "is-current" : ""}">
                ${renderSlideContent(ph, loc.name)}
              </div>
            `
          )
          .join("");

        const dotsHtml =
          photos.length > 1
            ? photos
                .map(
                  (_, i) => `
                    <button
                      type="button"
                      class="jn-album-dot ${i === 0 ? "is-current" : ""}"
                      data-slide-idx="${i}"
                      aria-label="Photo ${i + 1} of ${photos.length}"
                      aria-pressed="${i === 0 ? "true" : "false"}"
                    ></button>
                  `
                )
                .join("")
            : "";

        albumEl.innerHTML = `
          <div class="jn-album-header">
            <h3 class="jn-album-place">${escapeHtml(loc.name)}</h3>
            <button type="button" class="jn-album-close" aria-label="Close preview">×</button>
          </div>

          <div class="jn-album-viewport">
            ${slidesHtml}
          </div>

          <div class="jn-album-footer">
            <div class="jn-album-dots" role="group" aria-label="Photographs">
              ${dotsHtml}
            </div>
            <button type="button" class="jn-album-jump" data-jump-postcard="${escapeHtml(loc.postcardId)}">
              Postcard ↓
            </button>
          </div>
        `;
      }

      anchorAlbumToLocation(loc);
      albumEl.classList.add("is-open");
      albumEl.setAttribute("aria-hidden", "false");
      startCarouselTimer();
    }

    function closeAlbum(returnFocusToPin) {
      stopCarouselTimer();
      clearTimeout(closeDelayTimer);
      const prevLoc = activeLoc;
      activeLoc = null;
      isPointerInsideAlbum = false;

      albumEl.classList.remove("is-open");
      albumEl.setAttribute("aria-hidden", "true");

      pinElements.forEach((btn) => {
        btn.classList.remove("is-active");
        if (btn.classList.contains("jn-pin-featured")) {
          btn.setAttribute("aria-expanded", "false");
        }
      });

      if (returnFocusToPin && prevLoc && pinElements.has(prevLoc.id)) {
        pinElements.get(prevLoc.id).focus();
      }
    }

    function scheduleCloseAlbum() {
      clearTimeout(closeDelayTimer);
      closeDelayTimer = window.setTimeout(() => {
        if (!isPointerInsideAlbum) {
          closeAlbum(false);
        }
      }, 220);
    }

    // 6. Drag-to-Spin Globe Interaction (Mouse & Touch)
    const regionBtns = document.querySelectorAll("[data-atlas-region]");
    function setActiveRegionBtn(regionName) {
      regionBtns.forEach((b) => {
        b.classList.toggle("is-active", b.getAttribute("data-atlas-region") === regionName);
      });
    }

    let dragState = null;
    stageEl.addEventListener("pointerdown", (e) => {
      lastPointerType = e.pointerType || "mouse";
      if (e.target.closest("#jn-pin-album")) return;

      stopAnimations();
      dragState = {
        pointerId: e.pointerId,
        startX: e.clientX,
        startY: e.clientY,
        lastX: e.clientX,
        lastY: e.clientY,
        moved: false
      };
    });

    window.addEventListener("pointermove", (e) => {
      if (!dragState || e.pointerId !== dragState.pointerId) return;
      const totalMove = Math.hypot(e.clientX - dragState.startX, e.clientY - dragState.startY);
      if (totalMove > 5 && !dragState.moved) {
        dragState.moved = true;
        stageEl.classList.add("is-panning");
        setActiveRegionBtn("");
        closeAlbum(false);
        clearVisitedTooltips();
      }
      if (!dragState.moved) return;

      const dx = e.clientX - dragState.lastX;
      const dy = e.clientY - dragState.lastY;
      dragState.lastX = e.clientX;
      dragState.lastY = e.clientY;

      const stageSize = stageEl.clientWidth || 540;
      const degPerPx = 155 / (stageSize * zoom);

      const dLon = -dx * degPerPx;
      const dLat = dy * degPerPx;

      velLon = dLon * 0.65;
      velLat = dLat * 0.65;

      rotLon = wrapLon(rotLon + dLon);
      rotLat = clamp(rotLat + dLat, -68, 68);
      renderGlobeFrame();
    });

    function endGlobeDrag(e) {
      if (!dragState || e.pointerId !== dragState.pointerId) return;
      const wasDragged = dragState.moved;
      dragState = null;
      stageEl.classList.remove("is-panning");
      if (wasDragged) {
        suppressPinClickUntil = performance.now() + 140;
        startInertiaGlide();
      }
    }

    window.addEventListener("pointerup", endGlobeDrag);
    window.addEventListener("pointercancel", endGlobeDrag);

    // 7. Pin Hover, Tap & Postcard Jump Listeners
    mappedLocations.forEach((loc) => {
      const btn = pinElements.get(loc.id);
      if (!btn) return;

      if (loc.isFeatured) {
        btn.addEventListener("pointerenter", (e) => {
          if (e.pointerType === "touch" || dragState) return;
          openAlbumFor(loc);
        });

        btn.addEventListener("pointerleave", (e) => {
          if (e.pointerType === "touch") return;
          scheduleCloseAlbum();
        });

        btn.addEventListener("focus", () => {
          openAlbumFor(loc);
        });

        btn.addEventListener("click", (e) => {
          e.stopPropagation();
          if (performance.now() < suppressPinClickUntil) return;
          if (lastPointerType === "touch") {
            if (!activeLoc || activeLoc.id !== loc.id || !albumEl.classList.contains("is-open")) {
              openAlbumFor(loc);
            } else {
              closeAlbum(false);
              scrollToPostcard(loc.postcardId);
            }
          } else {
            scrollToPostcard(loc.postcardId);
          }
        });
      } else {
        btn.addEventListener("click", (e) => {
          e.stopPropagation();
          if (performance.now() < suppressPinClickUntil) return;
          if (lastPointerType === "touch") {
            const nextShow = activeTooltipId !== loc.id;
            clearVisitedTooltips();
            closeAlbum(false);
            if (nextShow) {
              activeTooltipId = loc.id;
              btn.classList.add("show-tooltip");
            }
          }
        });
      }
    });

    albumEl.addEventListener("pointerenter", (e) => {
      if (e.pointerType === "touch") return;
      clearTimeout(closeDelayTimer);
      isPointerInsideAlbum = true;
    });

    albumEl.addEventListener("pointerleave", (e) => {
      if (e.pointerType === "touch") return;
      isPointerInsideAlbum = false;
      scheduleCloseAlbum();
    });

    albumEl.addEventListener("click", (e) => {
      e.stopPropagation();
      if (e.target.closest(".jn-album-close")) {
        closeAlbum(true);
        return;
      }

      const dotBtn = e.target.closest("[data-slide-idx]");
      if (dotBtn) {
        setSlide(Number(dotBtn.getAttribute("data-slide-idx")));
        startCarouselTimer();
        return;
      }

      const jumpBtn = e.target.closest("[data-jump-postcard]");
      if (jumpBtn) {
        const targetId = jumpBtn.getAttribute("data-jump-postcard");
        closeAlbum(false);
        scrollToPostcard(targetId);
      }
    });

    document.addEventListener("click", (e) => {
      if (activeTooltipId && !e.target.closest(".jn-pin-additional")) {
        clearVisitedTooltips();
      }
      if (!albumEl.classList.contains("is-open")) return;
      if (!e.target.closest("#jn-pin-album") && !e.target.closest(".jn-pin-featured")) {
        closeAlbum(false);
      }
    });

    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") {
        clearVisitedTooltips();
        if (albumEl.classList.contains("is-open")) {
          closeAlbum(true);
        }
      }
    });

    // 8. Region Preset Spins & Zoom Buttons
    regionBtns.forEach((btn) => {
      btn.addEventListener("click", () => {
        const key = btn.getAttribute("data-atlas-region");
        const target = GLOBE_VIEWS[key] || GLOBE_VIEWS.world;
        setActiveRegionBtn(key);
        closeAlbum(false);
        animateGlobeTo(target.lon, target.lat, target.zoom);
      });
    });

    document.querySelectorAll("[data-atlas-zoom]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const dir = btn.getAttribute("data-atlas-zoom");
        const factor = dir === "in" ? 1.28 : 0.78;
        const nextZoom = clamp(zoom * factor, 0.95, 2.45);
        setActiveRegionBtn("");
        animateGlobeTo(rotLon, rotLat, nextZoom);
      });
    });

    if (typeof ResizeObserver !== "undefined") {
      const ro = new ResizeObserver(() => renderGlobeFrame());
      ro.observe(stageEl);
    } else {
      window.addEventListener("resize", renderGlobeFrame);
    }

    renderGlobeFrame();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initJournalPage);
  } else {
    initJournalPage();
  }
})();
