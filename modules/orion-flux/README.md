# OrionORT FLUX.2 Android module

The Android-only Expo module wraps the C API of `stable-diffusion.cpp` and its
pinned source submodule at commit `c48ce0100162b7ee95638844b5d21602b5f7f4fc`.
The upstream `ggml` submodule is pinned by that commit and is the only nested
submodule needed by this CPU-only configuration. No model weights are stored
in this directory, compiled into the APK, or required as assets.

The app downloads the diffusion GGUF, Qwen3 4B GGUF text encoder and VAE from
the official FLUX.2 Klein 4B repository separately to private app storage (about
5.13 GB / 4.77 GiB total). The exact component revisions and SHA-256 values live
in `lib/generator-catalog.ts`. This avoids the earlier Comfy-Org FLUX.2-dev VAE
reference, whose repository declares a non-commercial FLUX license. The native
API accepts the three paths, uses four Euler/FLUX2 sampling steps, and supports
one optional RGB reference image through `ref_images`. Progress and cancellation
are surfaced to React Native. Generated PNG files are written to app-private
storage.

The CMake configuration targets Android `arm64-v8a` only, disables OpenMP and
all accelerator backends, and uses the CPU backend. There is no claim of generic
Android GPU support. `ORION_FLUX_ENABLED` is set to `true` for Android arm64
builds; `ORION_FLUX_VALIDATED` remains `false` because no phone test has been
run. Enabling the generation path does not certify compatibility: loading,
memory use, stability, thermals, speed, and output quality may vary or fail.
The build sandbox currently lacks Android SDK/NDK, and no phone test has been run.

The parent repository must check out the top-level submodule and then initialize
only `ggml` within it; optional upstream frontend, CUDA, WebP, and WebM
submodules are not required by this build. See the Android workflow step added
for this purpose. To choose another upstream revision, update the Git submodule
pointer and this README together, then review its C API/model compatibility and
license before changing the feature configuration.

The upstream runtime and ggml submodule are MIT-licensed. The Android CPU target
also compiles vendored third-party code (including ZIP/miniz, Oniguruma and
utf8proc) and uses the Darts trie in the T5 tokenizer. Their full notices and
source links are catalogued in `assets/license-catalog.json` and reproduced in
`docs/licenses/NOTICE.txt` and the app's Legal screen, alongside the Apache 2.0
license for each FLUX.2/Qwen component.
