import React from "react";
import {
  type DefaultValues,
  FormProvider,
  useFormState,
} from "react-hook-form";
import * as z from "zod";
import { Flex } from "~/components/flex";
import { GenericForm } from "~/types";
import { FormActions, PrimaryButton } from "./actionButtons";
import { useToolForm } from "./hooks";
import { type ToolFormSubmit } from "./toolForm";

type StepFormProps<FormState extends GenericForm> = {
  initialValues: DefaultValues<FormState>;
  validationSchema: z.ZodType<FormState>;
  onSubmit: ToolFormSubmit<FormState>;
  /** FormStepCards, with StepFormActions in the last one */
  children: React.ReactNode;
};

export const StepForm = <FormState extends GenericForm>({
  initialValues,
  validationSchema,
  onSubmit,
  children,
}: StepFormProps<FormState>) => {
  const form = useToolForm<FormState>({ initialValues, validationSchema });

  const submit = (values: FormState) => {
    return onSubmit(values, { setValue: form.setValue });
  };

  return (
    <FormProvider {...form}>
      <Flex
        component="form"
        vertical
        gap={16}
        minWidth={0}
        onSubmit={form.handleSubmit(submit)}
      >
        {children}
      </Flex>
    </FormProvider>
  );
};

type StepFormActionsProps = {
  submitButtonLabel: string;
  submitTrackerId: string;
  disabled: boolean;
};

export const StepFormActions = ({
  submitButtonLabel,
  submitTrackerId,
  disabled,
}: StepFormActionsProps) => {
  const { isSubmitting } = useFormState();

  return (
    <FormActions>
      <PrimaryButton
        trackerId={submitTrackerId}
        htmlType="submit"
        disabled={disabled}
        loading={isSubmitting}
      >
        {submitButtonLabel}
      </PrimaryButton>
    </FormActions>
  );
};
