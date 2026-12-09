import React from "react";
import { atom, useAtom } from "jotai";
import { type DefaultValues, useForm } from "react-hook-form";
import { standardSchemaResolver } from "@hookform/resolvers/standard-schema";
import * as z from "zod";
import { GenericForm } from "~/types";

type ToolFormOptions<FormState extends GenericForm> = {
  initialValues: DefaultValues<FormState>;
  values?: FormState;
  validationSchema?: z.ZodType<FormState>;
};

export const useToolForm = <FormState extends GenericForm>({
  initialValues,
  values,
  validationSchema,
}: ToolFormOptions<FormState>) => {
  return useForm<FormState>({
    mode: "onTouched",
    resolver:
      validationSchema === undefined
        ? validationSchema
        : standardSchemaResolver(validationSchema),
    resetOptions: { keepDirtyValues: false },
    defaultValues: initialValues,
    values,
  });
};

export const useFieldIds = () => {
  const id = React.useId();
  return {
    inputId: `${id}-input`,
    labelId: `${id}-label`,
    helperId: `${id}-helper`,
  };
};

export type FieldIds = ReturnType<typeof useFieldIds>;

// Only one info tooltip can be open on the page at a time
const openInfoTooltipIdAtom = atom<string | null>(null);

export const useInfoTooltip = () => {
  const id = React.useId();
  const [openId, setOpenId] = useAtom(openInfoTooltipIdAtom);
  const open = openId === id;

  return {
    cardId: `${id}-tooltip`,
    open,
    toggle: () => setOpenId(open ? null : id),
    close: () => setOpenId(null),
  };
};
