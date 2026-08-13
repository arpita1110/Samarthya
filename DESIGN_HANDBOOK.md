# SynkList Design Handbook

> The complete design language, visual system, and UX patterns extracted from the SynkList codebase. Use this as an authoritative reference to recreate or extend designs matching SynkList's aesthetic.

---

## 1. Design Philosophy

**"Terminal-grade minimalism meets glass-morphism sophistication."**

SynkList's visual identity draws from three core principles:

- **Monochromatic Restraint** — A pure zinc/neutral grayscale palette free of chromatic embellishment. The only permitted color intrusions are functional: green for system health and WhatsApp brand green for the single integration highlight.
- **Perpetual Motion** — Nothing is static. Scanning lines pulse across cards, status dots breathe, text gradients shift, and periodic glitch effects inject controlled entropy into an otherwise sterile environment.
- **Surveillance Aesthetic** — The interface frames itself as a system terminal: monospace labels in uppercase, corner accent brackets on every container, progress bars, diagnostic readouts, and "SYSTEM ONLINE" indicators. It projects trust through transparency — the visual language of a security operations center, softened by glass.

---

## 2. Technology Stack

| Concern | Implementation |
|---|---|
| Framework | Next.js 15 (App Router) + React 19 |
| Styling | Tailwind CSS v4 with `tw-animate-css` |
| Motion | Framer Motion (`motion` + `framer-motion`) |
| Icons | `lucide-react` (general) + `@tabler/icons-react` (brands) |
| Utilities | `class-variance-authority`, `clsx`, `tailwind-merge` (exposed as `cn()`) |
| Color Space | OKLCH for all CSS custom properties |
| Typography | System font stack — no web fonts |

---

## 3. Color System

### 3.1 Palette (Light Mode)

All colors expressed in OKLCH. The entire UI uses these and *only* these. No blues, no purples, no oranges except chart tokens (unused in UI).

| Token | OKLCH Value | Usage |
|---|---|---|
| `--background` | `oklch(1 0 0)` | Page surface |
| `--foreground` | `oklch(0.145 0 0)` | Primary text |
| `--primary` | `oklch(0.205 0 0)` | Dark elements, buttons |
| `--primary-foreground` | `oklch(0.985 0 0)` | Text on dark |
| `--secondary` | `oklch(0.97 0 0)` | Subtle surfaces |
| `--muted` | `oklch(0.97 0 0)` | Muted backgrounds |
| `--muted-foreground` | `oklch(0.556 0 0)` | Secondary text |
| `--border` | `oklch(0.922 0 0)` | Default borders |
| `--ring` | `oklch(0.708 0 0)` | Focus rings |
| `--destructive` | `oklch(0.577 0.245 27.325)` | Error/destructive |

### 3.2 Functional Color Exceptions

These are the ONLY colors that deviate from the zinc spectrum:

| Color | Hex | OKLCH | Where |
|---|---|---|---|
| **System Green** | `#22c55e` | — | Status dots (ONLINE, CONNECTED, ACTIVE). *Never used for decorative purposes.* |
| **WhatsApp Green** | `#25D366` | — | Hero tagline only — the phrase "WhatsApp" alongside the WhatsApp icon. With animated green text-shadow glow. |

### 3.3 Glass Morphism Gradients

The signature translucent card gradient — applied to nearly every card container:

```
bg-gradient-to-br from-white/70 via-zinc-50/60 to-white/70
backdrop-blur-xl
border border-zinc-200/50
```

Variants:
- **Lighter:** `from-white/85 via-zinc-50/80 to-white/85` (marquee container)
- **Darker accent:** `from-zinc-100/60 via-white/40 to-zinc-100/60` (feature cards, security panels)
- **Modal:** `from-white/95 via-zinc-50/90 to-white/95` with `backdrop-blur-2xl`

### 3.4 Gradient Text (Headings)

Every major heading uses a vertical gradient with bg-clip:

```
bg-gradient-to-b from-zinc-900 via-zinc-700 to-zinc-900 bg-clip-text text-transparent
```

Secondary heading lines use a slightly lighter variant:

```
bg-gradient-to-b from-zinc-800 via-zinc-600 to-zinc-800 bg-clip-text text-transparent
backgroundSize: "400% 400%"
```

These are animated with `backgroundPosition: ["0% 0%", "100% 100%", "0% 0%"]` over 8-12s.

### 3.5 Dark Mode

```
.dark {
  --background: oklch(0.145 0 0);
  --foreground: oklch(0.985 0 0);
  --card: oklch(0.205 0 0);
  --border: oklch(1 0 0 / 10%);
  --input: oklch(1 0 0 / 15%);
  --primary: oklch(0.922 0 0);
  --muted-foreground: oklch(0.708 0 0);
}
```

---

## 4. Typography

### 4.1 Font Stack

```
body: system-ui, -apple-system, sans-serif (antialiased)
font-mono: ui-monospace, SFMono-Regular, monospace
```

No custom web fonts. The system stack is treated as a deliberate choice.

### 4.2 Type Scale

| Role | Classes |
|---|---|
| Hero title | `text-6xl md:text-8xl lg:text-9xl font-bold tracking-tight` |
| Section heading | `text-5xl md:text-7xl font-bold tracking-tight` |
| Sub-heading | `text-4xl md:text-6xl font-bold tracking-tight` |
| Card title | `text-2xl md:text-3xl font-bold` |
| Body text | `text-xl text-zinc-600 leading-relaxed` |
| Secondary body | `text-lg text-zinc-600` |
| Small body | `text-sm text-zinc-600` |
| Feature title | `text-xl font-bold text-zinc-900` |
| Monospace labels | `text-sm font-mono text-zinc-600` |
| Monospace data | `text-xs font-mono text-zinc-500` |
| Metrics (large) | `text-3xl font-mono font-bold text-zinc-800` |
| Metrics (small) | `text-2xl md:text-3xl font-mono font-bold text-zinc-800` |

### 4.3 Monospace Usage Rules

`font-mono` is used exclusively for:
- Section badge labels (always uppercase): `"SYSTEM ANALYSIS"`, `"COMPETITIVE ANALYSIS"`, `"SECURITY PROTOCOL"`, `"PROCESS FLOW"`, `"CAPABILITY MATRIX"`, `"INTEGRATION MATRIX"`, `"EARLY ACCESS"`, `"COMMAND CENTER"`, `"SYSTEM ONLINE"`, `"SYNC ACTIVE"`, `"ENCRYPTED"`, `"DIAGNOSTIC COMPLETE"`
- Status bar labels: `"12 APPS REQUIRED"`, `"1 INTERFACE"`, `"256-BIT AES"`, `"READY"`
- Numeric metrics: `"∞"`, `"<1s"`, `"24/7"`, `"E2E"`, `"99.9%"`
- Footer: build number, UTC time
- Demo/preview text in feature cards
- Brand names in integration marquee

The `>` prompt caret in the hero uses monospace: `text-lg md:text-xl font-mono text-zinc-500`

---

## 5. Border Radius Scale

```css
--radius: 0.625rem;          /* 10px — base */
--radius-sm: calc(--radius - 4px);  /* 6px */
--radius-md: calc(--radius - 2px);  /* 8px */
--radius-lg: var(--radius);         /* 10px */
--radius-xl: calc(--radius + 4px);  /* 14px */
```

### Radius Application by Element

| Element | Class | Effective |
|---|---|---|
| Nav link / small badge | `rounded-full` | ∞ |
| Status pill | `rounded-full` | ∞ |
| Input field | `rounded-2xl` | 16px |
| Button (primary) | `rounded-2xl` | 16px |
| Button (CTA) | `rounded-3xl` | 24px |
| Icon container (small) | `rounded-xl` | 12px |
| Icon container (medium) | `rounded-2xl` | 16px |
| Feature card | `rounded-3xl` | 24px |
| Main section card | `rounded-3xl` | 24px |
| Modal | `rounded-3xl` | 24px |
| Navbar (scrolled) | `rounded-2xl` | 16px |
| Integration card | `rounded-2xl` | 16px |
| Mobile menu | `rounded-2xl` | 16px |

---

## 6. Spacing & Layout

### 6.1 Container Widths

| Context | Max Width |
|---|---|
| Home page | `max-w-5xl` |
| Section content | `max-w-6xl` or `max-w-7xl` |
| Text blocks | `max-w-2xl` through `max-w-4xl` |
| Hero CTA card | `max-w-xl` |
| Modal | `max-w-2xl` |
| Footer | `max-w-7xl` |
| Navbar (scrolled) | `max-w-6xl` |
| Dashboard | `max-w-5xl` |
| Login | `max-w-xl` |

### 6.2 Section Padding

```
Section: py-20 to py-24, px-6
Section background: bg-gradient-to-b from-white via-zinc-50/30 to-white
Header margin-bottom: mb-12 to mb-20
Grid gap (features): gap-8
Grid gap (comparison): gap-16
Card internal padding: p-8 to p-12
```

### 6.3 Layout Patterns

**Two-column split (comparison/contrast):**
```
grid lg:grid-cols-2 gap-16 items-center
```

**Three-column grid (features/tiers):**
```
grid md:grid-cols-2 lg:grid-cols-3 gap-8
```

**Four-column footer:**
```
grid grid-cols-1 lg:grid-cols-6 gap-12 lg:gap-8
  → Brand: lg:col-span-2
  → Links: lg:col-span-4 → grid grid-cols-2 md:grid-cols-4 gap-8
```

---

## 7. The Signature Visual Motifs

These are the defining reusable patterns that give SynkList its identity. Every page, section, and component uses combinations of these.

### 7.1 Corner Accents

**The single most distinctive visual signature in the entire codebase.** Every card, panel, modal, and input container uses four L-shaped corner indicators.

**Large cards (rounded-3xl):**
```html
<div class="absolute top-4 left-4 w-6 h-6 border-l-2 border-t-2 border-zinc-400/50 rounded-tl-lg" />
<div class="absolute top-4 right-4 w-6 h-6 border-r-2 border-t-2 border-zinc-400/50 rounded-tr-lg" />
<div class="absolute bottom-4 left-4 w-6 h-6 border-l-2 border-b-2 border-zinc-400/50 rounded-bl-lg" />
<div class="absolute bottom-4 right-4 w-6 h-6 border-r-2 border-b-2 border-zinc-400/50 rounded-br-lg" />
```

**Medium cards (rounded-2xl):**
```html
<div class="absolute top-2 left-2 w-3 h-3 border-l border-t border-zinc-400/40" />
<div class="absolute top-2 right-2 w-3 h-3 border-r border-t border-zinc-400/40" />
<div class="absolute bottom-2 left-2 w-3 h-3 border-l border-b border-zinc-400/40" />
<div class="absolute bottom-2 right-2 w-3 h-3 border-r border-b border-zinc-400/40" />
```

**Small elements (rounded-xl):**
```html
<div class="absolute top-1 left-1 w-1.5 h-1.5 border-l border-t border-zinc-400/30" />
<!-- ... same pattern ... -->
```

**Dark buttons (on zinc-900):**
```html
<div class="absolute top-2 left-2 w-3 h-3 border-l border-t border-white/20" />
<!-- ... border-white/20 replaces border-zinc-400/40 ... -->
```

These are often animated into view with `initial={{ opacity: 0, scale: 0.5, rotate: ±180 }}` and `animate={{ opacity: 1, scale: 1, rotate: 0 }}` with staggered delays (0.1s increments).

### 7.2 Scanning Lines

A horizontal gradient line that translates across containers, creating a "scanner" effect:

```html
<motion.div
  className="absolute top-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-zinc-600/40 to-transparent"
  animate={{ x: ['-100%', '100%'] }}
  transition={{
    duration: 3,        // 3-6s depending on element size
    repeat: Infinity,
    ease: "easeInOut"
  }}
/>
```

**Variations:**
- Bottom scanning line (reverse direction): `x: ['100%', '-100%']` with `delay: 2`
- Vertical scan: `className="absolute left-0 top-0 bottom-0 w-px bg-gradient-to-b ..."` with `y: ['-100%', '100%']`
- Vertical scan on text: `className="absolute top-0 left-0 w-px h-full bg-gradient-to-b ..."` with `x: [0, 400, 0]` over 8s

### 7.3 Pulsing Status Indicator

Used for "ONLINE", "SYSTEM OPERATIONAL", "SYNC ACTIVE", connection status, and active feature indicators:

```html
<motion.div
  className="w-2 h-2 bg-green-500 rounded-full"       <!-- green for live, zinc for neutral -->
  animate={{ scale: [1, 1.3, 1], opacity: [0.7, 1, 0.7] }}
  transition={{ duration: 2, repeat: Infinity }}
/>
```

These always appear alongside a `font-mono` label.

### 7.4 Glitch Effect

Triggered by a periodic `setInterval` (every 8-18 seconds), sets `glitchActive = true` for 100-150ms:

```tsx
// Applied to section badge containers:
animate={glitchActive ? {
  x: [0, -2, 2, 0],
  filter: ["hue-rotate(0deg)", "hue-rotate(3deg)", "hue-rotate(0deg)"]
} : {}}
transition={{ duration: 0.12 }}

// Applied to section headings:
animate={glitchActive ? { x: [0, -3, 3, 0] } : {}}
transition={{ duration: 0.12 }}

// Applied to text (404 page):
animate={glitchActive ? {
  x: [0, -4, 4, 0],
  textShadow: [
    "0 0 0 transparent",
    "2px 0 0 rgba(113, 113, 122, 0.3), -2px 0 0 rgba(113, 113, 122, 0.3)",
    "0 0 0 transparent"
  ]
} : {}}
```

### 7.5 Animated Background Patterns

Subtle dot or grid overlays with animated position for ambient depth:

**Dot pattern:**
```html
<motion.div
  className="absolute inset-0 opacity-[0.02]"       <!-- or 0.4 for page backgrounds -->
  style={{
    backgroundImage: "radial-gradient(circle at 2px 2px, rgba(0,0,0,0.08) 1px, transparent 0)",
    backgroundSize: "50px 50px"
  }}
  animate={{ backgroundPosition: ["0px 0px", "50px 50px", "0px 0px"] }}
  transition={{ duration: 25, repeat: Infinity, ease: "linear" }}
/>
```

**Grid pattern (modal backdrops):**
```html
style={{
  backgroundImage: "linear-gradient(rgba(0,0,0,1) 1px, transparent 1px), linear-gradient(90deg, rgba(0,0,0,1) 1px, transparent 1px)",
  backgroundSize: "100px 100px"
}}
```

**Chessboard pattern (footer):**
```html
style={{
  backgroundImage: "linear-gradient(45deg, transparent 25%, rgba(0,0,0,.05) 25%, ...)",
  backgroundSize: "40px 40px"
}}
```

### 7.6 Status Bar Footer

Most cards end with a status bar — a `border-t` separated section with status information:

```html
<div className="relative border-t border-zinc-200/40 bg-white/40 px-6 py-3 mb-4">
  <div className="flex items-center justify-between text-sm">
    <div className="flex items-center gap-2">
      <motion.div className="w-2 h-2 bg-zinc-600 rounded-full"
        animate={{ scale: [1, 1.3, 1], opacity: [0.6, 1, 0.6] }}
        transition={{ duration: 2, repeat: Infinity }}
      />
      <span className="text-xs text-zinc-700 font-mono">SECURED</span>
    </div>
    <span className="text-xs text-zinc-600 font-mono">256-BIT AES</span>
  </div>
</div>
```

### 7.7 The Section Badge (Header Chip)

Every section opens with an inline-flex badge containing a status indicator and monospace label:

```html
<motion.div
  className="relative inline-flex items-center gap-3 px-6 py-3 rounded-2xl 
    bg-gradient-to-br from-zinc-100/70 via-white/60 to-zinc-100/70 
    border border-zinc-200/60 backdrop-blur-xl 
    shadow-[0_8px_32px_-12px_rgba(0,0,0,0.1)] mb-8 overflow-hidden"
>
  <!-- Corner accents -->
  <div class="absolute top-2 left-2 w-3 h-3 border-l border-t border-zinc-400/40" />
  <!-- ... all four corners ... -->

  <!-- Scanning line -->
  <motion.div class="absolute top-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-zinc-600/30 to-transparent"
    animate={{ x: ['-100%', '100%'] }}
    transition={{ duration: 4, repeat: Infinity, ease: "easeInOut" }}
  />

  <!-- Pulsing dot -->
  <motion.div class="w-2 h-2 bg-zinc-500 rounded-full relative z-10"
    animate={{ scale: [1, 1.3, 1], opacity: [0.7, 1, 0.7] }}
    transition={{ duration: 2, repeat: Infinity }}
  />
  
  <!-- Label -->
  <span class="text-sm font-mono text-zinc-600 relative z-10">SECTION LABEL</span>
</motion.div>
```

Green pulsing dot replaces zinc for "live" statuses: `bg-green-500` with labels like `"COMMAND CENTER"`, `"SECURE ACCESS"`, `"EARLY ACCESS"`.

---

## 8. Button Design System

### 8.1 Primary CTA Button

```html
<motion.button
  className="group relative overflow-hidden"
  whileHover={{ scale: 1.02, y: -2 }}       <!-- or scale: 1.05, y: -3 for CTAs -->
  whileTap={{ scale: 0.98 }}
  transition={{ type: "spring", stiffness: 400, damping: 15 }}
>
  <div className="relative rounded-2xl bg-zinc-900 border border-zinc-800 shadow-2xl overflow-hidden">
    <!-- Animated shimmer overlay -->
    <motion.div
      className="absolute inset-0 bg-gradient-to-r from-zinc-800 via-zinc-700 to-zinc-800"
      animate={{ x: ['-100%', '100%'] }}
      transition={{ duration: 3, repeat: Infinity, ease: "easeInOut" }}
    />
    
    <!-- Content -->
    <div className="relative px-8 py-4 flex items-center gap-3">
      <span className="text-lg font-semibold text-white relative z-10">Label</span>
      <motion.div className="relative z-10"
        animate={{ x: [0, 4, 0], rotate: [0, 5, 0] }}
        transition={{ duration: 2, repeat: Infinity }}
      >
        <ArrowRight size={20} className="text-white" />
      </motion.div>
    </div>

    <!-- Corner accents (white/20 on dark bg) -->
    <div class="absolute top-2 left-2 w-3 h-3 border-l border-t border-white/20" />
    <div class="absolute top-2 right-2 w-3 h-3 border-r border-t border-white/20" />
    <div class="absolute bottom-2 left-2 w-3 h-3 border-l border-b border-white/20" />
    <div class="absolute bottom-2 right-2 w-3 h-3 border-r border-b border-white/20" />
  </div>
</motion.button>
```

### 8.2 Secondary Button

```html
<motion.button
  className="px-6 py-3 rounded-xl bg-zinc-100 border border-zinc-200 text-zinc-700 font-medium hover:bg-zinc-200"
  whileHover={{ scale: 1.02 }}
  whileTap={{ scale: 0.98 }}
>
  Label
</motion.button>
```

### 8.3 Outline/Glass Button

```html
<motion.button
  className="px-6 py-2 rounded-xl border border-zinc-300 text-zinc-700 font-medium hover:bg-zinc-50 transition-colors"
  whileHover={{ scale: 1.05 }}
  whileTap={{ scale: 0.95 }}
>
  Label
</motion.button>
```

### 8.4 Disabled State

```html
className="bg-zinc-100 border-zinc-200 text-zinc-400 cursor-not-allowed"
```

### 8.5 Category Filter Pills (Feature Matrix)

```html
<!-- Active -->
<motion.button
  className="relative px-4 py-2 rounded-xl font-medium text-sm bg-zinc-900 text-white border border-zinc-800 overflow-hidden"
  whileHover={{ scale: 1.05, y: -1 }}
  whileTap={{ scale: 0.98 }}
>
  <!-- White corner accents + animated shimmer -->
  <span className="relative z-10">Category</span>
</motion.button>

<!-- Inactive -->
<motion.button
  className="px-4 py-2 rounded-xl bg-zinc-100/60 text-zinc-700 border border-zinc-200/60 hover:bg-zinc-200/60"
>
  Category
</motion.button>
```

---

## 9. Card Hierarchy

### 9.1 Level 1 — Primary Section Card

Used for feature matrices, security panels, comparison containers, main dashboard cards.

```html
<div className="relative rounded-3xl 
  bg-gradient-to-br from-zinc-100/60 via-white/40 to-zinc-100/60 
  backdrop-blur-xl border border-zinc-200/60 
  shadow-[0_20px_60px_-15px_rgba(0,0,0,0.1)] overflow-hidden">
  
  <!-- Corner accents: w-6 h-6, border-l-2/t-2, border-zinc-400/50 -->
  <!-- Scanning lines: top + bottom, opposite directions -->
  <!-- Content padding: p-8 to p-16 -->
  <!-- Status bar footer -->
</div>
```

### 9.2 Level 2 — Inner Card

Used for feature sub-items, tier cards, comparison detail cards.

```html
<div className="relative rounded-2xl 
  bg-gradient-to-br from-zinc-100/80 to-zinc-50/60 
  border border-zinc-300/60 backdrop-blur-sm">
  
  <!-- Corner accents: w-3 h-3, border-l/t (no -2), border-zinc-400/40 -->
  <!-- Padding: p-5 to p-6 -->
</div>
```

### 9.3 Level 3 — Mini Card

Used for integration items, notification cards.

```html
<div className="relative rounded-xl 
  bg-gradient-to-br from-zinc-100/80 to-zinc-200/60 
  border border-zinc-300/40">
  
  <!-- Corner accents: w-1.5 h-1.5, border-zinc-400/30 -->
</div>
```

### 9.4 Icon Container Pattern

Consistent across all cards:

```html
<div className="w-14 h-14 rounded-2xl bg-zinc-200/60 border border-zinc-300/40 
  flex items-center justify-center text-zinc-700 backdrop-blur-sm">
  <Icon size={24} />
</div>
```

---

## 10. Animation System

### 10.1 Animation Library

All animations use **Framer Motion** via `motion` (from `"motion"` or `"framer-motion"`). CSS `@keyframes` are used only for marquee scroll and the `tw-animate-css` scroll utility.

### 10.2 Scroll-Triggered Reveal (Primary Pattern)

```tsx
const containerRef = useRef<HTMLDivElement>(null);
const isInView = useInView(containerRef, { once: true, amount: 0.2 });  // or 0.3

// Section reveal:
<motion.div
  initial={{ opacity: 0, y: 40 }}
  animate={isInView ? { opacity: 1, y: 0 } : {}}
  transition={{ duration: 0.8, ease: [0.23, 1, 0.32, 1] }}
>
```

### 10.3 Staggered Children

```tsx
// Each child gets a delayed reveal:
transition={{ delay: 0.5 + index * 0.1, duration: 0.6 }}
// or for more granularity:
transition={{ delay: 0.8 + index * 0.1 + childIndex * 0.05, duration: 0.5 }}
```

### 10.4 Easing

The project's signature easing curve — used for all major section reveals:

```
ease: [0.23, 1, 0.32, 1]   // Custom cubic-bezier — smooth deceleration
```

Spring config for interactive elements:
```
type: "spring", stiffness: 400, damping: 15     // Buttons, CTAs
type: "spring", stiffness: 300, damping: 25     // Mouse followers
type: "spring", stiffness: 400, damping: 20     // Hover effects
```

### 10.5 Transition Durations

| Context | Duration |
|---|---|
| Section reveal | 0.8s |
| Staggered card reveal | 0.5-0.6s |
| Hover scale | 0.3-0.4s |
| Glitch | 0.12-0.15s |
| Modal enter/exit | 0.4-0.5s |
| Rotating data swap | 0.3-0.4s |
| Card flip/rotate reveal | 0.5-1.0s |
| Scanning line loop | 3-6s |
| Status dot pulse | 2s |
| Gradient text shift | 8-12s |

### 10.6 AnimatePresence Patterns

**List transitions (feature filtering):**
```tsx
<AnimatePresence mode="sync">       <!-- or mode="popLayout" -->
  {items.map(item => (
    <motion.div
      key={item.id}
      initial={{ opacity: 0, y: 40, scale: 0.95 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: 20, scale: 0.95 }}
    >
```

**Rotating data/metrics:**
```tsx
<AnimatePresence mode="sync">
  <motion.div
    key={activeIndex}
    initial={{ opacity: 0, rotateY: 90 }}
    animate={{ opacity: 1, rotateY: 0 }}
    exit={{ opacity: 0, rotateY: -90 }}
    transition={{ duration: 0.4 }}
  >
```

**Modal:**
```tsx
<AnimatePresence>
  {open && (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
    >
      <motion.div
        initial={{ opacity: 0, y: 60, scale: 0.9, rotateX: 15 }}
        animate={{ opacity: 1, y: 0, scale: 1, rotateX: 0 }}
        exit={{ opacity: 0, y: 30, scale: 0.95, rotateX: -5 }}
      >
```

### 10.7 Continuous Animations

```tsx
// Pulsing glow/ring:
animate={{ boxShadow: [
  "0 0 0 0 rgba(82, 82, 91, 0.1)",
  "0 0 0 8px rgba(82, 82, 91, 0)",
  "0 0 0 0 rgba(82, 82, 91, 0.1)"
] }}
transition={{ duration: 3, repeat: Infinity }}

// Floating elements:
animate={{ y: [0, -6, 0] }}
transition={{ duration: 4, repeat: Infinity, delay: index * 0.5 }}

// Bouncing arrow:
animate={{ x: [0, 4, 0] }}
transition={{ duration: 2, repeat: Infinity }}

// Rotating element:
animate={{ rotate: [0, 5, -5, 0] }}
transition={{ duration: 4, repeat: Infinity }}

// Spinning loader:
animate={{ rotate: 360 }}
transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
```

### 10.8 Reduced Motion

```css
@media (prefers-reduced-motion: reduce) {
  .motion-safe\:fade-in, .motion-safe\:rise-in { 
    animation: none !important; 
  }
}
```

---

## 11. Icon System

### 11.1 Library Selection

| Icon Type | Library | Import |
|---|---|---|
| General UI | `lucide-react` | `import { Shield, Lock, Zap, Mail, Calendar, ArrowRight, CheckCircle, X, Menu, Bell, Search, Users, ExternalLink, ChevronRight, Play, Pause, Home, ArrowLeft, AlertTriangle, LogOut, Trash2, Pin, RefreshCw, Clock, ChevronDown, Inbox, MapPin, Sun, Moon, Sunrise, Sunset, Crown, MessageSquare, Smartphone, Globe, Eye, Server, Key, FileText, Link } from "lucide-react"` |
| Brand icons | `@tabler/icons-react` | `IconBrandGmail`, `IconBrandWhatsapp`, `IconBrandGoogle`, `IconBrandNotion`, `IconBrandGoogleDrive`, `IconBrandSlack`, `IconBrandDiscord`, `IconBrandTelegram`, `IconBrandOpenai`, `IconCalendar`, `IconListDetails`, `IconFileSpreadsheet`, `IconCalendarEvent` |

### 11.2 Icon Sizing

| Context | Size | strokeWidth |
|---|---|---|
| Feature card icon | `size={24}` | default |
| Button icon | `size={16-20}` | default |
| Status bar icon | `size={12-16}` | default |
| Small indicator | `size={12-14}` | default |
| Integration marquee | `className="w-7 h-7"` | `strokeWidth={1.5}` |
| Social icon | `size={16}` | default |
| Dashboard integration | `size={28}` | default |

### 11.3 Icon Color

Always `text-zinc-600`, `text-zinc-700`, or `text-zinc-800`. White on dark backgrounds. No colored icons.

---

## 12. Shorthand Sheet (Quick Reference)

### CSS Class Patterns

| Pattern | Code |
|---|---|
| Glass card | `rounded-3xl bg-gradient-to-br from-zinc-100/60 via-white/40 to-zinc-100/60 backdrop-blur-xl border border-zinc-200/60 shadow-[0_20px_60px_-15px_rgba(0,0,0,0.1)]` |
| Glass card (lighter) | `rounded-3xl bg-gradient-to-br from-white/85 via-zinc-50/80 to-white/85 backdrop-blur-2xl border border-zinc-200/60 shadow-[0_20px_80px_-15px_rgba(0,0,0,0.1)]` |
| Section gradient bg | `bg-gradient-to-b from-white via-zinc-50/30 to-white` |
| Header badge | `inline-flex items-center gap-3 px-6 py-3 rounded-2xl bg-gradient-to-br from-zinc-100/70 via-white/60 to-zinc-100/70 border border-zinc-200/60 backdrop-blur-xl shadow-[0_8px_32px_-12px_rgba(0,0,0,0.1)]` |
| Gradient heading | `bg-gradient-to-b from-zinc-900 via-zinc-700 to-zinc-900 bg-clip-text text-transparent` |
| Monospace label | `text-sm font-mono text-zinc-600` |
| Body text | `text-xl text-zinc-600 leading-relaxed` |
| Card title | `text-xl font-bold text-zinc-900` |

### Component Templates

**Section wrapper:**
```tsx
<section className="relative py-24 px-6 overflow-hidden bg-gradient-to-b from-white via-zinc-50/30 to-white">
  <div className="max-w-7xl mx-auto">
    {/* Header with badge */}
    {/* Content */}
  </div>
</section>
```

**Status indicator with label:**
```tsx
<div className="flex items-center gap-2">
  <motion.div className="w-2 h-2 bg-green-500 rounded-full"
    animate={{ scale: [1, 1.3, 1], opacity: [0.7, 1, 0.7] }}
    transition={{ duration: 2, repeat: Infinity }}
  />
  <span className="text-sm font-mono text-zinc-600">SYSTEM ONLINE</span>
</div>
```

**Empty state:**
```tsx
<div className="text-center py-24">
  <div className="w-20 h-20 mx-auto mb-8 rounded-3xl bg-zinc-100 border border-zinc-200 flex items-center justify-center">
    <Icon size={40} className="text-zinc-400" />
  </div>
  <h3 className="text-2xl font-bold text-zinc-800 mb-3">Title</h3>
  <p className="text-zinc-600 max-w-md mx-auto">Description text.</p>
</div>
```

**Loading spinner:**
```tsx
<motion.div 
  className="w-12 h-12 border-2 border-zinc-200 border-t-zinc-700 rounded-full"
  animate={{ rotate: 360 }}
  transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
/>
```

---

## 13. Component Inventory

### Layout Components
- `Navbar` — Fixed top, transforms on scroll: full-width → rounded pill with `max-w-6xl`. Custom cursor follower. Mobile slide-down menu with animated corner accents.
- `Footer` — 4-column link grid + brand section. Animated chessboard background. UTC clock + build number.

### Page Components
- `Hero` — Full-viewport. Mouse-following ambient field. Gradient title with glitch shadows. Command-line style tagline. WhatsApp green highlight. Rotating data points. System metrics footer.
- `SystemFlowDiagram` — SVG/HTML hybrid using framer-motion `foreignObject`. Hub-and-spoke connection diagram with glowing paths.
- `CompetitiveEdge` — Split comparison (chaos vs unified). Animated app grid showing scattered vs centralized. Rotating advantage carousel with dot navigation.
- `IntegrationsMarquee` — Infinite horizontal scroll with glass container. Edge fade gradients. Hover-pause. Holographic scan line on hover.
- `SecurityPanel` — Data vault visualization with concentric pulse rings. Accordion-style feature list. Compliance badges.
- `ProblemShowcase` — Before/after split with auto-progression animation. Chaotic app scatter → organized hub.
- `HowItWorks` — 3-step process with alternating layout. Auto-play with pause control. Connection arrows between steps.
- `FeatureMatrix` — Filterable 3-column grid with category pills. Hover scan effects. Demo text examples. Staggered corner accent entrance.
- `EarlyAccessBenefits` — 3-tier comparison cards with urgency ticker. Remaining spots counter with progress bars. Pulsing CTA.

### Utility Components
- `Modal` — Backdrop with grid pattern + radial gradient. 3D spring entrance (rotateX). Close button with animated background. Corner accents with staggered rotation entrance.
- `JoinWaitlistForm` — Dot-pattern background. Focus-aware input with rotating mail icon and validation indicator. Success state with particle burst. Rotating stats in header.
- `SynklistLoader` — 3-dot bouncing loader with gradient color and glow.
- `ScrollToTopCircle` — SVG progress ring that fills as user scrolls. Fixed bottom-right.
- `KeyScroller` — Keyboard navigation (Space/PageUp/PageDown) with configurable scroll amount.
- `Visual` — WhatsApp-centric before/after visualization with connected services.
- `SystemFlowDiagramWireframe` — Large SVG with animated connection paths and HTML foreignObject nodes.

### App Pages
- `Login` — Centered card with Google OAuth. Security orb visualization with floating icons. Rotating metrics footer.
- `Dashboard` — Integration management grid. Connection status cards. Disconnect modal with data-deletion option. Stats bar.
- `Notifications` — Tabbed interface for Gmail/Calendar/Coming Soon platforms.
- `404` — Diagnostic terminal card with error metadata. System operational status.

---

## 14. Copy & Tone Patterns

- **Section badges use uppercase monospace** — never title case. Examples: `"SYSTEM ANALYSIS"`, `"SECURITY PROTOCOL"`, `"PROCESS FLOW"`.
- **Status labels follow the same convention** — `"SYSTEM ONLINE"`, `"SYNC ACTIVE"`, `"ENCRYPTED"`, `"DIAGNOSTIC COMPLETE"`, `"REGISTRATION CONFIRMED"`, `"CHAOS DETECTED"`, `"UNIFIED SYSTEM"`.
- **Headings are declarative and benefit-oriented** — "Private by Design", "Why WhatsApp Changes Everything", "Everything You Need In One Interface", "Early Access Exclusive Perks".
- **Body copy is direct technical prose** — avoids marketing superlatives. "Your data stays yours. Enterprise-grade security with zero-knowledge architecture."
- **Demo text uses quoted natural language** — `"Check my emails from sarah@company.com"`, `"Schedule a meeting with John for tomorrow 3pm"`.
- **Error states use system-style language** — `"Resource Not Found"`, `"The requested endpoint could not be located in the system architecture."`

---

## 15. File Structure Convention

```
app/
  layout.tsx              → Root layout (metadata, Navbar, Footer)
  page.tsx                → Home page (section composition)
  globals.css             → CSS custom properties, theme, keyframes
  not-found.tsx           → 404 with system diagnostic card
  middleware.ts            → Auth protection, HTTPS redirect, canonical host
  manifest.ts             → PWA manifest
  opengraph-image.tsx     → Dynamic OG image
  components/
    navbar/Navbar.tsx     → Navigation
    footer/Footer.tsx     → Footer
    hero/Hero.tsx         → Hero section
    modal/Modal.tsx       → Reusable modal
    modal/JoinWaitlist.tsx → Waitlist form
    sections/             → Landing page sections
    notifications/        → Notification tabs (Gmail, Calendar, ComingSoon)
  [route]/page.tsx        → Route pages
  api/                    → API routes
  auth/                   → Auth callback
lib/
  utils.ts                → cn() utility
  types/database.ts       → TypeScript types
  supabase/               → Supabase client
components/               → Shared components
  SVGanim.tsx, Visual.tsx, SynkLoader.tsx, Scroll.tsx, KeyScroll.tsx
```

---

## 16. Design Tokens Summary

| Token | Light | Dark |
|---|---|---|
| Background | `#ffffff` | `#1c1c1f` |
| Surface (card) | `#fafafa → #ffffff` gradient | `#2d2d32` |
| Text primary | `#18181b` (zinc-900) | `#fafafa` (zinc-50) |
| Text secondary | `#52525b` (zinc-600) | `#a1a1aa` (zinc-400) |
| Text muted | `#71717a` (zinc-500) | `#a1a1aa` |
| Border | `#e4e4e7` (zinc-200) | `rgba(255,255,255,0.1)` |
| Button primary bg | `#18181b` (zinc-900) | — |
| Button primary text | `#ffffff` | — |
| Button secondary bg | `#f4f4f5` (zinc-100) | — |
| Status green | `#22c55e` | `#22c55e` |
| WhatsApp green | `#25D366` | `#25D366` |
| Theme color | `#18181b` | — |
| PWA bg | `#ffffff` | — |
| OG image bg | `#0a0a0a` | — |
| OG image text | `#fafafa` | — |

---

*Generated from the SynkList codebase. All patterns extracted from production code as of the `dashboard` branch.*
