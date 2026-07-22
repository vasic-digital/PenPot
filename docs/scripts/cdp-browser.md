# import/cdp-browser.sh

Start/stop the disposable headless-browser container used by the UI-import
(tokens / SVG) and hydration flows.

- **Usage:** `cdp-browser.sh up|down|status`
- **Why disposable + `--network host`:** containers that late-join an existing
  PenPot compose network get no TCP to stack members (verified quirk); host
  networking sidesteps it. The container is throwaway — no state survives.
- **Why `--shm-size 2g` + `--disable-dev-shm-usage`:** the PenPot workspace
  (render-wasm) crashes the Chromium renderer under the 64MB container
  default /dev/shm; symptoms are CDP commands timing out with low CPU.
- **File inputs:** files injected via `DOM.setFileInputFiles` must be visible
  *inside* the container — expose the consumer's design tree with
  `CDP_MOUNT_HOST=<host dir>` (mounted read-only at `CDP_MOUNT_CONTAINER`,
  default `/design`).
- **Config (env):** `CDP_NAME`, `CDP_PORT` (default 9224), `CDP_IMAGE`,
  `CDP_SHM_SIZE`, `CDP_MOUNT_HOST`, `CDP_MOUNT_CONTAINER`.
