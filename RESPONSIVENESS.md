# Responsive frontend

SL Gym&Fit uses mobile-first layouts. Mobile screens prioritize the current task, tablet screens introduce supporting columns where useful, and desktop screens add persistent navigation and wider operational comparisons.

## Target viewports

| Device class | Verification widths | Intended behavior |
| --- | --- | --- |
| Small mobile | 320px and 360px | Single-column forms/cards, compact spacing, full-width content, collapsible navigation and wrapped actions |
| Common mobile | 390px and 430px | Touch-sized controls, readable dialogs, no page-level horizontal overflow |
| Tablet | 768px and 1024px | Two-column forms/cards where they remain readable; public menu remains compact until sufficient width exists |
| Desktop | 1280px and 1440px | Persistent workspace navigation, multi-column dashboards, charts and comparison tables |

## Layout rules

- Public and authenticated navigation collapse independently. The authenticated menu does not place the complete administrator navigation above every mobile task.
- Containers use fluid side padding. Headings wrap, cards have `min-width: 0`, and grids begin as one column.
- Forms only add columns at `sm` or `md` breakpoints. Primary actions remain reachable and action groups wrap.
- Buttons and navigation links provide at least a 44px mobile target height.
- Data tables remain semantic tables inside labelled, keyboard-focusable horizontal scroll regions. Operational filters and summaries remain outside the scroll region.
- Dialogs retain a viewport gutter, use a smaller mobile radius/padding, cap their height with dynamic viewport units and scroll internally.
- Dashboard charts use fluid widths and do not rely on hover for their values or labels.
- Decorative hero artwork reduces prominence on mobile so it does not compete with headings and calls to action.

## Verification checklist

At each target width, check:

1. navigation can open, close and navigate without trapping content;
2. there is no page-level horizontal scrolling;
3. forms preserve label/control/error relationships and the keyboard does not cover the active action;
4. tables scroll within their labelled region;
5. modals fit the visible viewport and expose their close/action controls;
6. loading, empty and error states fit without clipped text;
7. primary actions are touch-sized and do not overlap;
8. mobile content order matches task priority rather than desktop column order.

Automated component tests cover navigation interaction and feature behavior. A real-browser visual pass at the widths above remains required whenever browser automation or a physical-device lab is available.
