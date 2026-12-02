# FlowImage Architecture (`src/lib/production/flow-image.ts`)

- **Target Weights:** `black-forest-labs/FLUX.1-schnell` (Apache 2.0, `>=16 GB` CUDA VRAM). `FLUX.1-dev` (`flux_dev_non_commercial`) blocked in Commercial SaaS mode.
- **Security & Resource Controls:** Allowlisted server workflows (`COMFYUI_ALLOWED_WORKFLOWS` only — rejects untrusted user graphs), loopback ComfyUI endpoint verification (`127.0.0.1:8188`), step/dimension validation.
- **Local Status:** Adapter tested (`hardware_insufficient` on Intel iGPU host).
