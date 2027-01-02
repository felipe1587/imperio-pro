# Império Pro native spatial and lighting engine

## Scope and ownership

The spatial engine is implemented in TypeScript in this package. Its scene
format, transforms, mesh handling, lighting evaluation, CPU rasterizer and
continuity report are owned by Império Pro. It adds no Python runtime, Blender
runtime, hosted service, provider, SDK or runtime package.

The design studies public concepts documented by Blender's Python API (camera,
scene, mesh, material and light properties), the glTF 2.0 scene model, and
physically based rendering literature. Those references are conceptual inputs
only; no third-party implementation is embedded.

## Ten implementation layers

1. Contracts and spatial math — metre units, right-handed coordinates, Y-up,
   vectors, Euler transforms, look-at basis, perspective projection, camera
   clipping and scene validation.
2. Geometry — indexed triangle meshes, mesh/object transforms, world-space
   triangle expansion and stable object/material IDs.
3. Materials — albedo, metallic, roughness, specular response and emissive
   contribution.
4. Light sources — ambient, directional, point, spot and rectangular area lights
   with range, cone, colour and intensity.
5. Shadows and occlusion — ray/triangle visibility, hard shadows, multi-sample
   area-light soft shadows and hemisphere ambient-occlusion samples.
6. Exposure and colour — exposure in EV, approximate Kelvin white balance,
   ACES/Reinhard/linear tone mapping and bounded output.
7. Camera — perspective projection using focal length and sensor width, near/far
   clipping, look-at orientation and focus metadata.
8. Spatial depth — per-pixel depth buffer, world-space interpolation and
   depth-tested triangle rasterization.
9. Lighting continuity — adjacent authored rigs compared by stable light IDs,
   type, intensity, colour, direction, position, exposure and white balance;
   drift is reported and blocks montage.
10. Video integration — a scene can provide a native spatialScene; it is
    rendered locally to a temporary PPM frame, then passed through the existing
    FFmpeg encoding, audio, checkpoint, quality and continuity pipeline.
    Temporary source frames are removed after encoding.

## Honest boundaries

This is a deterministic CPU rasterizer and direct-lighting implementation, not a
production path tracer or GPU renderer. Area-light softness is sampled; ambient
occlusion is sampled; there is no global illumination, physically simulated
volumetrics, texture mapping, skeletal animation, mesh import pipeline,
depth-of-field blur, motion blur, physically calibrated camera response or
automatic reconstruction from ordinary footage. The camera pose is static for
each rendered spatial frame; keyframed 3D camera trajectories are not yet
interpolated. Focus distance and f-stop are preserved as camera metadata but do
not yet generate optical depth-of-field blur.

Lighting continuity compares authored light-rig data. It does not infer physical
lights or shadow direction from an arbitrary input video. The existing pixel
continuity system continues to measure rendered image appearance separately. A
project mixing native 3D scenes and non-3D scenes across a cut cannot claim
authored-rig continuity; the gate reports that missing comparison.

## Scene authoring

A Scene may include spatialScene instead of visual. Spatial scene dimensions
must be between 16 and 4096 pixels. Mesh indices must be valid, IDs unique,
material references resolvable, camera clipping valid, and light parameters
finite. Coordinates are metres, right-handed, Y-up.

## Reference reading

- Blender Python API: https://docs.blender.org/api/current/
- Blender camera API: https://docs.blender.org/api/current/bpy.types.Camera.html
- Blender light API: https://docs.blender.org/api/current/bpy.types.Light.html
- glTF 2.0 specification:
  https://registry.khronos.org/glTF/specs/2.0/glTF-2.0.html

These references do not create runtime dependencies and their source code is not
copied into this implementation.

## Cross-shot spatial continuity and lip-sync timeline

The engine compares consecutive authored spatial scenes using stable object IDs,
world positions and camera pose. The report includes shared and missing objects,
camera drift, per-object drift and a continuity score. Strict thresholds are
opt-in because a cut may intentionally change camera position; missing object
identities are surfaced for editorial review. This is based on authored 3D data
and does not infer geometry from arbitrary 2D footage.

Dialogue lines can carry scene-relative start/end times and ordered viseme cues.
The project compiler converts them into a global timeline with character and
dialogue identities, ready for a compatible local face rig. This is
deterministic authored cue synchronization, not automatic phoneme recognition,
voice-to-viseme inference, facial animation or audio synthesis.
