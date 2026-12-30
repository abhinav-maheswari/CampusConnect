---
name: "CampusConnect Design System"
description: "A clean, modern SaaS design system for college event management with crisp royal blue and indigo accents, high-legibility typography, and structured dashboard surfaces."
---

## Overview

CampusConnect embodies an organized, energetic, and trustworthy collegiate SaaS aesthetic. Designed for students, event organizers, and university administrators, the interface balances airy white workspaces with authoritative royal blue and deep indigo accents. Cards, tables, and interactive controls use generous rounded corners, crisp hairline borders, and subtle ambient elevation so dense event schedules and participant rosters remain effortless to scan.

## Colors

The palette pairs a high-contrast Royal Blue primary (`#004AC6`) and vibrant Cobalt container (`#2563EB`) with a Deep Indigo secondary (`#4B41E1`) for role highlights, active states, and category accents. Surfaces stay bright and clean (`#FFFFFF` cards over a `#FAF8FF` canvas and `#F3F3FE` subtle tint containers).

- **Primary:** Royal Blue (`#004AC6`) for primary actions, active navigation states, and key interactive controls.
- **Secondary:** Deep Indigo (`#4B41E1`) for organizer/admin accents, secondary badges, and analytical highlights.
- **Status:** Semantic green, amber, and red tokens reserved strictly for registration status, capacity warnings, and destructive actions.

```yaml
colors:
  success: "#15803D"
  on-success: "#FFFFFF"
  success-container: "#DCFCE7"
  on-success-container: "#14532D"
  warning: "#B45309"
  on-warning: "#FFFFFF"
  warning-container: "#FEF3C7"
  on-warning-container: "#78350F"
  light:
    primary: "#004AC6"
    on-primary: "#FFFFFF"
    primary-container: "#2563EB"
    on-primary-container: "#EEEFFF"
    secondary: "#4B41E1"
    on-secondary: "#FFFFFF"
    secondary-container: "#645EFB"
    on-secondary-container: "#FFFBFF"
    tertiary: "#943700"
    on-tertiary: "#FFFFFF"
    tertiary-container: "#BC4800"
    on-tertiary-container: "#FFEDE6"
    error: "#BA1A1A"
    on-error: "#FFFFFF"
    error-container: "#FFDAD6"
    on-error-container: "#93000A"
    background: "#FAF8FF"
    on-background: "#191B23"
    surface: "#FAF8FF"
    surface-dim: "#D9D9E5"
    surface-bright: "#FAF8FF"
    surface-container-lowest: "#FFFFFF"
    surface-container-low: "#F3F3FE"
    surface-container: "#EDEDF9"
    surface-container-high: "#E7E7F3"
    surface-container-highest: "#E1E2ED"
    on-surface: "#191B23"
    surface-variant: "#DFE1F4"
    on-surface-variant: "#434655"
    outline: "#737686"
    outline-variant: "#C3C6D7"
    inverse-surface: "#2E3039"
    inverse-on-surface: "#F0F0FB"
    inverse-primary: "#B4C5FF"
  dark:
    primary: "#B4C5FF"
    on-primary: "#002A78"
    primary-container: "#2563EB"
    on-primary-container: "#EEEFFF"
    secondary: "#C3C0FF"
    on-secondary: "#1D00A5"
    secondary-container: "#3626CE"
    on-secondary-container: "#B3B1FF"
    tertiary: "#FFB596"
    on-tertiary: "#581E00"
    tertiary-container: "#BC4800"
    on-tertiary-container: "#FFEDE6"
    error: "#FFB4AB"
    on-error: "#690005"
    error-container: "#93000A"
    on-error-container: "#FFDAD6"
    background: "#11131B"
    on-background: "#E1E2ED"
    surface: "#11131B"
    surface-dim: "#11131B"
    surface-bright: "#373942"
    surface-container-lowest: "#0C0E16"
    surface-container-low: "#191B23"
    surface-container: "#1D1F27"
    surface-container-high: "#282A32"
    surface-container-highest: "#32343D"
    on-surface: "#E1E2ED"
    surface-variant: "#434655"
    on-surface-variant: "#C3C6D7"
    outline: "#8D90A0"
    outline-variant: "#434655"
    inverse-surface: "#E1E2ED"
    inverse-on-surface: "#2E3039"
    inverse-primary: "#0053DB"
```

## Typography

CampusConnect pairs **Jost** for geometric, confident headings and KPI metrics with **Instrument Sans** for crisp, readable body copy, form labels, and table cells. **Source Code Pro** is used for event IDs, registration codes, and tabular numeric identifiers.

```yaml
typography:
  display-lg:
    fontFamily: "Jost"
    fontSize: 36px
    fontWeight: 700
    lineHeight: 44px
    letterSpacing: -0.5px
  display-lg-mobile:
    fontFamily: "Jost"
    fontSize: 28px
    fontWeight: 700
    lineHeight: 34px
    letterSpacing: -0.25px
  headline-lg:
    fontFamily: "Jost"
    fontSize: 28px
    fontWeight: 600
    lineHeight: 34px
    letterSpacing: -0.25px
  headline-md:
    fontFamily: "Jost"
    fontSize: 22px
    fontWeight: 600
    lineHeight: 28px
    letterSpacing: -0.15px
  headline-sm:
    fontFamily: "Jost"
    fontSize: 18px
    fontWeight: 600
    lineHeight: 24px
    letterSpacing: 0px
  title-md:
    fontFamily: "Instrument Sans"
    fontSize: 16px
    fontWeight: 600
    lineHeight: 22px
    letterSpacing: 0px
  body-lg:
    fontFamily: "Instrument Sans"
    fontSize: 16px
    fontWeight: 400
    lineHeight: 24px
    letterSpacing: 0px
  body-md:
    fontFamily: "Instrument Sans"
    fontSize: 14px
    fontWeight: 400
    lineHeight: 20px
    letterSpacing: 0px
  body-sm:
    fontFamily: "Instrument Sans"
    fontSize: 12px
    fontWeight: 400
    lineHeight: 18px
    letterSpacing: 0.1px
  label-lg:
    fontFamily: "Instrument Sans"
    fontSize: 14px
    fontWeight: 600
    lineHeight: 20px
    letterSpacing: 0.1px
  label-md:
    fontFamily: "Instrument Sans"
    fontSize: 12px
    fontWeight: 600
    lineHeight: 16px
    letterSpacing: 0.2px
  label-sm:
    fontFamily: "Instrument Sans"
    fontSize: 12px
    fontWeight: 600
    lineHeight: 14px
    letterSpacing: 0.3px
  mono-sm:
    fontFamily: "Source Code Pro"
    fontSize: 12px
    fontWeight: 500
    lineHeight: 16px
    letterSpacing: 0px
```

## Layout & Spacing

The application uses a persistent left sidebar (`256px` on desktop, collapsible drawer on tablet/mobile) paired with a sticky `64px` top header bar containing the CampusConnect brand mark, contextual search or page indicator, and the global Role Switcher dropdown in the top-right corner. Main content sits on a 12-column fluid grid inside a max-width `1280px` container with `24px` page padding on desktop and `16px` on mobile. Spacing follows a strict `4px` / `8px` scale.

```yaml
spacing:
  gutter-xs: 4px
  gutter-sm: 8px
  gutter-md: 16px
  gutter-lg: 24px
  gutter-xl: 32px
  section: 40px
  page-margin: 24px
```

## Elevation & Depth

Hierarchy relies on crisp tonal separation (`#FFFFFF` cards over `#FAF8FF` page background) paired with subtle `1px` `outline-variant` borders and soft ambient shadows (`0 1px 3px rgba(25, 27, 35, 0.06), 0 4px 12px rgba(0, 74, 198, 0.04)`). Interactive cards elevate gently on hover. Modals and dropdowns use a higher elevation tier with a `scrim` backdrop.

## Shapes

Rounded corners soften the data-dense dashboard experience while maintaining a crisp SaaS structure. Cards use `16px` (`lg`), form inputs and buttons use `8px` (`DEFAULT`) or `12px` (`md`), and status pills/avatars use `full`.

```yaml
rounded:
  sm: 4px
  DEFAULT: 8px
  md: 12px
  lg: 16px
  xl: 24px
  full: 9999px
```

## Motion & Micro-interaction

Motion is crisp and purposeful. Hover states and role-switcher transitions land in `120ms` to `180ms` so switching between Student, Organizer, and Admin views feels instantaneous. Drawers and modals enter smoothly over `220ms` with deceleration easing. All animations respect `prefers-reduced-motion` and animate only `transform`, `opacity`, and color.

```yaml
motion:
  state-change:
    duration: 120ms
    delay: 0ms
    timingFunction: ease-out
  surface-enter:
    duration: 220ms
    delay: 0ms
    timingFunction: cubic-bezier(0.2, 0, 0, 1)
  surface-exit:
    duration: 150ms
    delay: 0ms
    timingFunction: cubic-bezier(0.3, 0, 1, 1)
```

## Voice & Content Strategy

- **Tone of voice:** Clear, encouraging, and administrative-ready — helpful for students discovering campus life, efficient for organizers managing logistics.
- **Capitalisation:** Sentence case for body copy, descriptions, and form labels; Title Case for navigation items, event titles, and primary KPI headers.
- **Button and action labels:** Action-oriented verb phrases (`Register Now`, `Create Event`, `View Details`, `Export Roster`, `Manage Event`).
- **Numbers and dates:** Use `tabular-nums` on all counts, capacities (`142 / 200`), and dates (`Oct 24, 2026 · 2:00 PM`).

## Components

Component implementations live as individual HTML sticker sheet files in
`components/`. Each file contains the canonical, styled HTML components with
`<!-- COMPONENT: name -->` comment markers. Read each file before use.

- **Badge** → `@components/badge.html` — `badge-numeric`, `badge-dot`
- **Button** → `@components/button.html` — `button-primary`, `button-icon`, `button-with-icon`
- **Card** → `@components/card.html` — `card-elevated`, `card-action`, `card-interactive`, `card-interactive-2`
- **Input Field** → `@components/input-field.html` — `input-field-text`, `input-field-icon`
- **Table** → `@components/table.html` — `table-standard`, `table-interactive`, `table-selectable`
