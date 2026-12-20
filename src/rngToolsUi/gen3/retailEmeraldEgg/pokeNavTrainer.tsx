import React from "react";
import { Skeleton } from "antd";
import { Flex } from "~/components";
import {
  FormCard,
  NumberField,
  OutlinedButton,
  PrimaryButton,
  RadioField,
  SelectField,
  SwitchField,
  SwitchGroup,
} from "~/components/form";
import {
  useRegisteredTrainers,
  usePokeNavGameLanguage,
  useRtcBattery,
  RegisteredPokeNavTrainers,
  rtcBatteries,
  DEFAULT_MAX_LOAD_SECONDS,
} from "./state";
import { pokeNavTrainers } from "./constants";
import { EmeraldLang, RtcBattery } from "~/rngTools";
import { useHydrate } from "~/hooks/useHydrate";
import { hydrationLock } from "~/utils/hydration";
import {
  gameLanguageOptions,
  getGuideGameLanguage,
  usePokeNavTrainerTranslations,
} from "./trainerTranslations";
import { useActiveRouteTranslations } from "~/hooks/useActiveRoute";
import { Translation } from "~/translations";

const rtcBatteryLabels = {
  Live: "Live",
  Dry: "Dry",
} as const satisfies Record<RtcBattery, Translation>;

type UpdateStateProps = {
  prev: RegisteredPokeNavTrainers;
  checked: boolean;
  trainer: RegisteredPokeNavTrainers["registeredTrainers"][number];
};

const updateTrainerState = ({
  prev,
  checked,
  trainer,
}: UpdateStateProps): RegisteredPokeNavTrainers => {
  return {
    registeredTrainers: checked
      ? [...prev.registeredTrainers, trainer]
      : prev.registeredTrainers.filter(
          (registeredTrainer) => registeredTrainer !== trainer,
        ),
  };
};

export const PokeNavInput = () => {
  const t = useActiveRouteTranslations();
  const { translatedTrainers, language: gameLanguage } =
    usePokeNavTrainerTranslations();
  const [lockedState, setRegisteredTrainers] = useRegisteredTrainers();
  const { hydrated, client } = useHydrate(lockedState);
  const [, setGameLanguage] = usePokeNavGameLanguage();

  const [lockedBattery, setBattery] = useRtcBattery();
  const { hydrated: isBatteryHydrated, client: batteryClient } =
    useHydrate(lockedBattery);

  const handleSelectAll = () =>
    setRegisteredTrainers(
      hydrationLock({
        registeredTrainers: pokeNavTrainers,
      }),
    );

  const handleDeselectAll = () =>
    setRegisteredTrainers(
      hydrationLock({
        registeredTrainers: [],
      }),
    );

  if (!hydrated || !isBatteryHydrated) {
    return <Skeleton />;
  }

  const handleMaxLoadSecondsBlur = () => {
    if (batteryClient.maxLoadSeconds != null) {
      return;
    }

    setBattery(
      hydrationLock({
        ...batteryClient,
        maxLoadSeconds: DEFAULT_MAX_LOAD_SECONDS,
      }),
    );
  };

  return (
    <FormCard>
      <SelectField<EmeraldLang>
        label={t["Game Language"]}
        value={gameLanguage}
        options={gameLanguageOptions}
        onChange={(gameLanguage) =>
          // A transition keeps the current names shown while the new language loads
          React.startTransition(() =>
            setGameLanguage(
              hydrationLock({
                // Picking the guide's language goes back to following the guide
                gameLanguage:
                  gameLanguage === getGuideGameLanguage(t.language)
                    ? "default"
                    : gameLanguage,
              }),
            ),
          )
        }
      />
      <RadioField<RtcBattery>
        label={t["Battery"]}
        cellSize="word"
        value={batteryClient.battery}
        options={rtcBatteries.map((battery) => ({
          label: t[rtcBatteryLabels[battery]],
          value: battery,
        }))}
        onChange={(battery) =>
          setBattery(hydrationLock({ ...batteryClient, battery }))
        }
      />
      <NumberField
        label={t["Max load time (seconds)"]}
        numType="decimal"
        maxLength={3}
        disabled={batteryClient.battery === "Dry"}
        value={batteryClient.maxLoadSeconds}
        onChange={(maxLoadSeconds) =>
          setBattery(hydrationLock({ ...batteryClient, maxLoadSeconds }))
        }
        onBlur={handleMaxLoadSecondsBlur}
      />
      <Flex gap={12} wrap="wrap">
        <PrimaryButton
          trackerId="select_all_pokenav_trainers"
          onClick={handleSelectAll}
        >
          {t["Select All"]}
        </PrimaryButton>
        <OutlinedButton
          trackerId="deselect_all_pokenav_trainers"
          onClick={handleDeselectAll}
        >
          {t["Deselect All"]}
        </OutlinedButton>
      </Flex>
      <SwitchGroup>
        {pokeNavTrainers.map((trainer) => (
          <SwitchField
            key={trainer}
            name={`${trainer}-switch`}
            label={translatedTrainers.withTitle[trainer]}
            value={client.registeredTrainers.includes(trainer)}
            onChange={(checked) =>
              setRegisteredTrainers(
                hydrationLock(
                  updateTrainerState({ prev: client, checked, trainer }),
                ),
              )
            }
          />
        ))}
      </SwitchGroup>
    </FormCard>
  );
};
