import {
  type AceSidConfig,
  getSidResultingInShiny,
} from "../pokemonRng/shared";
import { ResultColumn, ResultTable, Icon, Flex } from "~/components";
import { formatLargeInteger } from "~/utils/formatLargeInteger";
import { formatProbability } from "~/utils/formatProbability";
import React from "react";
import { match, P } from "ts-pattern";

import { Tooltip } from "antd";

import {
  FEEBAS_MAP,
  formatLeadName,
  formatMassOutbreakStateName,
  isFishingAction,
} from "./utils";
import { formatDuration } from "~/utils/formatDuration";
import { formatHex } from "~/utils/formatHex";
import { PidPathResult, ResultSetupInfo } from "./wild3TargetSetupSearcher";
import { GBA_FPS } from "~/utils/consts";
import { TargetSetup } from "./wild3TargetSetupInput";
import { Wild3PokeblockDescription } from "~/components/form/pokemon/pokeblockField";
import {
  likelihoodLabel,
  targetAdvanceAfterPaintingTitle,
} from "../pokemonRng/labels";
import { FeebasTileVisualizerButton } from "./feebasMap";
import { Wild3UiMapNameWithAudioTooltip } from "./wild3UiMapNameWithAudioTooltip";

import {
  type Wild3AudioInfluences,
  getCommonWild3CycleData,
  formatWild3Likelihood,
} from "./wild3AudioInfluences";
import { AVERAGE_LEAD_CYCLE_SPEED } from "./wild3LeadCycleSpeedInput";
import { createWild3CalibratorHref } from "./wild3CalibratorLink";
import { defaultWild3CycleOptions } from "./wild3CycleOptions";

const getResultSetupInfoColumns = ({
  rngManipulatedLeadPid,
  showLevels,
  showMassOutbreak,
  showRequiredPokeblock,
  showRequiresWhiteFlute,
  usesPainting,
  isFishingInFeebasMap,
}: {
  rngManipulatedLeadPid: boolean;
  showLevels: boolean;
  showMassOutbreak: boolean;
  showRequiredPokeblock: boolean;
  showRequiresWhiteFlute: boolean;
  usesPainting: boolean;
  isFishingInFeebasMap: boolean;
}): ResultColumn<ResultSetupInfo>[] => {
  const columns: ResultColumn<ResultSetupInfo>[] = [];
  if (!usesPainting) {
    columns.push({
      title: "Advances",
      dataIndex: "advance",
      monospace: true,
      render: (adv, { seed }) => {
        const painting_seed = formatHex(seed);
        const durInMinutes = formatDuration(adv / GBA_FPS);
        return (
          <Tooltip title={`Seed: ${painting_seed}. (${durInMinutes})`}>
            {formatLargeInteger(adv)}
          </Tooltip>
        );
      },
    });
  } else {
    columns.push({
      title: "Advances",
      type: "group",
      columns: [
        {
          title: "Before Reseed",
          dataIndex: "advs",
          monospace: true,
          render: (advs) => {
            const adv = advs.frame_before_painting;
            return (
              <Tooltip title={`Painting Seed: ${formatHex(adv, 2)}`}>
                {formatLargeInteger(adv)}
              </Tooltip>
            );
          },
        },
        {
          title: "After Reseed",
          dataIndex: "advs",
          monospace: true,
          render: (advs) => {
            return (
              <Tooltip
                title={targetAdvanceAfterPaintingTitle({
                  before: advs.frame_before_painting,
                  after: advs.adv_after_painting,
                })}
              >
                {formatLargeInteger(advs.adv_after_painting)}
              </Tooltip>
            );
          },
        },
      ],
    });
  }

  columns.push(
    {
      title: "Map",
      dataIndex: "mapName",
      render: (mapName, setupInfo) => (
        <Wild3UiMapNameWithAudioTooltip
          mapId={setupInfo.mapId}
          action={setupInfo.action}
          data={setupInfo.primaryCycleData}
          showAudioInfluences={setupInfo.showLikelihoodAudioInfluences}
        >
          {mapName}
        </Wild3UiMapNameWithAudioTooltip>
      ),
    },
    { title: "Level", dataIndex: "lvl", show: showLevels },
    { title: "Player action", dataIndex: "actionName" },
    {
      title: "Fishing spot",
      dataIndex: "primaryCycleData",
      show: isFishingInFeebasMap,
      render: (cycleData, values) => {
        return isFishingAction(values.action) &&
          values.mapId === FEEBAS_MAP &&
          cycleData?.feebas_cycle != null ? (
          <FeebasTileVisualizerButton
            selectedTileCycle={cycleData.feebas_cycle}
          />
        ) : null;
      },
    },
    {
      title: (
        <span>
          Feebas tile check
          <br />
          VBlanks
        </span>
      ),
      key: "feebasVblankCount",
      dataIndex: "feebas_vblank_count",
      render: (count) => count ?? "N/A",
      show: isFishingInFeebasMap,
    },
    {
      title: (
        <span>
          Requires
          <br />
          White Flute?
        </span>
      ),
      key: "requiresWhiteFlute",
      dataIndex: "action",
      render: (action, setupInfo) =>
        action === "RockSmash"
          ? setupInfo.requiresWhiteFlute
            ? "Yes"
            : "No"
          : "N/A",
      show: showRequiresWhiteFlute,
    },
    {
      title: "Pokéblock",
      dataIndex: "requiredPokeblock",
      render: (requiredPokeblock) => (
        <Wild3PokeblockDescription pokeblock={requiredPokeblock} />
      ),
      show: showRequiredPokeblock,
    },
    /*
    TODO: Support roamer and fishing in Feebas tile to catch non-Feebas Pokémon.
    {
      title: "Roamer",
      dataIndex: "roamer_state",
      render: (roamerState) => {
        return match(roamerState)
          .with("Inactive", () => "Inactive")
          .with("ActiveNotInMap", () => "Roaming in another map")
          .with("ActiveInMapLatios", () => "Latios in map")
          .with("ActiveInMapLatias", () => "Latias in map")
          .exhaustive();
      },
    },
    {
      title: "Feebas Tile?",
      dataIndex: "feebas_state",
      render: (feebasState) => {
        return match(feebasState)
          .with("NotInMap", () => "N/A")
          .with("OnFeebasTile", () => "Yes")
          .with("InMapButNotOnFeebasTile", () => "No")
          .exhaustive();
      },
    },*/
    {
      title: "Mass outbreak",
      dataIndex: "mass_outbreak_state",
      render: formatMassOutbreakStateName,
      show: showMassOutbreak,
    },
  );

  const tooltipHelper = (btnContent: {
    content: React.ReactNode;
    tooltip: string;
  }) => <Tooltip title={btnContent.tooltip}>{btnContent.content}</Tooltip>;

  if (!rngManipulatedLeadPid) {
    columns.push({
      ...likelihoodLabel(),
      key: "<>Method <br />Likelihood</>",
      dataIndex: "cycle_data_by_lead",
      render: (cycle_data_by_lead, values) => {
        if (cycle_data_by_lead == null) {
          return "";
        }

        const data = getCommonWild3CycleData(cycle_data_by_lead);
        const text = formatWild3Likelihood(data);
        const isVeryReliableSetup =
          text === "100%" && values.lead === "Egg" && values.method === "Wild1";
        const title = `Method ${values.method}${isVeryReliableSetup ? " (Very reliable setup)" : ""}`;

        return tooltipHelper({
          content: (
            <Flex align="center" gap={4}>
              {text}
              {isVeryReliableSetup && <Icon name="Star" />}
            </Flex>
          ),
          tooltip: title,
        });
      },
    });
  }

  columns.push({
    title: "Lead",
    dataIndex: "lead",
    render: formatLeadName,
  });

  if (rngManipulatedLeadPid) {
    columns.push(
      {
        title: "Ideal Lead Speed",
        dataIndex: "cycle_data_by_lead",
        render: (cycle_data_by_lead, values) => {
          if (cycle_data_by_lead == null) {
            return "";
          }
          if (values.lead === "Egg") {
            return "";
          }
          if (
            cycle_data_by_lead.ideal_lead.method_probability ===
              cycle_data_by_lead.slowest_lead.method_probability &&
            cycle_data_by_lead.ideal_lead.method_probability ===
              cycle_data_by_lead.fastest_lead.method_probability
          ) {
            return "Any";
          }
          const cycle = cycle_data_by_lead.ideal_lead.lead_pid_cycle_count;
          const label = match(cycle)
            .with(18, () => "Fastest")
            .with(900, () => "Slowest")
            .with(P.number, () => {
              return cycle + " cycles";
            })
            .exhaustive();

          return label;
        },
      },
      {
        title: "Ideal Likelihood",
        dataIndex: "cycle_data_by_lead",
        render: (cycle_data_by_lead) => {
          if (cycle_data_by_lead == null) {
            return "";
          }

          return formatProbability(
            cycle_data_by_lead.ideal_lead.method_probability,
          );
        },
      },
    );
  }
  return columns;
};

type Props = {
  selectedPidPathResult: PidPathResult;
  rngManipulatedLeadPid: boolean;
  showLevels: boolean;
  tidForAceSid: AceSidConfig | null;
  setTargetSetup: (targetSetup: TargetSetup | null) => void;
  setFeebasCycles: (feebasCycles: number | null) => void;
  setAudioInfluences: (audioInfluences: Wild3AudioInfluences) => void;
  setLeadCycleSpeed: (leadCycleSpeed: number) => void;
};

const setupInfoToTargetSetup = (
  setupInfo: ResultSetupInfo,
  tidForAceSid: AceSidConfig | null,
  rngManipulatedLeadPid: boolean,
): TargetSetup => {
  const aceSid =
    tidForAceSid == null
      ? null
      : getSidResultingInShiny(setupInfo.pid, tidForAceSid);

  return {
    map: setupInfo.mapId,
    action: setupInfo.action,
    feebasState: setupInfo.feebas_state,
    feebasVblankCount: setupInfo.feebas_vblank_count ?? null,
    roamerState: setupInfo.roamer_state,
    massOutbreakState: setupInfo.mass_outbreak_state,
    targetPaintingAdvs: {
      before: setupInfo.advs.frame_before_painting,
      after: setupInfo.advs.adv_after_painting,
    },
    targetMethod: setupInfo.method,
    lead: setupInfo.lead,
    requiresWhiteFlute: setupInfo.requiresWhiteFlute,
    safariPokeblock: setupInfo.used_safari_pokeblock ?? null,
    aceSid,
    cycleOptions: {
      ...defaultWild3CycleOptions,
      useAdvancedCycleOptions: rngManipulatedLeadPid,
      audioInfluences: setupInfo.targetAudioInfluences,
      leadCycleSpeed:
        setupInfo.lead === "Egg"
          ? 0
          : rngManipulatedLeadPid
            ? (setupInfo.cycle_data_by_lead?.ideal_lead.lead_pid_cycle_count ??
              AVERAGE_LEAD_CYCLE_SPEED)
            : AVERAGE_LEAD_CYCLE_SPEED,
    },
  };
};

export const Wild3ResultSetupInfos = ({
  setTargetSetup,
  setFeebasCycles,
  setAudioInfluences,
  setLeadCycleSpeed,
  selectedPidPathResult,
  rngManipulatedLeadPid,
  showLevels,
  tidForAceSid,
}: Props) => {
  const [selectedSetupInfo, setSelectedSetupInfo] =
    React.useState<ResultSetupInfo | null>(null);

  const showMassOutbreak = selectedPidPathResult.resultSetupInfos.some(
    (setup) => setup.mass_outbreak_state !== "Inactive",
  );
  const showRequiresWhiteFlute =
    selectedPidPathResult.resultSetupInfos.some(
      (setup) => setup.action === "RockSmash",
    ) ?? false;
  const showRequiredPokeblock =
    selectedPidPathResult.resultSetupInfos.some(
      (setup) => setup.requiredPokeblock != null,
    ) ?? false;
  const usesPainting =
    selectedPidPathResult.resultSetupInfos.some(
      (res) => res.advs.frame_before_painting !== 0,
    ) ?? false;

  const isFishingInFeebasMap =
    selectedPidPathResult.resultSetupInfos.some(
      (setup) => isFishingAction(setup.action) && setup.mapId === FEEBAS_MAP,
    ) ?? false;
  const resultSetupInfoColumns = getResultSetupInfoColumns({
    rngManipulatedLeadPid,
    showLevels,
    showMassOutbreak,
    showRequiredPokeblock,
    showRequiresWhiteFlute,
    usesPainting,
    isFishingInFeebasMap,
  });

  const onClickResultRow = (setupInfo: ResultSetupInfo | null) => {
    setSelectedSetupInfo(setupInfo);
    const newTargetSetup =
      setupInfo == null
        ? null
        : setupInfoToTargetSetup(
            setupInfo,
            tidForAceSid,
            rngManipulatedLeadPid,
          );
    setTargetSetup(newTargetSetup);
    setFeebasCycles(setupInfo?.primaryCycleData?.feebas_cycle ?? null);
    setLeadCycleSpeed(
      newTargetSetup?.cycleOptions.leadCycleSpeed ?? AVERAGE_LEAD_CYCLE_SPEED,
    );

    if (setupInfo != null) {
      setAudioInfluences(setupInfo.targetAudioInfluences);
    }
  };

  return (
    <>
      <ResultTable<ResultSetupInfo>
        columns={resultSetupInfoColumns}
        rowKey="uid"
        dataSource={selectedPidPathResult.resultSetupInfos}
        onClickResultRow={onClickResultRow}
      />
      {selectedSetupInfo != null &&
        selectedSetupInfo.lead !== "Egg" &&
        formatProbability(selectedSetupInfo.primaryLikelihood) !== "100%" && (
          <a
            href={createWild3CalibratorHref(
              setupInfoToTargetSetup(
                selectedSetupInfo,
                tidForAceSid,
                rngManipulatedLeadPid,
              ),
              selectedSetupInfo.primaryCycleData?.feebas_cycle ?? null,
              selectedSetupInfo.targetAudioInfluences,
            )}
            target="_blank"
            rel="noopener noreferrer"
          >
            Wild Method Likelihood Calibrator
          </a>
        )}
    </>
  );
};
