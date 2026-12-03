import { describe, expect, it } from "vitest";
import { createArrearEngine } from "./arrear-engine";

const engine = createArrearEngine({
  daRates: [{ id: "da", fromDate: "2020-01-01", toDate: "2021-06-30", rate: 17 } as any],
  hraRates: [{ id: "hra", fromDate: "2017-07-01", rate: 16, daRateFrom: 0, daRateTo: 24, cityClass: "Y" } as any],
  npaRates: [],
  taRates: [],
  da6thRates: [],
  sixthCpcConfig: {} as any,
  da5thRates: [],
  fifthCpcConfig: {} as any,
});

const side = (basicPay: number) => ({
  cpc: "7th",
  payLevel: "2",
  basicPay,
  daApplicable: true,
  hraApplicable: true,
  npaApplicable: false,
  taApplicable: false,
});

describe("Academic Level 15 (Senior Professor)", () => {
  const al15 = (cpc: string, basicPay: number) => ({
    cpc,
    payLevel: "AL-15",
    basicPay,
    incrementMonth: "7",
    daApplicable: false,
    hraApplicable: false,
    npaApplicable: false,
    taApplicable: false,
  });

  it("7th CPC: annual increment moves along the AL-15 cells and stops at 2,24,100", () => {
    const { rows } = engine.generatePeriodRows({
      fromDate: new Date(2021, 0, 1),
      toDate: new Date(2023, 11, 31),
      paid: al15("7th", 211300),
      toBePaid: al15("7th", 211300),
    } as any);
    const basicOf = (m: string) => rows.find((r) => r.month === m)!.due.basic;
    expect(basicOf("Jun 21")).toBe(211300);
    expect(basicOf("Jul 21")).toBe(217600);
    expect(basicOf("Jul 22")).toBe(224100);
    expect(basicOf("Jul 23")).toBe(224100); // maximum of the Level
  });

  it("6th CPC HAG 67000-79000: 3% increment, capped at 79000", () => {
    const { rows } = engine.generatePeriodRows({
      fromDate: new Date(2013, 0, 1),
      toDate: new Date(2015, 11, 31),
      paid: al15("6th", 74000),
      toBePaid: al15("6th", 74000),
    } as any);
    const basicOf = (m: string) => rows.find((r) => r.month === m)!.drawn.basic;
    expect(basicOf("Jul 13")).toBe(76220); // 74000 + 2220
    expect(basicOf("Jul 14")).toBe(78510); // 76220 + 2290 (2286.6 -> 2286 -> 2290)
    expect(basicOf("Jul 15")).toBe(79000); // capped at the HAG maximum
  });
});

describe("partial month: allowances on rounded basic", () => {
  it("27-30 Sep 2020: basic 31100 -> 4147, DA 705, HRA 664", () => {
    const { rows } = engine.generatePeriodRows({
      fromDate: new Date(2020, 8, 27),
      toDate: new Date(2020, 8, 30),
      paid: side(31100),
      toBePaid: side(32000),
    } as any);
    expect(rows).toHaveLength(1);
    const { drawn, due } = rows[0];
    expect(drawn.basic).toBe(4147); // 31100 x 4/30 = 4146.67
    expect(drawn.da).toBe(705); // 4147 x 17%
    expect(drawn.hra).toBe(664); // 4147 x 16% = 663.52 (was 663 when worked on the unrounded basic)
    expect(due.basic).toBe(4267);
    expect(due.hra).toBe(683); // 4267 x 16% = 682.72
  });
});
