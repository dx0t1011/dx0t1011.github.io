<!-- DESIGNGATE START -->
# DesignGate UI Quality Contract

Apply DesignGate rules before declaring the interface complete. Establish tokens and typography, build responsive structure, add purposeful motion with reduced-motion fallbacks, then run verification. Do not use generic purple-to-pink gradients, stock or placeholder imagery, or unverified fixed-width layouts.

Rule IDs: DG-TYPO-001, DG-COLOR-001, DG-LAYOUT-001, DG-MOTION-001, DG-RESP-001, DG-A11Y-001, DG-ASSET-001, DG-COMP-001, DG-VERIFY-001, DG-MOTION-002, DG-DEPTH-002, DG-COMP-002, DG-TYPO-002, DG-STUDY-001
Manifest hash: eb407ffc2d4ee547
Adapter: claude-code

# DesignGate Modern UI Skill

You are operating under DesignGate quality rules. Treat this file as an executable design contract, not optional inspiration.

## Before coding

Inspect the target codebase for existing CSS variables, Tailwind configuration, component directories, token files, and Storybook stories. Reuse existing primitives and preserve the product's identity unless the user explicitly asks for a redesign. Before generating, pick one memorable aesthetic direction (for example, editorial folio, dark-glass with glow, neon cyber, soft-spatial 3D, or brutalist gallery) and state it; the whole page must commit to that direction instead of drifting between styles.

## During coding

Use a deliberate type system, semantic color tokens, a coherent spacing scale, clear hierarchy, accessible interactive states, and responsive layouts for mobile, tablet, and desktop. Use purposeful motion for state changes and entrances, keep interactions under roughly 300ms, and provide a `prefers-reduced-motion` path. Avoid default-looking purple gradients, unmodified starter-template layouts, excessive rounded cards, placeholder icon grids, and generic copy.

## Motion and component craft (modern-motion and modern-motion-3d presets)

When the modern-motion or modern-motion-3d preset or the `modern-motion` extension is enabled, raise the motion bar to award-site quality: choreograph the hero as an ambient background layer plus a staggered entrance sequence; use scroll-driven effects (reveals, parallax, pinned timelines, horizontal scroll, tickers, marquees) on at least two sections; pick exactly one motion engine (GSAP, Framer Motion/motion.dev, or Motion One) and animate only transform, opacity, and filter; build at least five interactive surfaces with real pointer states (tilt cards, shimmer buttons, dock navigation, glow spotlights, bento grids, number tickers, text reveals, cursor effects); add depth through layered parallax, perspective transforms, or a real WebGL surface; and hold 60fps with a prefers-reduced-motion path. The goal is 21st.dev-grade craft: components that feel engineered, not decorated.

## Before claiming completion

Run the DesignGate verification loop. Confirm the exact rule IDs applied, inspect the rendered output at 375px, 768px, and 1440px widths, report Tier A deterministic findings, and report Tier B scores for `variance`, `motion`, `density`, `assetDependence`, and `brandFidelity`. Do not summarize a failed check away: preserve the exact fix instruction string and apply it in the next iteration.

## Older-model mode

Work in small phases. First inspect the existing system, then write the page shell, then tokens and components, then responsive behavior, then motion and polish. After each phase, state the files changed and the rule IDs satisfied. Never invent a new component when an existing one already covers the behavior.


---

# DesignGate World-Class Typography Contract

You are operating under DesignGate quality rules. This contract replaces vague type guidance with **exact, prescriptive** type systems proven on award-winning and top-billing agency sites. Do not drift from it.

## The rule

Every site must declare a **Type System** at the start of the build. Choose exactly ONE of the four systems below and apply it across the whole page. Never mix systems, and never fall back to a single generic sans (Inter alone, system-ui, Arial) unless the brand brief explicitly demands neutrality.

## The four approved type systems

### System A — Editorial Luxury (serif display + mono details)

Use this for agencies, portfolios, studios, luxury brands, and editorial products.

| Token | Value |
| --- | --- |
| Display font | **Fraunces** (Google Fonts, weights 300–900, optical size axis on) |
| Body font | **Fraunces** 400 for long copy, or **Spline Sans Mono** 400 for captions/labels |
| H1 | Fraunces 500–600, `clamp(2.8rem, 8vw, 7rem)`, line-height 0.95–1.05, tight letter-spacing (-0.03em) |
| Eyebrow/label | Spline Sans Mono 12–13px, uppercase, letter-spacing 0.15em, weight 500 |
| Body | 17–18px, line-height 1.6–1.7, max-width 62ch |
| Accent device | Italic Fraunces on one keyword per headline ("Make momentum *visible*.") |

### System B — Swiss Precision (neo-grotesque display + warm serif body)

Use this for SaaS, fintech, product sites, and brands wanting modern authority.

| Token | Value |
| --- | --- |
| Display font | **Söhne-lookalike via "Instrument Sans"** or **"Public Sans"** — bold 700–800 |
| Body font | **Source Serif 4** 400, or Public Sans 400 for UI-heavy pages |
| H1 | 700–800 weight, `clamp(2.6rem, 7vw, 6rem)`, line-height 1.0, tracking -0.02em |
| Eyebrow/label | Uppercase sans 12px, tracking 0.12em |
| Signature device | Oversized numerals (section numbers 01–09 in 10rem+ weight 800) and hairline rules |

### System C — Warm Humanist (characterful serif display + clean sans body)

Use this for lifestyle, wellness, food, culture, and storytelling brands.

| Token | Value |
| --- | --- |
| Display font | **Playfair Display**, **Cormorant Garamond**, or **Libre Caslon** 500–700 |
| Body font | **Outfit** or **DM Sans** 400–500 |
| H1 | `clamp(2.8rem, 8vw, 6.5rem)`, line-height 1.05, gentle tracking (-0.01em) |
| Eyebrow/label | Outfit uppercase 12px, tracking 0.18em |
| Signature device | Large italic serif pull-quotes and drop caps on long-form sections |

### System D — Tech Brutalist (mono display + grotesque body)

Use this for developer tools, web3, gaming-adjacent, and anti-template brands.

| Token | Value |
| --- | --- |
| Display font | **JetBrains Mono** 700 or **IBM Plex Mono** 700, uppercase, tight |
| Body font | **Space Grotesk** 400–500 |
| H1 | Mono 700 uppercase, `clamp(2.4rem, 7vw, 5.5rem)`, line-height 1.0 |
| Eyebrow/label | Mono 11–12px, with `>` or `/` prefix tokens |
| Signature device | Code-annotation styling (numbered line labels, status chips) on every section |

## Hard requirements (all systems)

1. **Font loading**: preconnect to `https://fonts.googleapis.com` and `https://fonts.gstatic.com`; use `&display=swap` and set `font-display: swap`; preload the display font.
2. **Scale**: use a modular type scale — ratio 1.25 (Major Third) or 1.333 (Perfect Fourth). Never pick sizes by eye.
3. **Two, never three**: maximum two font families (display + body). If a mono is used, it counts as the body family.
4. **Optical sizing**: enable `font-optical-sizing: auto` on serif displays.
5. **Hierarchy rule**: every section must show three visible levels (eyebrow → display → body). No section with only one level passes.
6. **No type crimes**: never full-paragraph uppercase sans body copy; never center-align more than one headline; never exceed 75ch body width; never use default link underline without styling it (animated underline or offset underline required).

## Verification

The designer/agent must state which system (A–D) it chose and list the chosen fonts in the build report. Tier B `typography` grading checks contrast of weight between display and body, scale consistency, and the eyebrow/display/body three-level hierarchy.


---

# DesignGate Award Typography Contract — 2026 Edition

You are operating under DesignGate quality rules. This contract is the 2026 refresh of the typography rules, grounded in what actually won awards in 2025–2026. The **Awwwards Site of the Year 2025 (Lando Norris by OFF+BRAND.)** won on bold typography plus a single electric accent (neon #D2FF00 on black). Sites of the Month in 2026 (Oryzo AI by Lusion, Floema, Son Daven, Lama Lama) and finalists like Mat Voyce, Uncommon Studio, and By-Kin all share one trait: **the type does the heavy lifting — letterforms are the art**, and type performs rather than sits still. Typography is no longer a neutral carrier; it is the hero image. This contract enforces that.

## The rule

Every site must declare a **Type System** at the start of the build. Choose exactly ONE of the five systems below (A–E) and apply it across the whole page. Systems A–D carry over from the base contract; **System E is the new 2026 award-grade system** modeled on SOTY-grade kinetic-type sites. Never mix systems, and never fall back to a single generic sans (Inter alone, system-ui, Arial) unless the brand brief explicitly demands neutrality.

## The five approved type systems

### System A — Editorial Luxury (serif display + mono details)

Use this for agencies, portfolios, studios, luxury brands, and editorial products. This is the "museumcore / heritage reimagined" look that won heavily in 2025–2026 (Pentagram's Guggenheim identity, Wolff Olins' NYBG).

| Token | Value |
| --- | --- |
| Display font | **Fraunces** (Google Fonts, weights 300–900, optical size axis on) |
| Body font | **Fraunces** 400 for long copy, or **Spline Sans Mono** 400 for captions/labels |
| H1 | Fraunces 500–600, `clamp(2.8rem, 8vw, 7rem)`, line-height 0.95–1.05, tight letter-spacing (-0.03em) |
| Eyebrow/label | Spline Sans Mono 12–13px, uppercase, letter-spacing 0.15em, weight 500 |
| Body | 17–18px, line-height 1.6–1.7, max-width 62ch |
| Accent device | Italic Fraunces on one keyword per headline ("Make momentum *visible*.") |

### System B — Swiss Precision (neo-grotesque display + warm serif body)

Use this for SaaS, fintech, product sites, and brands wanting modern authority. Matches the "Swiss grid-native" trend (Perplexity/Smith & Diction, Guggenheim).

| Token | Value |
| --- | --- |
| Display font | **Söhne-lookalike via "Instrument Sans"** or **"Public Sans"** — bold 700–800 |
| Body font | **Source Serif 4** 400, or Public Sans 400 for UI-heavy pages |
| H1 | 700–800 weight, `clamp(2.6rem, 7vw, 6rem)`, line-height 1.0, tracking -0.02em |
| Eyebrow/label | Uppercase sans 12px, tracking 0.12em |
| Signature device | Oversized numerals (section numbers 01–09 in 10rem+ weight 800) and hairline rules |

### System C — Warm Humanist (characterful serif display + clean sans body)

Use this for lifestyle, wellness, food, culture, and storytelling brands. Matches the "warm serif comeback" trend — serifs are rising as a counter-reaction to the sterile AI-look aesthetic (Flamingo Estate/Exposure VAR, LittleBird/Meraki).

| Token | Value |
| --- | --- |
| Display font | **Playfair Display**, **Cormorant Garamond**, or **Libre Caslon** 500–700 |
| Body font | **Outfit** or **DM Sans** 400–500 |
| H1 | `clamp(2.8rem, 8vw, 6.5rem)`, line-height 1.05, gentle tracking (-0.01em) |
| Eyebrow/label | Outfit uppercase 12px, tracking 0.18em |
| Signature device | Large italic serif pull-quotes and drop caps on long-form sections |

### System D — Tech Brutalist (mono display + grotesque body)

Use this for developer tools, web3, gaming-adjacent, and anti-template brands. Matches the "elevated brutalism / code-crafted systems" trend (Stripe Press/Outlanders, OpenAI/Studio Dumbar).

| Token | Value |
| --- | --- |
| Display font | **JetBrains Mono** 700 or **IBM Plex Mono** 700, uppercase, tight |
| Body font | **Space Grotesk** 400–500 |
| H1 | Mono 700 uppercase, `clamp(2.4rem, 7vw, 5.5rem)`, line-height 1.0 |
| Eyebrow/label | Mono 11–12px, with `>` or `/` prefix tokens |
| Signature device | Code-annotation styling (numbered line labels, status chips) on every section |

### System E — Kinetic Maximalist (the 2026 award-grade system)

Use this for brands that must win rooms: flagship launches, athlete/creator platforms, campaign sites, portfolio showpieces — the Lando Norris / Mat Voyce / Bose / OutSystems register. Type is the hero image: oversized, in-motion, with exaggerated hierarchy (giant display type against tiny micro-labels).

| Token | Value |
| --- | --- |
| Display font | **Clash Display** 600–700 (Fontshare) or **"Big Shoulders Display"** 800 (Google Fonts); alternative: **Galgo Condensed** (Awwwards free-font pick) |
| Body font | **General Sans** 400 (Fontshare) or **Instrument Sans** 400–500 (Google Fonts) |
| H1 | Display 600–800, `clamp(3.5rem, 12vw, 11rem)`, line-height 0.9–1.0, tracking -0.04em; may be lowercase for a contemporary read |
| Eyebrow/label | Body font uppercase 11px, tracking 0.2em — deliberately tiny against the giant H1 (exaggerated hierarchy) |
| Body | 16–17px, line-height 1.55–1.65, max-width 60ch |
| Accent device | Kinetic behavior: split-text/word reveal on scroll, letter-spacing animation (letters breathe from 0.05em to -0.02em), or one rotating/marquee word per section |

System E requires at least one kinetic-type behavior (from the motion catalog: split-text reveal, letter-spacing breathe, marquee, or text scramble) on the H1, and one secondary text moment — pull-quote, oversized numeral, or word-in-loop — elsewhere on the page. Without motion, System E downgrades to System B.

## Hard requirements (all systems)

1. **Font loading**: preconnect to `https://fonts.googleapis.com` and `https://fonts.gstatic.com`; use `&display=swap` and set `font-display: swap`; preload the display font.
2. **Variable-first**: prefer variable fonts (variable-weight single file) where the family offers them — better performance and smooth weight animation — load only the weight range the design actually uses (e.g., `wght@300..800`), never the entire family.
3. **Scale**: use a modular type scale — ratio 1.25 (Major Third) or 1.333 (Perfect Fourth). Never pick sizes by eye.
4. **Two, never three**: maximum two font families (display + body). If a mono is used, it counts as the body family.
5. **Optical sizing**: enable `font-optical-sizing: auto` on serif displays.
6. **Hierarchy rule**: every section must show three visible levels (eyebrow → display → body). No section with only one level passes.
7. **No type crimes**: never full-paragraph uppercase sans body copy; never center-align more than one headline; never exceed 75ch body width; never use default link underline without styling it (animated underline or offset underline required).
8. **2026 flavor rule**: every build must carry at least ONE of: a tight-display headline (-0.03em or tighter), an italic-serif accent word, an oversized section numeral, or a marquee/looping text element. A page with none of these reads as 2021 and fails the flavor check.

## Reference typeface library (approved free sources)

The following families are vetted, free-to-use, and appear on awarded 2025–2026 sites. Draw only from this list unless the brief mandates otherwise.

| Family | Source | Character | Best role |
| --- | --- | --- | --- |
| Fraunces | Google Fonts | Warm high-contrast serif, optical axis | Editorial luxury display |
| Instrument Sans / Serif | Google Fonts | Söhne/Serif Söhne lookalikes | Swiss display + warm body |
| Public Sans | Google Fonts | Neutral grotesque | Authority display |
| Newsreader / Libre Caslon | Google Fonts | Refined editorial serif | Luxury body/display |
| Big Shoulders Display | Google Fonts | Condensed poster sans | Kinetic display |
| Spline Sans Mono | Google Fonts | Clean mono | Labels, captions |
| JetBrains Mono / IBM Plex Mono | Google Fonts | Engineer mono | Brutalist display |
| Space Grotesk | Google Fonts | Characterful grotesque | Brutalist body |
| Playfair / Cormorant / Libre Caslon | Google Fonts | Classical serif | Warm humanist display |
| Outfit / DM Sans | Google Fonts | Modern geometric sans | Humanist body |
| Clash Display / General Sans | Fontshare | Premium neo-grotesques | Kinetic Swiss display/body |
| Galgo Condensed / Geist | Awwwards free fonts | Award-circuit picks | Condensed display / UI |

Sources for vetting new typefaces: [Typewolf](https://www.typewolf.com/recommendations) (hand-curated site-of-the-day pairings), [Fonts in Use](https://fontsinuse.com) (real-world typeface applications), and the [Awwwards free fonts collection](https://www.awwwards.com/awwwards/collections/free-fonts/).

## Verification

The designer/agent must state which system (A–E) it chose, list the chosen fonts with sources in the build report, and confirm the 2026 flavor rule. Tier B `typography` grading checks contrast of weight between display and body, scale consistency, the eyebrow/display/body three-level hierarchy, and — for System E builds — kinetic-type evidence and exaggerated hierarchy.


---

# DesignGate World-Class Color & Material Contract

You are operating under DesignGate quality rules. This contract gives **exact palettes and material rules** used by top-tier studios. Vague guidance ("pick harmonious colors") is banned here — declare one palette and one material direction, then enforce it with tokens.

## The rule

Choose exactly ONE palette from the approved set below and ONE material direction. Export the palette as CSS custom properties on `:root` (and `@media (prefers-color-scheme: dark)` where noted). Every color in the site must come from these tokens. No token-less hex literals in styles.

## Approved palettes

### Palette 1 — Ink & Ivory (editorial luxury)

The most-used palette on award sites of 2025–2026. Warm paper, near-black ink, one electric accent.

| Token | Value | Use |
| --- | --- | --- |
| `--bg` | `#f7f4ee` (warm ivory) | Page background |
| `--ink` | `#141210` (soft black) | Text, primary surfaces |
| `--accent` | `#d9ff00` (acid lime) or `#e85d2f` (burnt orange) — pick one | CTAs, highlights, numerals |
| `--line` | `rgba(20,18,16,0.14)` | Hairlines, borders |
| `--muted` | `#6b665e` | Secondary text |

Dark variant: swap `--bg` → `#0d0c0a`, `--ink` → `#f7f4ee`, adjust `--line` to `rgba(247,244,238,0.14)`.

### Palette 2 — Midnight Electric (dark premium tech)

For SaaS, AI products, dev tools, and futuristic brands. Replaces the banned "generic navy + neon purple."

| Token | Value | Use |
| --- | --- | --- |
| `--bg` | `#0a0e12` (blue-black) | Page background |
| `--ink` | `#f2f6fa` (cool white) | Text |
| `--accent` | `#4cc9ff` (sky electric) — or `#7c5cff` violet, pick exactly one | CTAs, glows, links |
| `--glow` | same as accent at 12–20% opacity | Radial glows, hover states |
| `--line` | `rgba(242,246,250,0.12)` | Hairlines |
| `--muted` | `#8a97a3` | Secondary text |

### Palette 3 — Clay & Sand (warm modern human)

For lifestyle, wellness, food, culture brands. Warm, human, never sterile.

| Token | Value | Use |
| --- | --- | --- |
| `--bg` | `#faf6f1` | Page background |
| `--ink` | `#2b2319` (espresso) | Text |
| `--accent` | `#c2410c` (terracotta) or `#166534` (deep green) — pick one | CTAs, highlights |
| `--sand` | `#efe7da` | Section alternation |
| `--line` | `rgba(43,35,25,0.12)` | Hairlines |
| `--muted` | `#7d705e` | Secondary text |

### Palette 4 — Monochrome Signal (brutalist/tech)

For developer tools, web3, and anti-template brands.

| Token | Value | Use |
| --- | --- | --- |
| `--bg` | `#ffffff` (light) / `#0e0e0e` (dark) | Page background |
| `--ink` | opposite of bg | Text |
| `--accent` | `#ff3b00` (signal red) — exactly one | CTAs, status, numerals |
| `--grid` | `rgba(14,14,14,0.06)` / `rgba(255,255,255,0.06)` | Grid lines, section rules |
| `--muted` | `#6e6e6e` | Secondary text |

## Material direction (pick one)

**Paper**: Palette 1 or 3, with SVG `feTurbulence` grain overlay at 3–5% opacity covering the whole viewport (`pointer-events: none`, `mix-blend-mode: multiply`). Feels printed, premium, tactile.

**Glass**: Palette 1 or 2, frosted glass cards (`backdrop-filter: blur(16px)`, `rgba` fill 4–8%, 1px line border), layered over one large soft radial glow in the accent at 8–15%.

**Ink void**: Palette 2 or 4, near-black voids, single radial spotlight gradient per viewport that follows scroll slowly, accent reserved for ≤10% of pixels.

**Grid**: Palette 4, visible hairline grid (1px, every 80–120px), section numbers in huge type, status chips, mono annotations everywhere.

## Hard requirements

1. **60/30/10 balance**: background ~60–70%, ink/text ~25–35%, accent ≤10% of visible pixels.
2. **One accent, one meaning**: the accent color is used ONLY for interactive/significant things (CTAs, links, active states, key numerals). Never for decoration.
3. **Contrast floor**: body text ≥ 4.5:1 against its background; large text ≥ 3:1. Check with a contrast tool, not by eye.
4. **Gradient ban list**: no purple-to-pink diagonal gradient hero, no rainbow text, no default Tailwind gradient presets unmodified.
5. **Dark mode**: if a dark palette is chosen, dark is the *default* — do not ship light mode as a bolt-on with poor contrast.
6. **Glow physics**: glow opacity 8–20%, blur ≥ 60px, never hard-edged colored shadows.

## Verification

The designer/agent must state the chosen palette (1–4) and material direction in the build report, and the tier-A verifier checks that body text meets contrast floors and the accent ratio is respected (accent color must not appear in more than 10% of large surface areas).


---

# DesignGate World-Class Imagery & Art-Direction Contract

You are operating under DesignGate quality rules. This contract defines how imagery must be sourced, generated, and treated so the site never looks like a template with stock photos.

## The rule

Choose exactly ONE image direction from the approved set below and apply it to every image on the site. Mixed directions (e.g., one 3D render next to one corporate photo) fail the `assetDependence` and `brandFidelity` Tier B dimensions.

## Approved image directions

### Direction A — Rendered Abstraction (3D studio)

Hero and card imagery as abstract 3D renders: single sculptural form (torus, ribbon, sphere cluster, fluid blob), matte or glass material, on-brand palette (2–3 colors max), soft studio lighting, generous negative space for headline overlap.

Generation prompt pattern: *"Studio 3D render of a single sculptural [form], [matte porcelain / brushed metal / translucent glass] material in [ink #141210] and [accent], soft diffused studio lighting, subtle grain, large empty background area, centered composition, no text"*

### Direction B — Editorial Photography with Treatment

Real-world photography treated as print: duotone/duotint to brand colors (e.g., ink + accent), strong grain overlay (15–25%), high contrast, tight crops, subject looking at/away from frame deliberately. No untreated stock-style lifestyle photos.

### Direction C — Isometric / Spatial Product

Product or UI shown in isometric or floating-perspective 3D mockups with soft shadows, on the brand background color (never white-on-white). Use drop shadows in accent-tinted black, blur ≥ 24px.

### Direction D — Generative / Motion Still

Backgrounds and section fills as generative art: noise fields, flow fields, mesh gradients in brand tokens, or still frames from motion graphics (blur trails, light painting). Must use ONLY palette tokens.

## Hard requirements

1. **Hero image spec**: min 1920×1080 equivalent, webp/avif, ≤ 400KB, background area ≥ 35% clean for headline text.
2. **No stock-photo energy**: no handshakes, no generic laptops, no smiling models on white backgrounds, no Unsplash-preset looks.
3. **Palette lock**: every image must sit within the chosen palette (± hue tolerance). Run a color check before shipping.
4. **Consistent treatment**: same grain level, same lighting mood, same crop ratio across all images.
5. **Aspect discipline**: hero 16:9 or 21:9; cards 4:3 or 1:1; portraits 3:4 for team/editorial. No mixed aspect ratios within one section.
6. **Real images, real fast**: use `loading="lazy"`, `decoding="async"`, explicit width/height, and an LQIP blur placeholder (≤ 20px blur, palette-tinted).
7. **AI-generated imagery** is allowed and encouraged when Direction A or D is chosen, but must be upscaled to crisp quality (see `rules/designgate-modern-ui.md` asset discipline) and free of text artifacts and malformed anatomy.

## Verification

The designer/agent must state the chosen direction (A–D) and show one palette-locked example per direction in the build report. Tier B `brandFidelity` grading checks palette lock, treatment consistency, and the absence of stock-photo energy.


---

# DesignGate Motion Bible — Every Modern Motion Technique

You are operating under DesignGate quality rules. This is the complete catalog of premium motion techniques used by award-winning studios and the 21st.dev registry in 2025–2026. A build must use **at least six techniques** from Section 1, **three surface states** from Section 2, and **one hero pattern** from Section 3. Every animation obeys the physics in Section 4.

## Section 1 — The technique catalog (pick ≥ 6)

| # | Technique | Engine pattern | Timing |
| --- | --- | --- | --- |
| 1 | Staggered character/word split-text reveal | GSAP SplitText or clip-path word loop with `translateY(110%) → 0` stagger 30–60ms | 600–900ms total |
| 2 | Scroll-pinned storytelling section | GSAP ScrollTrigger `pin: true` + `scrub: 1` timeline | scrubbed, not timed |
| 3 | Parallax layers (3+ depth planes) | `translateY` at different rates on scroll (rate 0.1–0.5) | continuous |
| 4 | Horizontal scroll section inside vertical page | ScrollTrigger horizontal with `containerType: inline-size` | scrubbed |
| 5 | Marquee / infinite ticker | CSS `animation: translateX(-50%) 30s linear infinite` with hover pause | continuous |
| 6 | Number count-up / odometer ticker | IntersectionObserver → RAF counter with `easeOutExpo` | 800–1200ms |
| 7 | Text scramble / decode effect on hover | RAF char-swap loop, 6–10 frames per char | 300–500ms |
| 8 | Magnetic buttons / elements | Pointer → lerp target `(pos + (mouse - pos) * 0.2)` on RAF | continuous |
| 9 | Tilt / 3D perspective cards | `rotateX/Y` from pointer position relative to card center, max ±8° | continuous |
| 10 | Spotlight / glow-follow cursor | Radial gradient at pointer via CSS var updated on pointermove | continuous |
| 11 | Image reveal with mask | `clip-path: inset(100% 0 0 0)` → `inset(0)` or scale 1.4→1 crop | 700–900ms |
| 12 | Page/section transition | Opacity + translateY(24px) fade-up on route/section entry, staggered | 500–700ms |
| 13 | Dock / morphing navigation | Scale neighbors on hover (macOS-dock curve) | 200ms |
| 14 | Shimmer / sweep buttons | Animated gradient sweep `background-position` loop on hover | 600ms |
| 15 | Animated gradient mesh background | 3–4 blurred orbs, slow translate/scale loop (20–40s) | continuous |
| 16 | WebGL ambient hero (Three.js/R3F/Spline) | Idle rotation < 0.5 rad/s, pointer-reactive damping 0.05–0.08 | 60fps |
| 17 | Smooth page scroll (Lenis/ScrollSmoother/Locomotive) | Library default lerp 0.1, RAF-synced | continuous |
| 18 | Custom cursor follower | Lerp follower circle, blend-mode difference, hide over buttons/links on touch | continuous |
| 19 | Progress bar / scroll indicator | Height/width tied to scroll fraction, accent color | continuous |
| 20 | Accordion / details reveal | `grid-template-rows: 0fr → 1fr` with `cubic-bezier(.2,.8,.2,1)` | 300–400ms |
| 21 | Marquee speed shift on hover | `animation-duration` 30s → 60s on hover | instant |
| 22 | Liquid / blob morph | SVG `feTurbulence` + `feDisplacementMap` animated, or canvas metaballs | continuous |
| 23 | Grain/noise animated overlay | Static grain image OR animated feTurbulence `baseFrequency` loop | subtle |
| 24 | Counter/step progress micro-states | Button → loading dots → success check sequence | 400ms each |

## Section 2 — Surface states (pick ≥ 3)

Every interactive surface needs: **hover** (lift, glow, underline draw, or tilt), **press/active** (scale 0.97 or depth collapse, ≤ 120ms), **focus-visible** (2px accent outline offset 3px), **disabled** (opacity 0.4 + cursor not-allowed), and on touch devices: **tap highlight removed** (`-webkit-tap-highlight-color: transparent`).

## Section 3 — Hero patterns (pick exactly 1)

**A. Ambient WebGL**: full-viewport Three.js/Spline scene, slow idle motion, pointer-reactive, text layered above with staggered split-text entrance. **B. Cinematic media**: background video (muted, loop, poster frame) with gradient scrim and centered headline. **C. Kinetic type hero**: giant display type as the art — text fills viewport, letters animated individually, no image. **D. Split composition**: left 55% type stack (eyebrow, H1, CTA staggered), right 45% image/3D with parallax drift.

## Section 4 — Motion physics (non-negotiable)

1. **Easing**: `cubic-bezier(0.2, 0.8, 0.2, 1)` (expressive), `cubic-bezier(0.4, 0, 0.2, 1)` (neutral), or springs (stiffness 170–300, damping 22–30). Never `linear` for entrances, never `ease` (the CSS default) for anything visible.
2. **Duration bands**: micro 100–200ms (states), standard 200–400ms (UI), entrance 500–900ms (reveal), ambient 15s+ (backgrounds). Nothing between 2s–15s except ambient.
3. **Stagger cap**: stagger children ≤ 80ms apart; total sequence ≤ 1.5s before content is readable.
4. **Jank budget**: animations only on `transform`, `opacity`, `filter`. No animating `top/left/width/height` or layout-triggering properties.
5. **RAF discipline**: all scroll, pointer, and canvas work inside `requestAnimationFrame` (or a RAF-synced library like Lenis/GSAP); never on raw `scroll` events without throttle.
6. **Respect the user**: `@media (prefers-reduced-motion: reduce)` must disable all non-essential motion, keep entrances as instant fades (≤ 200ms), and pause marquees/WebGL idle motion.
7. **60fps proof**: the hero and any WebGL scene must hold 60fps on a mid-range device; cap pixel ratio at 2, pause WebGL when offscreen (`IntersectionObserver`), and lazy-load scenes below the fold.

## Verification

The agent lists its six-plus techniques with engine and timings in the build report. `verify` checks: motion library import, reduced-motion fallback, RAF evidence, and animated pointer states (see the `modern-motion` extension). Tier B `motionCraft` grades sequencing, easing personality, and the absence of jank/over-animation.


---

# DesignGate Vercel Web Interface Guidelines Skill

This file distills the latest official **Vercel Web Interface Guidelines** (published by Vercel via `vercel-labs/agent-skills` and `vercel-labs/web-interface-guidelines`, fetched from `https://raw.githubusercontent.com/vercel-labs/web-interface-guidelines/main/command.md`) into the DesignGate contract. Treat it as an executable design and engineering contract, not optional inspiration.

## Source and freshness

The canonical Vercel rule set is maintained upstream by Vercel. Before running `designgate vercel-review` or declaring compliance, fetch the fresh upstream rules with `designgate vercel:fetch-rules` (or `curl -sL https://raw.githubusercontent.com/vercel-labs/web-interface-guidelines/main/command.md`) and compare against this bundled copy; flag any drift in the build report. The rules below are the latest snapshot at bundle time.

## Accessibility (required)

Icon-only buttons must carry an `aria-label`. Every form control needs a `<label>` or an `aria-label`. Interactive elements need keyboard handlers (`onKeyDown`/`onKeyUp`). Use `<button>` for actions and `<a>`/`<Link>` for navigation; never `<div onClick>`. Images need `alt` (or `alt=""` when decorative), and decorative icons need `aria-hidden="true"`. Async updates such as toasts and validation messages need `aria-live="polite"`. Prefer semantic HTML (`<button>`, `<a>`, `<label>`, `<table>`) before reaching for ARIA. Keep headings hierarchically ordered from `<h1>` to `<h6>` and include a skip link for the main content. Heading anchors need `scroll-margin-top`. Meaningful media needs captions, transcripts, or descriptions as applicable.

## Focus states (required)

Interactive elements need a visible focus indicator, such as `focus-visible:ring-*` or an equivalent. Never use `outline:none` without a focus replacement. Prefer `:focus-visible` over `:focus` so the ring does not appear on click. Group focus with `:focus-within` for compound controls. Sticky headers, footers, and overlays must never cover the focused element.

## Forms

Inputs need `autocomplete` and a meaningful `name`. Use the correct `type` (`email`, `tel`, `url`, `number`) and `inputmode`. Never block paste with `onPaste` plus `preventDefault`. Labels must be clickable via `htmlFor` or by wrapping the control. Disable spellcheck on emails, codes, and usernames with `spellCheck={false}`. Checkbox and radio labels must share a single hit target with the control. The submit button stays enabled until the request starts, then shows a spinner. Errors render inline next to fields, and the first error receives focus on submit. Placeholders end with an ellipsis `…` and show an example pattern. Use `autocomplete="off"` on non-auth fields to avoid password-manager conflicts. Warn before navigation when changes are unsaved.

## Animation

Honor `prefers-reduced-motion` with a reduced variant or by disabling motion entirely. Animate only `transform` and `opacity` (compositor-friendly properties); never use `transition: all`; list properties explicitly. Set the correct `transform-origin`. For SVG, apply transforms to a `<g>` wrapper with `transform-box: fill-box` and `transform-origin: center`. Animations must be interruptible and respond to user input mid-animation. Autoplaying motion longer than five seconds alongside other content needs pause, stop, or hide controls, and muted decorative loops must stop under `prefers-reduced-motion`.

## Typography and content craft

Use the typographic ellipsis `…` instead of three periods, curly quotes `“` `”` instead of straight quotes, and non-breaking spaces for units, shortcuts, and brand names (`10&nbsp;MB`, `⌘&nbsp;K`). Loading states end with an ellipsis: `"Loading…"`. Use `font-variant-numeric: tabular-nums` for number columns and comparisons. Apply `text-wrap: balance` or `text-pretty` on headings to prevent widows. Write active-voice copy ("Install the CLI"), use title case for headings and buttons, use numerals for counts ("8 deployments"), give buttons specific labels ("Save API Key" rather than "Continue"), include a fix or next step in every error message, write in the second person, and prefer `&` over "and" where space is constrained.

## Content handling and images

Text containers must handle long content with `truncate`, `line-clamp-*`, or `break-words`, and flex children need `min-w-0` to allow truncation. Handle empty states deliberately; never render broken UI for empty strings or arrays. Anticipate short, average, and very long user-generated content. Every `<img>` needs explicit `width` and `height` to prevent layout shift; below-fold images use `loading="lazy"` and above-fold critical images use `priority` or `fetchpriority="high"`.

## Performance

Virtualize lists larger than roughly fifty items (with `virtua` or `content-visibility: auto`). Avoid layout reads during render (`getBoundingClientRect`, `offsetHeight`, `offsetWidth`, `scrollTop`); batch DOM reads and writes and avoid interleaving. Prefer uncontrolled inputs; when controlled inputs are required, they must stay cheap per keystroke. Add `<link rel="preconnect">` for CDN and asset domains. Preload critical fonts with `<link rel="preload" as="font">` and `font-display: swap`. Prefer `<video autoplay muted loop playsinline>` over animated GIFs, with a still alternative, and use compressed H.264 video with a `prefers-reduced-motion` media condition for short decorative loops.

## Navigation, state, and interaction

The URL must reflect state: filters, tabs, pagination, and expanded panels live in query parameters, and links use `<a>`/`<Link>` so command-click and middle-click work. Deep-link all stateful UI. Destructive actions require a confirmation modal or an undo window; never delete immediately. Add `touch-action: manipulation` to prevent the double-tap zoom delay, set `-webkit-tap-highlight-color` intentionally, and use `overscroll-behavior: contain` in modals, drawers, and sheets. During drag, disable text selection and mark dragged elements `inert`. Drag, swipe, pinch, and path gestures need tap/click and keyboard alternatives unless the gesture is essential. Use `autoFocus` sparingly and only for a single primary desktop input.

## Layout, theming, locale, and hydration

Full-bleed layouts need `env(safe-area-inset-*)` for notches; avoid unwanted scrollbars with `overflow-x-hidden` on containers and fix content overflow. Prefer flex/grid over JavaScript measurement for layout. Set `color-scheme: dark` on `<html>` for dark themes and match `<meta name="theme-color">` to the page background; give native `<select>` elements explicit `background-color` and `color`. Format dates and numbers with `Intl.DateTimeFormat` and `Intl.NumberFormat`, detect language via `Accept-Language` or `navigator.languages`, and wrap brand names and identifiers with `translate="no"`. Inputs with `value` need `onChange` (or use `defaultValue` for uncontrolled inputs); guard date/time rendering against hydration mismatch, and reserve `suppressHydrationWarning` for genuinely necessary cases.

## Interactive states

Buttons and links need a visible `hover:` state. Interactive states must increase contrast: hover, active, and focus states are more prominent than the resting state.

## Anti-patterns (flag and fix)

Never disable zoom with `user-scalable=no` or `maximum-scale=1`. Never combine `onPaste` with `preventDefault`, never write `transition: all`, and never use `outline:none` without a `focus-visible` replacement. Navigation must never rely on inline `onClick` handlers; clickable surfaces must be `<button>` or `<a>`. Never ship images without dimensions, never render large arrays with `.map()` without virtualization, never leave form inputs unlabeled or icon buttons unlabeled, never hardcode date or number formats, never use `autoFocus` without clear justification, never prefer animated GIFs over compressed video, and never expose gesture-only actions without tap/click and keyboard alternatives.

<!-- DESIGNGATE END -->
