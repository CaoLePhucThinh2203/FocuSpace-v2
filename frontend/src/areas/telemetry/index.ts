import type { AreaModule } from "../../lib/areas";
import { registerAnalytics } from "../../lib/analytics";
import { initObservability, track, trackPage } from "./observability";

/** Cắm module telemetry vào base: bật GA4 + Sentry và nhận sự kiện track/trackPage từ các trang. */
export const area: AreaModule = {
  name: "telemetry",
  setup() {
    initObservability();
    registerAnalytics({ track, trackPage });
  },
};