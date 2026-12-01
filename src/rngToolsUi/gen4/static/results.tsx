import { useSetAtom } from "jotai";
import { uniqueId } from "lodash-es";
import {
  ResultColumn,
  Button,
  Flex,
  ShinyIcon,
  Typography,
} from "~/components";
import { useCurrentStep } from "~/components/stepper/state";
import { SearchStatic4Opts, Static4State } from "~/rngTools";
import {
  flattenIvs,
  FlattenIvs,
  ivColumns,
} from "~/rngToolsUi/shared/ivColumns";
import { RustOption } from "~/types";
import { getStatRange } from "~/types/statRange";
import { type Encounter } from "../encounters/encounter";
import { selectGen4TargetAtom } from "../shared/state/target";
import { normalizeTargetLead } from "./utils";

export type Static4Result = FlattenIvs<
  Static4State["state"] & {
    seed_time: Static4State["seed_time"];
    roamerAdvances: number;
    encounter: Encounter;
    advanceOffset: number;
    key: string;
    second: number;
    seed: number;
    delay: number;
  }
>;

export type Static4SearchOpts = RustOption<SearchStatic4Opts> & {
  // Used to map results, not by search_static4
  encounter: Encounter;
};

export const mapStatic4Result = (
  res: Static4State,
  opts: Static4SearchOpts,
): Static4Result => {
  const { state, seed_time, roamer_advances } = res;

  return {
    ...flattenIvs(state),
    seed_time,
    roamerAdvances: roamer_advances,
    encounter: opts.encounter,
    advanceOffset: opts.offset,
    key: uniqueId(),
    second: seed_time.datetime.second,
    seed: seed_time.seed,
    delay: seed_time.delay,
  };
};

type SelectButtonProps = {
  target: Static4Result;
  trackerId: string;
};

const SelectButton = ({ target, trackerId }: SelectButtonProps) => {
  const [, setCurrentStep] = useCurrentStep();
  const selectTarget = useSetAtom(selectGen4TargetAtom);

  const { isFixedGender, minLevel, maxLevel, species, form, location, method } =
    target.encounter;

  if (target.advance < target.roamerAdvances) {
    return (
      <Flex vertical gap={4}>
        <Button trackerId={trackerId} disabled>
          Select
        </Button>
        <Typography.Text type="secondary">
          Roamers use {target.roamerAdvances} advances when the save loads
        </Typography.Text>
      </Flex>
    );
  }

  return (
    <Button
      trackerId={trackerId}
      onClick={async () => {
        const minMaxStats = await getStatRange({
          species,
          levelRange: [minLevel, maxLevel],
        });

        selectTarget({
          seedTime: target.seed_time,
          lcrngAdvance: target.advance,
          roamerAdvances: target.roamerAdvances,
          details: {
            tool: "static",
            advanceCalibration: 0,
            species,
            form,
            location,
            minMaxStats,
            advanceOffset: target.advanceOffset,
            isFixedGender,
            method,
            encounterMinLevel: minLevel,
            encounterMaxLevel: maxLevel,
            lead: target.lead,
            gender: target.gender,
            level: target.level,
          },
        });

        setCurrentStep((prev) => prev + 1);
      }}
    >
      Select
    </Button>
  );
};

const roamerAdvancesColumn: ResultColumn<Static4Result> = {
  title: "Roamer Advances",
  dataIndex: "roamerAdvances",
};

type Static4ColumnOpts = {
  isHgss: boolean;
  selectTrackerId: string;
};

export const getStatic4Columns = ({
  isHgss,
  selectTrackerId,
}: Static4ColumnOpts): ResultColumn<Static4Result>[] => [
  {
    title: "Select",
    dataIndex: "key",
    disableVerticalPadding: true,
    render: (_, target) => (
      <SelectButton target={target} trackerId={selectTrackerId} />
    ),
  },
  {
    title: "Shiny",
    dataIndex: "shiny",
    render: (shiny) => <ShinyIcon shiny={shiny} />,
  },
  { title: "Nature", dataIndex: "nature" },
  { title: "Ability", dataIndex: "ability" },
  { title: "Gender", dataIndex: "gender" },
  ...ivColumns,
  {
    title: "Lead",
    dataIndex: "lead",
    render: (lead) => normalizeTargetLead(lead),
  },
  {
    title: "PID",
    dataIndex: "pid",
    monospace: true,
    render: (pid) => pid.toString(16).padStart(8, "0").toUpperCase(),
  },
  { title: "Advance", dataIndex: "advance" },
  ...(isHgss ? [roamerAdvancesColumn] : []),
  { title: "Delay", dataIndex: "delay" },
  {
    title: "Second",
    dataIndex: "second",
  },
  {
    title: "Seed",
    dataIndex: "seed",
    monospace: true,
    render: (seed) => seed.toString(16).padStart(8, "0").toUpperCase(),
  },
];
