# Native visual continuity — reference map and implementation contract

## Purpose

This document records how public technical references inform the Império Pro
Video Engine without turning those references into runtime dependencies. The
product implementation remains owned by this repository and runs in its existing
TypeScript/Node.js runtime.

**Non-goals:** adding Python, Python packages, a provider abstraction, hosted
inference, a model download path, a second media engine, or a new runtime
dependency.

## Reference sources and what we take from them

These sources are study material. Their APIs and implementations are not
imported by the engine.

| Reference                                                                                                | Concepts studied                                                               | Native Império Pro application                                                                                         |
| -------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------- |
| [Python standard library: pathlib](https://docs.python.org/3/library/pathlib.html)                       | Explicit path handling and filesystem boundaries                               | `node:path` and `node:fs/promises`; local canonical references are resolved and checked as files                       |
| [Python standard library: subprocess](https://docs.python.org/3/library/subprocess.html)                 | Safe process invocation, argument separation, bounded execution                | Node `execFile` with argument arrays; no shell interpolation for media commands                                        |
| [Python standard library: hashlib](https://docs.python.org/3/library/hashlib.html)                       | Content fingerprints and integrity checks                                      | Node `node:crypto` SHA-256 for canonical references and render artifacts                                               |
| [Python standard library: concurrent.futures](https://docs.python.org/3/library/concurrent.futures.html) | Bounded parallel work and failure collection                                   | Existing TypeScript render workers, bounded concurrency and awaited worker completion                                  |
| [Python standard library: tempfile](https://docs.python.org/3/library/tempfile.html)                     | Isolated temporary artifacts and cleanup                                       | Node `node:fs/promises` temporary directories with guaranteed cleanup                                                  |
| [Python standard library: logging](https://docs.python.org/3/library/logging.html)                       | Structured diagnostics                                                         | Stable report fields, scene/anchor identifiers and actionable issue messages                                           |
| [Python standard library: unittest](https://docs.python.org/3/library/unittest.html)                     | Deterministic unit and fixture-based testing                                   | Existing Vitest suite and synthetic local media fixtures                                                               |
| [Blender Python API](https://docs.blender.org/api/current/)                                              | Camera, scene, object, material and lighting concepts                          | Shot-size, camera movement, setting and visual-anchor contracts; no Blender runtime required                           |
| [MoviePy documentation](https://zulko.github.io/moviepy/)                                                | Clip timing, frame sampling, composition and transitions                       | Existing scene timeline, sampling points, native render orchestration                                                  |
| [Manim documentation](https://docs.manim.community/)                                                     | Deterministic scene composition and staged visual changes                      | Scene/shot planning and repeatable production contracts; not a rendering dependency                                    |
| [OpenCV documentation](https://docs.opencv.org/)                                                         | Image regions, color spaces, histograms, gradients and structural measurements | TypeScript-owned RGB signature extraction and comparison metrics; no OpenCV package                                    |
| [FFmpeg filters documentation](https://ffmpeg.org/ffmpeg-filters.html)                                   | Media decoding, crop/scale, frame selection and filter semantics               | Existing local FFmpeg executable is used as the codec/decoder boundary; analysis and scoring are owned by this package |

## Production scenarios translated into contracts

| Scenario                          | Canonical data                                                | What is compared or enforced                                                                                                                                               | Honest capability boundary                                                                                                 |
| --------------------------------- | ------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------- |
| Character appearance across shots | Character reference image and manually registered face region | RGB distribution, luminance, contrast, edges and coarse spatial structure                                                                                                  | Detects visual appearance drift in the selected region; does not identify a person                                         |
| Wardrobe continuity               | Canonical costume reference and garment region                | Color distribution and appearance signature                                                                                                                                | Does not recognize garment classes or accessories semantically                                                             |
| Lighting continuity               | Canonical frame/lighting reference and corresponding region   | Luminance, contrast, edge strength and color balance                                                                                                                       | Measures image appearance; does not infer physical light sources                                                           |
| Location continuity               | Canonical setting image and region                            | Color and spatial appearance signature                                                                                                                                     | Does not understand room identity or scene semantics                                                                       |
| Prop/object continuity            | Canonical prop image and manually registered region           | Appearance signature and threshold                                                                                                                                         | Does not detect or classify an unregistered object                                                                         |
| Continuity within a source clip   | Three configurable temporal samples based on source duration  | Each sample is compared to the canonical anchor; a manually registered normalized region can be spatially matched across samples with normalized position and displacement | Does not semantically detect subjects, resolve complex occlusions, or track regions whose appearance changes substantially |
| Final production gate             | Per-anchor results plus scene/media integrity                 | Any failed or unreadable configured anchor blocks final assembly                                                                                                           | No anchors means no semantic continuity claim; report says what was actually evaluated                                     |

## Current implementation contract

- Anchors are explicit, local and canonical: `SceneVisualAnchor` references a
  local image and an optional normalized region.
- Supported anchor categories are `face`, `wardrobe`, `lighting`, `setting` and
  `object`.
- A source video is sampled at configurable fractions of its actual probed
  duration. Still images are evaluated once.
- The native TypeScript module extracts a deterministic 32×32 RGB signature and
  computes channel histograms, luminance, contrast, edge strength, coarse
  spatial structure and chroma.
- Every result contains its scene ID, anchor ID, category, sample time,
  per-metric scores, combined score and configured threshold.
- Missing/unreadable references, malformed regions and failed comparisons fail
  closed when anchors are configured.
- The render result carries the visual report; the existing CLI JSON output and
  MCP render response expose that report without a second implementation.
- No configured anchors means the report has zero evaluated samples. This must
  never be described as successful semantic recognition.

## Deliberate future boundary

True semantic identity and object recognition require a separately designed,
locally owned capability with its own model/runtime/licensing/resource decision.
It must not be simulated by lowering pixel thresholds or by relabeling image
signatures as facial recognition. The current phase improves measurable visual
continuity while preserving that boundary.
