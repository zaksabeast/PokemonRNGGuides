import {
  Icon,
  PokemonName,
  ResultTable,
  Typography,
  type ResultColumn,
} from "~/components";
import { ToolForm } from "~/components/form";
import React from "react";
import { useLocationProperty } from "wouter/use-browser-location";
import { Tooltip } from "antd";
import { ivColumns } from "~/rngToolsUi/shared/ivColumns";
import { formatLargeInteger } from "~/utils/formatLargeInteger";
import { formatProbability } from "~/utils/formatProbability";
import {
  type FormState,
  type TargetSetup,
  getInitialValuesWithPrefill,
  useWild3TargetSetup,
  Wild3TargetSetupInputFields,
  wild3TargetSetupSchema,
} from "./wild3TargetSetupInput";
import { parseWild3LikelihoodCalibratorPrefill } from "./wild3LikelihoodCalibratorLink";
import { Wild3CycleAtMoments } from "./wild3CycleAtMoments";
import { getWild3InitialCycleDistributionForSetup } from "./wild3AudioInfluences";
import {
  setupToDistributions,
  type UiResult,
  type Wild3Distributions,
} from "./wild3SetupToDistribution";

const getColumns = (targetSetup: TargetSetup): ResultColumn<UiResult>[] => {
  const columns: ResultColumn<UiResult>[] = [
    {
      title: "",
      key: "isWanted",
      dataIndex: "initial_cycle_range",
      render: (_, values) => {
        if (values.method !== targetSetup.targetMethod) {
          return null;
        }
        return (
          <Tooltip title="Target Pokémon">
            <Icon name="Pokeball" size={20} />
          </Tooltip>
        );
      },
    },
    {
      title: "Initial cycle",
      tooltip:
        targetSetup.feebasState === "OnFeebasTile"
          ? "Processor cycle counter when reaching start of the Pokémon generation after Feebas tile check."
          : "Processor cycle counter when reaching start of the Pokémon generation.",
      dataIndex: "initial_cycle_range",
      render: (initial_cycle_range, { display_negative_cycle_as_0 }) => {
        const range = initial_cycle_range;
        const start = display_negative_cycle_as_0
          ? Math.max(range.start, 0)
          : range.start;

        if (start === -1000000) {
          return `Below ${formatLargeInteger(range.start + range.len)}`;
        }
        return `${formatLargeInteger(start)} to ${formatLargeInteger(range.start + range.len - 1)}`;
      },
    },
    {
      title: "Likelihood",
      dataIndex: "method_probability",
      render: (method_probability) => {
        return formatProbability(method_probability);
      },
    },
    { title: "Method", dataIndex: "method" },
    {
      title: "Species",
      dataIndex: "species",
      render: (species) => <PokemonName species={species} />,
    },
    {
      title: "PID",
      dataIndex: "pid",
      monospace: true,
      render: (pid) => pid.toString(16).padStart(8, "0").toUpperCase(),
    },
    { title: "Nature", dataIndex: "nature" },
    ...ivColumns,
  ];

  return columns;
};

const MethodDistributionTable = ({
  targetSetup,
}: {
  targetSetup: TargetSetup;
}) => {
  const [distribution, setDistribution] =
    React.useState<Wild3Distributions | null>(null);

  React.useEffect(() => {
    const { feebasCycle, cycleOptions } = targetSetup;
    const { audioInfluences, leadCycleSpeed, considerMgbaCycleTiming } =
      cycleOptions;
    const { initial_cycle_distr } = getWild3InitialCycleDistributionForSetup({
      ...targetSetup,
      ...audioInfluences,
      feebasCycles: feebasCycle,
    });

    if (initial_cycle_distr == null) {
      setDistribution(null);
      return;
    }

    const { max } = initial_cycle_distr;

    setupToDistributions(
      targetSetup,
      feebasCycle,
      {
        LikelihoodForLead: {
          min_max_initial_cycle: [max, max],
          lead_cycle_spd: leadCycleSpeed,
        },
      },
      audioInfluences,
      considerMgbaCycleTiming,
    ).then(setDistribution);
  }, [targetSetup]);

  if (distribution == null || distribution.hasError) {
    return null;
  }

  if (distribution.uiResults.length === 0) {
    return (
      <Typography.Text strong>
        Result: No Pokémon encounter when using that setup.
      </Typography.Text>
    );
  }

  return (
    <ResultTable<UiResult>
      columns={getColumns(targetSetup)}
      rowKey="uid"
      dataSource={distribution.uiResults}
    />
  );
};

const TargetSetupPreview = () => {
  const targetSetup = useWild3TargetSetup();

  if (targetSetup == null) {
    return null;
  }

  const { feebasCycle, cycleOptions } = targetSetup;

  return (
    <>
      <MethodDistributionTable targetSetup={targetSetup} />
      <Wild3CycleAtMoments
        targetSetup={targetSetup}
        leadCycleSpeed={cycleOptions.leadCycleSpeed}
        feebasCycles={feebasCycle}
        audioInfluences={cycleOptions.audioInfluences}
        considerMgbaCycleTiming={cycleOptions.considerMgbaCycleTiming}
      />
    </>
  );
};

const getLocationSearch = () => window.location.search;
const getPrerenderedLocationSearch = () => "";

export const Wild3LikelihoodCalibrator = () => {
  const search = useLocationProperty(
    getLocationSearch,
    getPrerenderedLocationSearch,
  );
  const prefill = parseWild3LikelihoodCalibratorPrefill(search);

  return (
    <ToolForm<FormState, never>
      key={search}
      validationSchema={wild3TargetSetupSchema}
      initialValues={getInitialValuesWithPrefill(prefill)}
    >
      <Wild3TargetSetupInputFields alwaysShowAdvancedCycleOptions />
      <TargetSetupPreview />
    </ToolForm>
  );
};
