import { describe, expect, it } from "vitest";
import { openRetailWildGuide, type WildSearch } from "./guides/retailWild";

// PokeFinder generates both of these from seed 2C05036D on Diamond Route 201
const MORNING_STARLY_SEARCH: WildSearch = {
  location: "Route 201",
  species: "Starly",
  delay: "877",
  maxAdvance: "30",
  ivFilter: {
    minIvs: {
      HP: "30",
      Atk: "30",
      Def: "30",
      SpA: "24",
      SpD: "23",
      Spe: "25",
    },
    maxIvs: {
      HP: "30",
      Atk: "30",
      Def: "30",
      SpA: "24",
      SpD: "23",
      Spe: "25",
    },
  },
};

// PokeFinder generates this in slot 2 from seed 6D17034F, when slot 2 is Starly until night
const NIGHT_SLOT_2_SEARCH: Omit<WildSearch, "species"> = {
  location: "Route 201",
  delay: "847",
  maxAdvance: "30",
  ivFilter: {
    minIvs: {
      HP: "30",
      Atk: "30",
      Def: "31",
      SpA: "23",
      SpD: "31",
      Spe: "25",
    },
    maxIvs: {
      HP: "30",
      Atk: "30",
      Def: "31",
      SpA: "23",
      SpD: "31",
      Spe: "25",
    },
  },
};

// PokeFinder generates only one slot 0 Pokemon with these IVs, at advance 28
const MORNING_SLOT_0_SEARCH: Omit<WildSearch, "location" | "species"> = {
  delay: "883",
  maxAdvance: "30",
  ivFilter: {
    minIvs: {
      HP: "30",
      Atk: "30",
      Def: "30",
      SpA: "20",
      SpD: "22",
      Spe: "27",
    },
    maxIvs: {
      HP: "30",
      Atk: "30",
      Def: "30",
      SpA: "20",
      SpD: "22",
      Spe: "27",
    },
  },
};

const FOG_NOTE = "Sweet Scent doesn't work in fog.";
const DARKNESS_NOTE = "Sweet Scent doesn't work in the dark.";
const DAILY_WEATHER_NOTE =
  "Sweet Scent doesn't work here in cloudy or rainy weather";

const SWEET_SCENT_NOTES = [FOG_NOTE, DARKNESS_NOTE, DAILY_WEATHER_NOTE];

describe("DPPt wild guide search", () => {
  it("leaves out locations where Sweet Scent never works", async () => {
    const guide = await openRetailWildGuide();
    const locationOptions = await guide.locationOptions();

    const offeredLocations = [
      "Acuity Lakefront",
      "Great Marsh Area 1",
      "Mt. Coronet Summit",
      "Oreburgh Gate B1F",
      "Route 201",
      "Route 210 (North)",
      "Route 212 (South)",
      "Route 213",
      "Route 215",
      "Route 216",
      "Route 217",
      "Route 227",
      "Route 228",
      "Stark Mountain",
      "Stark Mountain Interior 1",
      "Wayward Cave 1F",
    ].filter((location) => locationOptions.includes(location));

    expect(offeredLocations).toEqual([
      "Route 201",
      "Route 210 (North)",
      "Route 213",
      "Stark Mountain Interior 1",
      "Wayward Cave 1F",
    ]);
  });

  it("shows the slot and level of each Pokemon", async () => {
    const guide = await openRetailWildGuide();

    const results = await guide.searchPokemon(MORNING_STARLY_SEARCH);

    const starly = {
      nature: "Naughty",
      ability: "First",
      gender: "Male",
      ivs: {
        HP: "30",
        Atk: "30",
        Def: "30",
        SpA: "24",
        SpD: "23",
        Spe: "25",
      },
      lead: "None",
      pid: "6EDC48C0",
      delay: "877",
      seed: "2C05036D",
      level: "3",
    };

    expect(results).toHaveLength(2);
    expect(results).toEqual(
      expect.arrayContaining([
        { ...starly, advance: "23", slot: "6" },
        { ...starly, advance: "13", slot: "2" },
      ]),
    );
  });

  it("leaves out seeds when the slot has another species", async () => {
    const guide = await openRetailWildGuide();

    const results = await guide.searchPokemon({
      ...NIGHT_SLOT_2_SEARCH,
      species: "Starly",
    });

    expect(results).toEqual([]);
  });

  it("finds the species in a slot at the seed's time", async () => {
    const guide = await openRetailWildGuide();

    const results = await guide.searchPokemon({
      ...NIGHT_SLOT_2_SEARCH,
      species: "Bidoof",
    });

    expect(results.filter(({ slot }) => slot === "2")).toEqual([
      {
        nature: "Lax",
        ability: "Second",
        gender: "Male",
        ivs: {
          HP: "30",
          Atk: "30",
          Def: "31",
          SpA: "23",
          SpD: "31",
          Spe: "25",
        },
        lead: "None",
        pid: "13AB18CD",
        advance: "2",
        delay: "847",
        seed: "6D17034F",
        slot: "2",
        level: "3",
      },
    ]);
  });
});

describe("DPPt wild guide target", () => {
  it("targets the selected Pokemon's advance", async () => {
    const guide = await openRetailWildGuide();

    await guide.selectOnlySearchResult({
      ...MORNING_SLOT_0_SEARCH,
      location: "Route 201",
      species: "Starly",
    });

    expect(await guide.targetAdvance()).toBe("28");
  });
});

describe("DPPt wild guide Sweet Scent notes", () => {
  it.each([
    {
      game: "Diamond",
      location: "Route 210 (North)",
      species: "Psyduck",
      note: FOG_NOTE,
    },
    {
      game: "Diamond",
      location: "Wayward Cave 1F",
      species: "Bronzor",
      note: DARKNESS_NOTE,
    },
    {
      game: "Diamond",
      location: "Route 213",
      species: "Buizel",
      note: DAILY_WEATHER_NOTE,
    },
    {
      game: "Platinum",
      location: "Lost Tower 3F",
      species: "Gastly",
      note: FOG_NOTE,
    },
  ])("shows only its own note for $game $location", async (testCase) => {
    const { game, location, species, note } = testCase;
    const guide = await openRetailWildGuide();

    await guide.selectGame(game);
    await guide.selectOnlySearchResult({
      ...MORNING_SLOT_0_SEARCH,
      location,
      species,
    });

    await guide.waitForHitSeedText(note);
    const shownNotes = SWEET_SCENT_NOTES.filter((sweetScentNote) =>
      guide.hitSeedText().includes(sweetScentNote),
    );

    expect(shownNotes).toEqual([note]);
  });
});
