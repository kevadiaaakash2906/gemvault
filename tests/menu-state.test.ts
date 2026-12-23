import { describe, expect, it } from "vitest";
import { readMenuState } from "@/lib/menu-state";

describe("readMenuState", () => {
  it("reads what was saved", () => expect(readMenuState('{"rail":true,"open":["/dashboard/orders"]}')).toEqual({ rail: true, open: ["/dashboard/orders"] }));
  it("starts plain when the cookie is missing or damaged", () => {
    for (const v of [undefined, "", "{", "null", "7", '{"rail":"yes","open":"x"}']) expect(readMenuState(v)).toEqual({ rail: false, open: [] });
    expect(readMenuState('{"open":[1,"Settings",null]}')).toEqual({ rail: false, open: ["Settings"] });
  });
});
