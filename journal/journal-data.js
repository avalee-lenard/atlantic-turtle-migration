/* ==========================================================================
   AVALEE OFFSHORE — JOURNAL & ATLAS CONFIGURATION (journal/journal-data.js)
   ==========================================================================
   HOW TO ADD BLOG POST LINKS TO A POSTCARD:
   1. Create your post `.qmd` file inside `journal/entries/` (for example,
      copy `journal/entry-template.qmd` to `journal/entries/crossing.qmd`).
   2. Find that destination inside `postcards` below and add an object to its
      `entries` array with a short one-word button label and `.html` link:
        entries: [
          { title: "Crossing", href: "journal/entries/crossing.html" }
        ]
   3. Render the site (`quarto render`).

   HOW TO ADD MORE POSTCARDS (PAGINATION AUTOMATICALLY EXPANDS PAST 6):
   - Add a new object to `postcards` below. Every 6 postcards form a 3x2 page,
     and the gallery arrows underneath automatically activate when >6 exist.
   ========================================================================== */

window.JOURNAL_DATA = {

  /* ------------------------------------------------------------------------
     1. WORLD ATLAS PINS (EXACT GEOGRAPHIC LAT/LON — NO OFFSETS)
        - 6 Featured Destinations (`category: "featured"`): prominent copper
          teardrop pins, ~2s auto-rotating hover photo carousel, click scrolls
          directly to the matching postcard below.
        - 15 Additional Destinations (`category: "additional"`): clean antique-brass
          teardrop pins at exact locations, no carousels or postcard links.
     ------------------------------------------------------------------------ */
  locations: [
    /* ================= A. SIX FEATURED DESTINATIONS ================= */
    {
      id: "florida",
      name: "Florida",
      category: "featured",
      lat: 28.48,
      lon: -81.58,
      postcardId: "postcard-florida",
      photos: [
        {
          src: "images/IMG_5768.jpg",
          position: "50% 60%",
          alt: "Golden sunset glowing between windswept palms along the pier over teal Florida water"
        },
        {
          src: "images/IMG_5890.jpg",
          position: "50% 62%",
          alt: "Looking forward from the cockpit beneath white sails under a bright sunburst on open teal water"
        },
        {
          src: "images/IMG_5914.jpg",
          position: "50% 50%",
          alt: "Smiling on the sailboat foredeck underway across clear blue-green water"
        },
        {
          src: "images/3818B606-F9A3-4527-8441-D02BCCA0B696.jpg",
          position: "50% 56%",
          alt: "Holding a sea star gently over crystal-clear shallow coastal water"
        }
      ]
    },

    {
      id: "great-loop",
      name: "Great American Loop",
      category: "featured",
      lat: 42.33,
      lon: -83.05,
      postcardId: "postcard-great-loop",
      photos: [
        {
          src: "images/horizon-expedition.jpg",
          alt: "Bow view underway across sunlit coastal water toward distant headlands"
        },
        {
          placeholder: true,
          label: "Great American Loop · Photo 2",
          hint: "Swap in journal/journal-data.js"
        },
        {
          placeholder: true,
          label: "Great American Loop · Photo 3",
          hint: "Swap in journal/journal-data.js"
        }
      ]
    },

    {
      id: "japan",
      name: "Japan",
      category: "featured",
      lat: 35.68,
      lon: 139.69,
      postcardId: "postcard-japan",
      photos: [
        {
          src: "images/coastal-peaks.jpg",
          alt: "Green coastal cliffs rising above deep blue Pacific water"
        },
        {
          placeholder: true,
          label: "Japan · Photo 2",
          hint: "Swap in journal/journal-data.js"
        },
        {
          placeholder: true,
          label: "Japan · Photo 3",
          hint: "Swap in journal/journal-data.js"
        }
      ]
    },

    {
      id: "australia",
      name: "Australia",
      category: "featured",
      lat: -33.87,
      lon: 151.21,
      postcardId: "postcard-australia",
      photos: [
        {
          src: "images/about-turquoise-water.jpg",
          alt: "Clear turquoise reef and sandbank water seen from above"
        },
        {
          placeholder: true,
          label: "Australia · Photo 2",
          hint: "Swap in journal/journal-data.js"
        },
        {
          placeholder: true,
          label: "Australia · Photo 3",
          hint: "Swap in journal/journal-data.js"
        }
      ]
    },

    {
      id: "big-bend",
      name: "Big Bend",
      category: "featured",
      lat: 29.25,
      lon: -103.25,
      postcardId: "postcard-big-bend",
      photos: [
        {
          src: "images/IMG_2068.jpg",
          position: "50% 96%",
          alt: "Soaking in the riverside stone hot springs beside the Rio Grande in Big Bend"
        },
        {
          src: "images/IMG_1522.jpg",
          position: "50% 56%",
          alt: "Sunlit adobe wall and desert mountains under a deep blue West Texas sky"
        },
        {
          src: "images/IMG_1532.jpg",
          position: "50% 68%",
          alt: "Big Bend National Park entrance sign with Chihuahuan Desert mountains in the background"
        }
      ]
    },

    {
      id: "bahamas",
      name: "Bahamas",
      category: "featured",
      lat: 26.53,
      lon: -78.70,
      postcardId: "postcard-bahamas",
      photos: [
        {
          src: "images/IMG_2631.JPEG",
          position: "50% 50%",
          alt: "Snorkeling together in bright mint-turquoise Bahamas water"
        },
        {
          src: "images/IMG_2164.jpg",
          position: "50% 55%",
          alt: "Running through clear turquoise surf onto white sand framed by weathered pier pilings"
        },
        {
          src: "images/IMG_2017.jpg",
          position: "50% 42%",
          alt: "Riding an inflatable tender across clear turquoise harbor water in the Bahamas"
        },
        {
          src: "images/IMG_2007.jpg",
          position: "50% 38%",
          alt: "Stepping across sunlit coastal rocks beside vivid turquoise Bahamas water"
        }
      ]
    },

    /* ================= B. FIFTEEN ADDITIONAL DESTINATIONS ================= */
    { id: "thailand", name: "Thailand", category: "additional", lat: 13.76, lon: 100.50 },
    { id: "aruba", name: "Aruba", category: "additional", lat: 12.52, lon: -69.97 },
    { id: "boquillas", name: "Boquillas, Mexico", category: "additional", lat: 29.19, lon: -102.94 },
    { id: "key-west", name: "Key West, Florida", category: "additional", lat: 24.56, lon: -81.78 },
    { id: "new-braunfels", name: "New Braunfels, Texas", category: "additional", lat: 29.70, lon: -98.12 },
    { id: "sarasota", name: "Sarasota, Florida", category: "additional", lat: 27.34, lon: -82.53 },
    { id: "miami", name: "Miami, Florida", category: "additional", lat: 25.76, lon: -80.19 },
    { id: "vietnam", name: "Vietnam", category: "additional", lat: 16.05, lon: 108.20 },
    { id: "hong-kong", name: "Hong Kong", category: "additional", lat: 22.32, lon: 114.17 },
    { id: "taiwan", name: "Taiwan", category: "additional", lat: 23.70, lon: 120.96 },
    { id: "south-korea", name: "South Korea", category: "additional", lat: 37.57, lon: 126.98 },
    { id: "canberra", name: "Canberra, Australia", category: "additional", lat: -35.28, lon: 149.13 },
    { id: "great-barrier-reef", name: "Great Barrier Reef, Australia", category: "additional", lat: -18.29, lon: 147.70 },
    { id: "okinawa", name: "Okinawa, Japan", category: "additional", lat: 26.33, lon: 127.80 },
    { id: "philippines", name: "Philippines", category: "additional", lat: 14.60, lon: 120.98 }
  ],

  /* ------------------------------------------------------------------------
     2. SIX POSTCARDS (3 ACROSS x 2 DOWN PER PAGE)
     Exact order:
       1. Florida
       2. Great American Loop
       3. Japan
       4. Australia
       5. Big Bend
       6. Bahamas
     ------------------------------------------------------------------------ */
  postcards: [
    {
      id: "postcard-florida",
      title: "Florida",
      location: "Key West, Florida",
      coordinates: "24°33'N · 81°47'W",
      frontImage: "images/IMG_5768.jpg",
      frontPosition: "50% 62%",
      frontAlt: "Golden sunset glowing between windswept palms along the pier over teal Florida water",
      stampKey: "florida-cove",
      entries: [
        {
          title: "Key West",
          href: "journal/entries/florida-keys-field-notes.html"
        }
      ]
    },

    {
      id: "postcard-great-loop",
      title: "Great American Loop",
      location: "Eastern U.S. & Great Lakes",
      coordinates: "42°18'N · 83°30'W",
      frontImage: "images/horizon-expedition.jpg",
      frontAlt: "Cruising across sunlit water toward distant coastal hills",
      stampKey: "waterway-fish",
      entries: [
        {
          title: "Passage",
          href: "journal/entries/great-loop-waterway-log.html"
        }
      ]
    },

    {
      id: "postcard-japan",
      title: "Japan",
      location: "Japan",
      coordinates: "35°41'N · 139°41'E",
      frontImage: "images/coastal-peaks.jpg",
      frontAlt: "Lush green coastal cliffs meeting deep blue ocean water",
      stampKey: "cobalt-murex",
      entries: []
    },

    {
      id: "postcard-australia",
      title: "Australia",
      location: "Australia",
      coordinates: "33°52'S · 151°13'E",
      frontImage: "images/about-turquoise-water.jpg",
      frontAlt: "Bright turquoise reef water over shallow white sand",
      stampKey: "reef-turtle",
      entries: []
    },

    {
      id: "postcard-big-bend",
      title: "Big Bend",
      location: "Big Bend, Texas",
      coordinates: "29°15'N · 103°15'W",
      frontImage: "images/IMG_1532.jpg",
      frontPosition: "50% 64%",
      frontAlt: "Big Bend National Park stone entrance sign with Chihuahuan Desert mountains under a clear blue sky",
      stampKey: "canyon-peaks",
      entries: [
        {
          title: "Desert",
          href: "journal/entries/big-bend-desert-notes.html"
        }
      ]
    },

    {
      id: "postcard-bahamas",
      title: "Bahamas",
      location: "Freeport, Bahamas",
      coordinates: "26°32'N · 78°42'W",
      frontImage: "images/IMG_2164.jpg",
      frontPosition: "50% 55%",
      frontAlt: "Running through clear turquoise surf onto white sand framed by weathered wooden pier pilings in the Bahamas",
      stampKey: "triton-shell",
      entries: [
        {
          title: "Freeport",
          href: "journal/entries/bahamas-clear-water-dispatch.html"
        }
      ]
    }
  ],

  /* ------------------------------------------------------------------------
     3. COLORFUL NATURALIST & COASTAL STAMPS (INSPIRED BY IMG_7134)
     - Crisp white perforated sticker border (`#ffffff`), black words & numbers
     - Full-color shaded marine & landscape artwork inside (`viewBox="0 0 88 108"`)
     ------------------------------------------------------------------------ */
  stamps: {
    "florida-cove": {
      topLabel: "FLORIDA",
      bottomLeft: "USA",
      denom: "25¢",
      svg: `
        <rect x="6" y="16" width="76" height="74" fill="#f5e6cc"/>
        <circle cx="58" cy="40" r="13" fill="#f2b880" opacity="0.85"/>
        <path d="M6,56 L82,56 L82,90 L6,90 Z" fill="#6d9ba6"/>
        <path d="M6,68 Q34,63 62,74 L82,82 L82,90 L6,90 Z" fill="#e6cfa8"/>
        <path d="M12,62 Q38,59 74,64" fill="none" stroke="#eef6f7" stroke-width="1.4"/>
        <path d="M18,70 Q42,67 68,72" fill="none" stroke="#eef6f7" stroke-width="1.1"/>
        <!-- Coastal palm silhouette in deep sea-pine & olive -->
        <path d="M24,86 Q27,61 35,36" fill="none" stroke="#3c4f3d" stroke-width="3.2" stroke-linecap="round"/>
        <path d="M35,36 Q21,30 13,38" fill="none" stroke="#2f5241" stroke-width="2.3" stroke-linecap="round"/>
        <path d="M35,36 Q23,23 16,26" fill="none" stroke="#3f684c" stroke-width="2.1" stroke-linecap="round"/>
        <path d="M35,36 Q39,22 50,25" fill="none" stroke="#3f684c" stroke-width="2.2" stroke-linecap="round"/>
        <path d="M35,36 Q48,30 54,39" fill="none" stroke="#2f5241" stroke-width="2.1" stroke-linecap="round"/>
        <path d="M35,36 Q42,40 46,48" fill="none" stroke="#4d7553" stroke-width="1.8" stroke-linecap="round"/>
        <!-- Tiny horizon sloop -->
        <polygon points="64,55 64,45 70,54" fill="#faf6ee"/>
        <line x1="61" y1="55.5" x2="71" y2="55.5" stroke="#233138" stroke-width="1.3"/>
      `
    },

    "waterway-fish": {
      topLabel: "WATERWAYS",
      bottomLeft: "USA",
      denom: "22¢",
      svg: `
        <rect x="6" y="16" width="76" height="74" fill="#d9e5ea"/>
        <rect x="6" y="54" width="76" height="36" fill="#9ab6b0"/>
        <path d="M6,54 Q28,50 48,55 T82,53" fill="none" stroke="#eef5f6" stroke-width="1.3"/>
        <!-- Naturalist river pike / gamefish inspired by 22 USA stamp -->
        <path d="M14,52 Q32,40 58,45 Q68,47 75,43 L71,52 L75,60 Q67,56 58,58 Q32,63 14,52 Z" fill="#5e7a52" stroke="#223026" stroke-width="1"/>
        <path d="M18,53 Q35,58 57,55 Q63,54 68,52" fill="#dfe6cf" opacity="0.88"/>
        <polygon points="46,43 54,37 56,44" fill="#7c6340"/>
        <polygon points="47,59 55,65 57,58" fill="#7c6340"/>
        <polygon points="28,57 33,63 36,58" fill="#8b6f47"/>
        <circle cx="22" cy="50.5" r="1.6" fill="#111111"/>
        <circle cx="22.4" cy="50.1" r="0.5" fill="#ffffff"/>
      `
    },

    "cobalt-murex": {
      topLabel: "NIPPON",
      bottomLeft: "POST",
      denom: "80¥",
      svg: `
        <rect x="6" y="16" width="76" height="74" fill="#f4f1ea"/>
        <!-- Cobalt-blue Murex shell naturalist illustration inspired by IMG_7134 -->
        <path d="M44,21 L49,30 L57,28 L53,36 L65,38 L57,45 L67,51 L56,56 L62,64 L51,65 L47,85 L42,85 L40,67 L30,66 L35,58 L24,52 L34,46 L26,38 L37,37 L34,29 L41,31 Z" fill="#2c5697" stroke="#183463" stroke-width="1.2" stroke-linejoin="round"/>
        <ellipse cx="45" cy="51" rx="9.5" ry="14" fill="#5c84bf"/>
        <ellipse cx="46" cy="53" rx="5.5" ry="9.5" fill="#dce6f5"/>
        <path d="M36,41 Q45,37 54,41 M35,48 Q45,44 55,48 M37,62 Q45,59 52,62" fill="none" stroke="#183463" stroke-width="1.1"/>
        <line x1="44.5" y1="24" x2="44.5" y2="37" stroke="#dce6f5" stroke-width="1.1"/>
      `
    },

    "reef-turtle": {
      topLabel: "AUSTRALIA",
      bottomLeft: "REEF",
      denom: "45c",
      svg: `
        <rect x="6" y="16" width="76" height="74" fill="#4f93a8"/>
        <path d="M6,68 Q26,62 44,72 T82,66 L82,90 L6,90 Z" fill="#3a7589"/>
        <!-- Coral & golden reef fish accents -->
        <circle cx="20" cy="76" r="6" fill="#598b6e" opacity="0.85"/>
        <circle cx="28" cy="81" r="5" fill="#c96f5b" opacity="0.8"/>
        <ellipse cx="66" cy="34" rx="4.5" ry="2.3" fill="#e8b44c"/>
        <polygon points="70,34 74,31.5 74,36.5" fill="#e8b44c"/>
        <!-- Painted sea turtle inspired by Australia 45c stamp -->
        <path d="M34,43 Q19,35 16,47 Q24,50 33,48 Z" fill="#6f8256" stroke="#233329" stroke-width="1"/>
        <path d="M54,43 Q69,35 72,47 Q64,50 55,48 Z" fill="#6f8256" stroke="#233329" stroke-width="1"/>
        <path d="M36,66 Q29,74 33,77 Q38,75 40,68 Z" fill="#6f8256" stroke="#233329" stroke-width="0.9"/>
        <path d="M52,66 Q59,74 55,77 Q50,75 48,68 Z" fill="#6f8256" stroke="#233329" stroke-width="0.9"/>
        <path d="M40,34 Q44,24 48,34 Z" fill="#7d9162" stroke="#233329" stroke-width="1"/>
        <ellipse cx="44" cy="52" rx="13" ry="16.5" fill="#8b6b47" stroke="#233329" stroke-width="1.2"/>
        <ellipse cx="44" cy="52" rx="9.5" ry="12.5" fill="#a88459" stroke="#3b2c1d" stroke-width="0.8"/>
        <line x1="44" y1="39.5" x2="44" y2="64.5" stroke="#3b2c1d" stroke-width="0.9"/>
        <line x1="35" y1="47" x2="53" y2="47" stroke="#3b2c1d" stroke-width="0.9"/>
        <line x1="35" y1="56.5" x2="53" y2="56.5" stroke="#3b2c1d" stroke-width="0.9"/>
      `
    },

    "canyon-peaks": {
      topLabel: "BIG BEND",
      bottomLeft: "USA",
      denom: "32¢",
      svg: `
        <rect x="6" y="16" width="76" height="74" fill="#f4dfd3"/>
        <circle cx="60" cy="34" r="9.5" fill="#e89a67" opacity="0.85"/>
        <!-- Terracotta & rose-red Chisos mountain ridges inspired by Hawaii pink stamp -->
        <polygon points="6,72 24,46 39,57 56,39 74,54 82,49 82,90 6,90" fill="#c96a56"/>
        <polygon points="6,78 29,59 48,68 67,53 82,65 82,90 6,90" fill="#9c4738"/>
        <!-- Rio Grande bend ribbon -->
        <path d="M6,83 Q34,74 52,82 T82,79 L82,90 L6,90 Z" fill="#587b6b"/>
        <path d="M16,85 Q38,78 56,85 T80,83" fill="none" stroke="#e9eff0" stroke-width="1.4"/>
      `
    },

    "triton-shell": {
      topLabel: "BAHAMAS",
      bottomLeft: "POST",
      denom: "12¢",
      svg: `
        <rect x="6" y="16" width="76" height="74" fill="#f3f6f8"/>
        <!-- Terracotta & warm amber Triton conch shell inspired by Monaco 0,12 stamp -->
        <g transform="rotate(-24 44 53)">
          <path d="M44,20 L50,33 L55,46 Q62,58 55,73 L46,86 L40,74 Q30,63 34,48 L39,33 Z" fill="#d47a49" stroke="#5e2c16" stroke-width="1.2" stroke-linejoin="round"/>
          <ellipse cx="48" cy="62" rx="7.5" ry="13.5" fill="#8b423b" stroke="#5e2c16" stroke-width="1"/>
          <ellipse cx="49" cy="63" rx="4.5" ry="9.5" fill="#f0cbb8"/>
          <path d="M39,34 Q44,31 49,34 M36,42 Q44,38 53,42 M34,50 Q43,46 52,50" fill="none" stroke="#6e3419" stroke-width="1.15"/>
          <path d="M41,27 L47,27" stroke="#6e3419" stroke-width="1.1"/>
        </g>
      `
    }
  }
};
