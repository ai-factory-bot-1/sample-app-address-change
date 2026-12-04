---
requirement: REQ-1
title: Show application count in list toolbar
version: 1
basedOn:
  - CAP-ACCOUNT
  - CAP-SEARCH
items:
  - id: S01
    change: modify
    covers:
      - CAP-ACCOUNT-B10
      - CAP-SEARCH-B12
    source: ai
    text: The system shows the number of applications matching the current filters
      next to the application list filter controls as an application count
      rather than a shown-versus-total count.
---

# REQ-1: Show application count in list toolbar

Spec version 1.

### S01 · modify · CAP-ACCOUNT-B10, CAP-SEARCH-B12

The system shows the number of applications matching the current filters next to the application list filter controls as an application count rather than a shown-versus-total count.
