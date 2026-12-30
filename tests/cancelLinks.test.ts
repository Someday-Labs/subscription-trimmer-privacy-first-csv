import { describe, it, expect } from "vitest";
import { CANCEL_LINKS, findCancelLink } from "../src/cancelLinks";

describe("cancelLinks", () => {
  it("has about 10 https links", () => {
    expect(CANCEL_LINKS.length).toBeGreaterThanOrEqual(10);
    for (const l of CANCEL_LINKS) expect(l.url).toMatch(/^https:\/\//);
  });
  it("finds known services and returns undefined for unknown ones", () => {
    expect(findCancelLink("Netflix")?.url).toContain("netflix.com");
    expect(findCancelLink("Amazon Prime")?.name).toBe("Amazon Prime");
    expect(findCancelLink("Corner Gym")).toBeUndefined();
  });
});
