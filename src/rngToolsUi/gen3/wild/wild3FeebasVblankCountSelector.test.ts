import { expect, test } from "bun:test";
import { getMostProbableFeebasVblankCount } from "./wild3FeebasVblankCountSelector";

test("automatic Feebas VBlank count follows the selected weather", () => {
  expect(
    (["Sunny", "Rain", "Thunderstorm"] as const).map((weather) =>
      getMostProbableFeebasVblankCount(201000, weather),
    ),
  ).toEqual([0, 1, 1]);
});
