---
name: ETF Overlap Analyzer
description: Two lit discs cross on a midnight field; the area they share is the overlap.
colors:
  night: "#070d22"
  ink: "#0c1838"
  cobalt: "#3b5bdb"
  dusty-plum: "#a8788f"
  slate: "#55607e"
  moonlight: "#d3dcf2"
  mist-line: "#e0e5ef"
  pale-ground: "#f4f6fa"
  white: "#ffffff"
  alert: "#b4232c"
typography:
  display:
    fontFamily: "Onest, ui-sans-serif, system-ui, sans-serif"
    fontSize: "5.5rem"
    fontWeight: 400
    lineHeight: 1.03
    letterSpacing: "-0.04em"
  headline:
    fontFamily: "Onest, ui-sans-serif, system-ui, sans-serif"
    fontSize: "3rem"
    fontWeight: 500
    lineHeight: 1.12
    letterSpacing: "-0.03em"
  title:
    fontFamily: "Onest, ui-sans-serif, system-ui, sans-serif"
    fontSize: "1.875rem"
    fontWeight: 500
    lineHeight: 1.12
    letterSpacing: "-0.03em"
  body:
    fontFamily: "Onest, ui-sans-serif, system-ui, sans-serif"
    fontSize: "1.125rem"
    fontWeight: 400
    lineHeight: 1.625
rounded:
  panel: "1.75rem"
  full: "9999px"
components:
  button-primary:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.white}"
    rounded: "{rounded.full}"
    padding: "0 32px"
  button-on-night:
    backgroundColor: "{colors.white}"
    textColor: "{colors.ink}"
    rounded: "{rounded.full}"
    padding: "16px 32px"
  result-sheet:
    backgroundColor: "{colors.white}"
    textColor: "{colors.ink}"
    rounded: "{rounded.panel}"
    padding: "64px"
---

# Design System: ETF Overlap Analyzer

## Overview

**Creative North Star: "Where two lights meet"**

A midnight field holds two dark discs, each lit along its edge: cobalt on the left, plum on the right. Where the edges cross, the light turns warm. The area inside both is the overlap, so the picture is the product's own idea rather than decoration. Everything around it stays calm: white surfaces, navy ink, one typeface.

The owner rejected an earlier look built on flat, playful colour shapes, and asked for calmer colours, a darker blue and a better blend.

**Key Characteristics:**
- An opening screen for the explanation alone, then the form, then the analysis
- Deep blue opening and closing screens, with pale and white surfaces between them
- White rounded controls and one large white result sheet
- Colour carries meaning: first fund, second fund, shared

## Colors

Dark blue leads; plum and warmth stay quiet.

### Primary
- **Ink** (#0c1838): text, primary buttons, and everything the two funds share.
- **Night** (#070d22): the base of the light field.

### Secondary
- **Cobalt** (#3b5bdb): always the first fund; also focus rings and text selection.
- **Dusty Plum** (#a8788f): always the second fund.

### Neutral
- **Slate** (#55607e): secondary text on light surfaces.
- **Moonlight** (#d3dcf2): secondary text on the night field.
- **Mist Line** (#e0e5ef), **Pale Ground** (#f4f6fa), **White** (#ffffff): dividers, page, surfaces.
- **Alert** (#b4232c): error messages, always on white.

### Named Rules
**The Two Funds Rule.** Cobalt is the first fund, plum the second, ink the part in both, on every chart.

**The Readable Light Rule.** Text over the light keeps at least 4.5:1 contrast, or 3:1 for headings, and the bright crossing never sits behind words.

## Typography

**Display and Body Font:** Onest. One family; size and weight do the work.

### Hierarchy
- **Display** (400, 2.25rem to 5.5rem, 1.03): page headline, form heading and closing line.
- **Score** (400, 5.25rem to 10rem, 0.9): the overlap percentage only.
- **Headline** (500, 2.25rem to 3rem): explanatory section headings.
- **Title** (500, 1.5rem to 1.875rem): headings inside the result sheet.
- **Body** (400, 1rem to 1.25rem): text, kept to about 30 to 40rem wide.

### Named Rules
**The Answer Rule.** In every table, the row's name and its answer are semibold ink; the figures used to work it out are regular slate. Weight never signals a hidden threshold.

## Layout

Content sits in an 84rem container with 20px side padding on phones and 40px from 640px. The opening screen fills the viewport and holds only the headline, one paragraph and one button. The form has its own screen below it and is 60rem wide. The result sheet overlaps the bottom of the night field by 7rem. Sections inside the sheet are 4rem apart on phones and 6rem from 640px. The form becomes one row at 768px; two-column sections begin at 1024px.

## Elevation & Depth

Depth is reserved for two objects: the form and the result sheet.

**Shadow Vocabulary**
- **Form** (`0 32px 64px -24px rgb(3 7 22 / 0.7)`): lifts the form off the night field.
- **Sheet** (`0 40px 80px -48px rgb(12 24 56 / 0.35)`): grounds the result sheet.

## Shapes

Controls are fully rounded. Large surfaces use generous corners (1.75rem). Charts use small or round ends. Dividers are single thin lines.

## Components

### Comparison form
One white pill with two fields and a primary button. Typing in a field opens a white list of matching funds, ticker in semibold ink and name in slate, above everything else; on phones the fields sit side by side above a full-width button. The active field tints pale blue and the whole form gains a ring. Errors appear below it in Alert on white.

### Buttons
Ink on light surfaces, white on the night field. Hover lightens ink to #1c2f66. The busy state shows a spinner and "Comparing…".

### Example pairs
Small translucent night pills below the form; hover makes them solid. Choosing one runs the comparison.

### Result sheet
Score, verdict and overlap bar first, then shared holdings (ten at first, all on request, with a search), what only one fund holds, and the industry mix. Beside the score, two or three plain sentences say what it means, without advice. It shows a dated, labelled example until a visitor runs a comparison. While one runs it fades, and after 0.3 seconds quiet placeholders take its place. A new result scrolls into view and its heading takes focus.

### Industry chart
One row per industry, with a thin cobalt bar above a thin plum bar on a shared scale and both percentages in ink. Each row is a button. The chosen row is tinted pale; its largest holdings appear in a pale panel beside the chart, or directly under the row below 1024px. Pointing previews, clicking or tapping keeps. Two pills order the rows by size or by gap.

### Meeting Light (signature)
A canvas behind the opening screen and the form. On arrival the discs slide in from the sides and only their upper edges show, like two horizons. Scrolling pulls back until both whole discs frame the form. They draw together while comparing and settle at the measured overlap. A pause button stops the motion. Without WebGL a static gradient stands in; with reduced motion it holds still.

## Do's and Don'ts

### Do:
- **Do** keep blue dominant on the night field and the warm light close to where the discs cross.
- **Do** date and label any example figures.
- **Do** use ink for shared values on every chart.

### Don't:
- **Don't** use flat, playful colour shapes as the page's main visual.
- **Don't** use cobalt or plum for anything that could be mistaken for a fund.
- **Don't** add a second typeface.
