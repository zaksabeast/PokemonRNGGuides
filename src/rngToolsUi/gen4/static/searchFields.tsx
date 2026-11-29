import { z } from "zod";
import { FieldRow, FormNumberField } from "~/components/form";
import { useActiveRouteTranslations } from "~/hooks/useActiveRoute";

export const static4SearchSchema = z.object({
  year: z.number().int().min(2000).max(2100),
  min_delay: z.number().int().min(0),
  max_delay: z.number().int().min(0),
  min_advance: z.number().int().min(0),
  max_advance: z.number().int().min(0),
});

type Static4SearchFormState = z.infer<typeof static4SearchSchema>;

export const Static4SearchFields = () => {
  const t = useActiveRouteTranslations();

  return (
    <>
      <FormNumberField<Static4SearchFormState>
        name="year"
        label={t["Year"]}
        numType="decimal"
      />
      <FieldRow>
        <FormNumberField<Static4SearchFormState>
          name="min_delay"
          label={t["Min Delay"]}
          numType="decimal"
        />
        <FormNumberField<Static4SearchFormState>
          name="max_delay"
          label={t["Max Delay"]}
          numType="decimal"
        />
      </FieldRow>
      <FieldRow>
        <FormNumberField<Static4SearchFormState>
          name="min_advance"
          label={t["Min Advance"]}
          numType="decimal"
        />
        <FormNumberField<Static4SearchFormState>
          name="max_advance"
          label={t["Max Advance"]}
          numType="decimal"
        />
      </FieldRow>
    </>
  );
};
