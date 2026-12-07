import { describe, expect, it } from "vitest";
import { autocapturePages, cleanEvent, pageAddress } from "./analytics";

const origin = "https://example.test";
const collects = (hash: string) => autocapturePages.some((page) => page.test(`${origin}/${hash}`));

describe("analytics privacy", () => {
  it("collects clicks only on pages without entered text", () => {
    for (const hash of ["", "#/", "#/metodologia", "#/polityka-prywatnosci"])
      expect(collects(hash), hash).toBe(true);
    for (const hash of [
      "#/oferty?q=Jan",
      "#/aplikuj/rola",
      "#/auth/sign-in",
      "#/app/profil",
      "#/app/aplikacje/1/rozmowa",
      "#/app/kandydaci/1",
    ])
      expect(collects(hash), hash).toBe(false);
  });

  it("removes IDs, slugs and search text from addresses", () => {
    expect(pageAddress(`${origin}/`)).toBe(`${origin}/`);
    expect(pageAddress(`${origin}/#/`)).toBe(`${origin}/`);
    expect(pageAddress(`${origin}/?x=Jan#/oferty?q=Jan`)).toBe(`${origin}/#/oferty`);
    expect(pageAddress(`${origin}/#/app/kandydaci/123`)).toBe(`${origin}/#/app`);
  });

  it("cleans every address in an event and keeps the click label", () => {
    const event = cleanEvent(
      {
        uuid: "1",
        event: "$autocapture",
        properties: {
          token: "t",
          $current_url: `${origin}/#/oferty/rola-jan`,
          $set_once: { $initial_current_url: `${origin}/#/oferty?q=Jan` },
          $el_text: "Zobacz oferty",
        },
      },
      origin,
    );
    expect(JSON.stringify(event)).not.toMatch(/jan/i);
    expect(event?.properties.$el_text).toBe("Zobacz oferty");
    expect(event?.properties.$geoip_disable).toBe(true);
  });
});
