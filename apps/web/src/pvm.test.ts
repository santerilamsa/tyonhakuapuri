import { afterEach, describe, expect, it, vi } from "vitest";
import { aikaFi, paivaaJaljella, pvmFi } from "./pvm";

afterEach(() => vi.useRealTimers());

describe("pvmFi", () => {
  it("jättää vuoden pois kuluvalta vuodelta", () => {
    vi.useFakeTimers({ now: new Date(2026, 11, 16, 12) });
    expect(pvmFi("2026-12-19")).toBe("19.12.");
    expect(pvmFi("2027-01-05")).toBe("5.1.2027");
  });
});

describe("paivaaJaljella", () => {
  it("laskee päivät paikallisen päivän mukaan", () => {
    vi.useFakeTimers({ now: new Date(2026, 11, 16, 23, 30) });
    expect(paivaaJaljella("2026-12-16")).toBe(0);
    expect(paivaaJaljella("2026-12-19")).toBe(3);
    expect(paivaaJaljella("2026-12-10")).toBe(-6);
  });
});

describe("aikaFi", () => {
  it("palauttaa tuntemattoman muodon sellaisenaan", () => {
    expect(aikaFi("ei aikaa")).toBe("ei aikaa");
  });

  it("muotoilee SQLite- ja ISO-aikaleimat", () => {
    expect(aikaFi("2026-12-16 10:00:00")).not.toBe("2026-12-16 10:00:00");
    expect(aikaFi("2026-12-16T10:00:00.000Z")).toMatch(/2026|26/);
  });
});
