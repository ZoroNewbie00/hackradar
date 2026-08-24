import { describe, it, expect } from "vitest";
import { City, HackathonGenre, HackathonStatus, LocationType, DataSource } from "@prisma/client";

/**
 * The API's query validators used to retype these enums by hand, and drifted:
 * the city list had MUMBAI twice and omitted DELHI and NATIONAL, so filtering
 * by either of those valid values returned 400. They are derived from the
 * generated Prisma client now; these tests fail if the schema grows a value
 * that the client hasn't been regenerated for.
 */
describe("prisma enums", () => {
  it("City covers every city the app filters by", () => {
    expect(Object.keys(City).sort()).toEqual(
      ["DELHI", "MUMBAI", "NATIONAL", "NAVI_MUMBAI", "OTHER", "PUNE"]
    );
  });

  it("City has no duplicate values", () => {
    const values = Object.values(City);
    expect(new Set(values).size).toBe(values.length);
  });

  it("HackathonGenre includes CTF", () => {
    // CTF was added late and was missing from several hand-written lists.
    expect(Object.keys(HackathonGenre)).toContain("CTF");
    expect(Object.keys(HackathonGenre)).toHaveLength(9);
  });

  it("HackathonStatus covers the full lifecycle", () => {
    expect(Object.keys(HackathonStatus).sort()).toEqual(
      [
        "CANCELLED", "CLOSED", "ONGOING", "REGISTRATION_CLOSING_SOON",
        "REGISTRATION_OPEN", "RESULTS_PENDING", "UPCOMING",
      ]
    );
  });

  it("LocationType and DataSource match the schema", () => {
    expect(Object.keys(LocationType).sort()).toEqual(["HYBRID", "OFFLINE", "ONLINE"]);
    expect(Object.keys(DataSource)).toContain("CTFTIME");
  });
});
