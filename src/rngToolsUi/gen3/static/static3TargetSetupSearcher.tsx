import {
  type AceSidConfig,
  getSidResultingInShiny,
} from "../pokemonRng/shared";
import {
  Gen3StaticMethod,
  Species,
  Static3SearcherResult,
  Wild3PaintingAdvsAndDur,
} from "~/rngTools";
import { ToolForm, type ToolFormSubmit } from "~/components/form";
import React from "react";
import { z } from "zod";

import { sortBy } from "lodash-es";
import { FlattenIvs } from "~/rngToolsUi/shared/ivColumns";

import { searchStatic3Target } from "./searchStatic3Target";
import { Static3TargetMon } from "./static3TargetMon";
import { Static3Game } from "./constants.tsx";
import { Static3SetupFilter } from "./static3SetupFilter";
import {
  getTargetSetupSearcherInitialValues,
  getTargetResultColumns,
} from "../pokemonRng/targetSetupSearcher";
import { static3TargetSetupSearcherSchema } from "./static3TargetSetupSearcher.schema.ts";

export type TargetSetup = {
  game: Static3Game;
  species: Species;
  roaming: boolean;
  targetPaintingAdvs: { before: number; after: number };
  targetMethod: Gen3StaticMethod;
  aceSid: number | null;
};

export type FormState = z.infer<typeof static3TargetSetupSearcherSchema>;

export type PidPathResult = FlattenIvs<
  Static3SearcherResult &
    Wild3PaintingAdvsAndDur & {
      uid: number;
      pidCycleCount: number;
      earliestAdvance: number;
      initial_seed: number;
      roaming: boolean;
      species: Species;
    }
>;

const getInitialValues = (game: Static3Game): FormState => {
  return {
    species: game === "frlg" ? "Squirtle" : "Mudkip",
    roaming: false,
    methods: ["Static1"],
    ...getTargetSetupSearcherInitialValues(game),
  };
};

type Props = {
  game: Static3Game;
  setTargetSetup?: (targetSetup: TargetSetup | null) => void;
};

const convertToTargetSetup = (
  game: Static3Game,
  pidPath: PidPathResult,
  tidForAceSid: AceSidConfig | null,
): TargetSetup => {
  const aceSid =
    tidForAceSid == null
      ? null
      : getSidResultingInShiny(pidPath.pid, tidForAceSid);

  return {
    game,
    species: pidPath.species,
    roaming: pidPath.roaming,
    targetPaintingAdvs: {
      before: pidPath.advs.frame_before_painting,
      after: pidPath.advs.adv_after_painting,
    },
    targetMethod: pidPath.method,
    aceSid,
  };
};

export const Static3TargetSetupSearcher = ({
  game,
  setTargetSetup: setTargetSetupProp,
}: Props) => {
  const [pidPathResults, setPidPathResults] = React.useState<PidPathResult[]>(
    [],
  );

  const [tidForAceSid, setTidForAceSid] = React.useState<AceSidConfig | null>(
    null,
  );
  const [showHiddenPower, setShowHiddenPower] = React.useState(false);
  const initialValues = getInitialValues(game);

  const pidPathColumns = getTargetResultColumns(
    game,
    false,
    tidForAceSid?.shiny ?? null,
    showHiddenPower,
  );

  const onSubmit: ToolFormSubmit<FormState> = async (values) => {
    const pidPathResults = await searchStatic3Target(game, values);

    setShowHiddenPower(values.filter_hidden_power.active);

    if (values.filter_shiny !== "Any" && values.usingAceForSid) {
      setTidForAceSid({
        tid: values.tid,
        shiny:
          values.filter_shiny === "StarShiny" ? "StarShiny" : "SquareShiny",
      });
    } else {
      setTidForAceSid(null);
    }

    setPidPathResults(sortBy(pidPathResults, "wait_dur"));
    setTargetSetupProp?.(null);
  };

  const onClickResultRow =
    setTargetSetupProp == null
      ? undefined
      : (res: PidPathResult | null) => {
          const targetSetup =
            res == null ? null : convertToTargetSetup(game, res, tidForAceSid);
          setTargetSetupProp(targetSetup);
        };

  return (
    <ToolForm<FormState, PidPathResult>
      columns={pidPathColumns}
      results={pidPathResults}
      validationSchema={static3TargetSetupSearcherSchema}
      initialValues={initialValues}
      onSubmit={onSubmit}
      submitTrackerId="static3_find_target"
      rowKey="uid"
      onClickResultRow={onClickResultRow}
    >
      <Static3TargetMon game={game} />
      <Static3SetupFilter game={game} />
    </ToolForm>
  );
};
