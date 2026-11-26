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
