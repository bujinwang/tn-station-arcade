# TN Station Arcade — gamified 3D station UI prototype

A prototype built in December 2026 exploring a game-like, 3D "arcade" front end for Technology North's document and film digitization operator workflows (document digitization, film digitization, data entry, body cam).

**Live demos:**
- https://bujinwang.github.io/tn-station-arcade/ — the standalone 3D web build (Three.js). Add `?redact=law` or `?redact=video` for the redaction exercises.
- https://bujinwang.github.io/tn-station-arcade/unity/ — the **Unity 6.3 WebGL build** of the same training concept, compiled from `StationArcade/` with `Station/Build/Web` (`StationBuild.Web`).

All work items, schedules, scan results, cases, names and scores are synthetic. There is no account, backend, scanner, printer or network call; keep real records out of the simulator.

## What is in this repo

| Path | What it is |
| --- | --- |
| `docs/` | The web build served by GitHub Pages (same files as `StationWeb/dist/`). |
| `StationWeb/` | Source of the web version: Three.js + Canvas 2D, 15 simulated stations, XP/levels, sound cues, redaction exercises. `node --test` runs its unit tests. See `StationWeb/README.md`. |
| `StationArcade/` | Native **Unity 6.3** (`6000.3.0f1`) project of the same training concept: C# builds the scene at runtime, built-in render pipeline, self-contained audio synthesis, no downloaded art. Open with Unity Hub / `Open-Station.command`. See `StationArcade/README.md`. |
| `audisium-orbit/` | Earlier iteration of the web prototype (Orbit). |
| `outputs/` | Packaged snapshots from the build session: standalone HTML files, walkthrough/preview MP4s, Unity `.zip` packages, PNG screenshots. |

## What was left out

The internal integration patches that wired this prototype into a private application's navigation, and the private application's source, are **not** part of this repository. Everything here is standalone.

## Coverage

Document digitization (cover, preparation, scanning, verification, quality control), film digitization (receiving, preparation, scan, processing, quality control), data entry, body cam (import, cases, statistics); plus a redaction exercise set using fictional EPS training scenarios.

## Licences

Third-party licences (Three.js, Lucide icons, QR encoder) are vendored under `StationWeb/dist/vendor/` and `docs/vendor/`. No licence is granted for the Technology North name or marks.
