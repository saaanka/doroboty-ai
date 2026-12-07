import type { CaptureResult } from "posthog-js";

// Set only in the production context of netlify.toml. The key is public by design: it can
// send events, but not read them. Without it nothing is loaded or sent.
const key: string | undefined = import.meta.env.VITE_POSTHOG_KEY;
export const analyticsEnabled = Boolean(key);

// Clicks are collected only on pages that show no text entered by a person.
export const autocapturePages = [/^[^#]*(#\/?)?$/, /#\/metodologia$/, /#\/polityka-prywatnosci$/];

/** Keeps the page section, and drops record IDs, offer slugs and search text. */
export function pageAddress(address: string) {
  const [page, hash = ""] = address.split("#");
  const section = hash.split(/[/?#]/)[1];
  return page.split("?")[0] + (section ? `#/${section}` : "");
}

function cleanAddresses(properties: Record<string, unknown> | undefined, origin: string) {
  for (const [name, value] of Object.entries(properties ?? {}))
    if (typeof value === "string" && value.startsWith(origin))
      properties![name] = pageAddress(value);
}

export function cleanEvent(event: CaptureResult | null, origin: string) {
  if (!event) return null;
  for (const properties of [
    event.properties,
    event.$set,
    event.$set_once,
    event.properties.$set,
    event.properties.$set_once,
  ])
    cleanAddresses(properties, origin);
  event.properties.$geoip_disable = true;
  return event;
}

export async function startAnalytics() {
  if (!key) return;
  try {
    const { posthog } = await import("posthog-js/dist/module.no-external");
    posthog.init(key, {
      api_host: "https://eu.i.posthog.com",
      ui_host: "https://eu.posthog.com",
      persistence: "memory",
      person_profiles: "never",
      capture_pageview: true,
      capture_pageleave: false,
      autocapture: {
        dom_event_allowlist: ["click"],
        element_allowlist: ["a", "button"],
        url_allowlist: autocapturePages,
      },
      mask_all_element_attributes: true,
      rageclick: false,
      capture_dead_clicks: false,
      capture_exceptions: false,
      capture_heatmaps: false,
      capture_performance: false,
      disable_session_recording: true,
      disable_surveys: true,
      advanced_disable_flags: true,
      before_send: (event) => cleanEvent(event, window.location.origin),
    });
  } catch {
    // Analytics must never stop the prototype, for example when a browser blocks it.
  }
}
