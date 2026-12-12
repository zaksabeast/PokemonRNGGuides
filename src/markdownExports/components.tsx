import { List, Divider } from "antd";
import {
  Typography,
  Flex,
  Image,
  type ImageProps,
  Link,
  Alert,
  type AlertProps,
  LinkButton,
} from "~/components";
import styled from "@emotion/styled";
import { formatRelativeUrl } from "~/utils/formatRelativeUrl";
import { RouteSchema } from "~/routes/defs";
import { get } from "lodash-es";
import { guides } from "~/guides";
import { usePageLanguage } from "~/markdownExports/languageContext";
import type React from "react";
import { z } from "zod";
import { useActiveRouteTranslations } from "~/hooks/useActiveRoute";
import { SlugOrExternalLinkSchema } from "~/types/navigation";

type Props = { children: React.ReactNode };

const _MarkdownParagraph = styled(Typography.Body)({
  display: "block",
});

export const MarkdownParagraph = (props: Props) => (
  <_MarkdownParagraph {...props} />
);

export const MarkdownH4 = (props: Props) => (
  <Typography.Title level={4} m={0} {...props} />
);

export const MarkdownH5 = (props: Props) => (
  <Typography.Title level={5} m={0} {...props} />
);

export const MarkdownH6 = MarkdownParagraph;

const Ol = styled.ol({
  margin: 0,
  marginBlock: 0,
  "& > .ant-list-item": {
    display: "list-item",
    listStyleType: "decimal",
    listStylePosition: "outside",
  },
});

export const MarkdownOList = ({ children }: Props) => (
  <List>
    <Ol>{children}</Ol>
  </List>
);

export const MarkdownListItem = ({ children }: Props) => (
  <List.Item>{children}</List.Item>
);

export const MarkdownBreak = () => <div />;

export const MarkdownDivider = (props: Props) => <Divider {...props} />;

const _Pre = styled(Typography.Text)({
  whiteSpace: "pre-wrap",
  "&&& span": {
    color: "unset",
    backgroundColor: "unset",
    border: "unset",
    fontFamily: "inherit",
    padding: 0,
  },
});

export const MarkdownPre = ({ children }: Props) => (
  <Flex border="1px solid" p={16} borderColor="Border" borderRadius={4}>
    <_Pre>{children}</_Pre>
  </Flex>
);

const _Code = styled(Typography.Text)(({ theme }) => ({
  fontFamily: "monospace",
  border: `1px solid ${theme.token.colorBorder}`,
  borderRadius: 4,
  paddingLeft: 4,
  paddingRight: 4,
}));

export const MarkdownCode = ({ children }: Props) => {
  return <_Code>{children}</_Code>;
};

export const MarkdownImage = (props: Partial<ImageProps>) => (
  <Flex justify="center">
    <Image {...props} />
  </Flex>
);

export const MarkdownA = ({ href, children }: { href: string } & Props) => {
  const currentLanguage = usePageLanguage();

  const internalHref = RouteSchema.safeParse(
    formatRelativeUrl({ url: href, leadingSlash: true, trailingSlash: true }),
  );
  if (internalHref.success) {
    const linkedGuide = guides[internalHref.data];
    const translations = linkedGuide?.meta?.translations;
    const translatedSlug = get(translations, currentLanguage);
    const finalHref =
      translatedSlug != null ? translatedSlug : internalHref.data;
    return <Link href={finalHref}>{children}</Link>;
  }

  if (href.startsWith("/downloads/")) {
    return <a href={href}>{children}</a>;
  }

  let parsedHref: URL | null = null;
  try {
    parsedHref = new URL(href);
  } catch {
    // not a valid URL
  }

  if (parsedHref?.protocol === "https:") {
    return <a href={href}>{children}</a>;
  }

  return <>{children}</>;
};

export const MarkdownSummary = styled.summary({
  cursor: "pointer",
  listStyle: "none",
  fontWeight: 800,
  position: "relative",
  paddingLeft: "1.5em",
  "::-webkit-details-marker": { display: "none" },
  "::marker": { content: '""' },
  "&::before": {
    content: '"▶"',
    position: "absolute",
    left: 0,
    transition: "transform 0.2s ease",
  },
  "details[open] &::before": {
    transform: "rotate(90deg)",
  },
});

const StyledDetails = styled.details(({ theme }) => ({
  border: `1px solid ${theme.token.colorBorder}`,
  borderRadius: 12,
  overflow: "hidden",
  backgroundColor: theme.token.colorBgContainer,
  transition: "border-color 0.2s ease, box-shadow 0.2s ease",
  "&[open]": {
    borderColor: theme.token.colorPrimary,
    boxShadow: theme.token.boxShadowTertiary,
  },
}));

const StyledDetailsSummary = styled.summary(({ theme }) => ({
  cursor: "pointer",
  listStyle: "none",
  display: "flex",
  alignItems: "center",
  gap: 12,
  padding: "14px 18px",
  fontWeight: 700,
  fontSize: "1.1em",
  color: theme.token.colorTextHeading,
  backgroundColor: theme.token.colorFillAlter,
  transition: "background-color 0.2s ease",
  "::-webkit-details-marker": { display: "none" },
  "::marker": { content: '""' },
  "&::before": {
    content: '"▶"',
    fontSize: "0.75em",
    color: theme.token.colorPrimary,
    transition: "transform 0.2s ease",
  },
  "&:hover": {
    backgroundColor: theme.token.colorFillContent,
  },
  "details[open] > &": {
    color: theme.token.colorPrimaryText,
    backgroundColor: theme.token.colorPrimaryBg,
    borderBottom: `1px solid ${theme.token.colorPrimaryBorder}`,
  },
  "details[open] > &::before": {
    transform: "rotate(90deg)",
  },
}));

const DetailsBody = styled.div({
  display: "flex",
  flexDirection: "column",
  gap: 24,
  padding: 20,
});

type MarkdownDetailsProps = {
  summary: React.ReactNode;
  children: React.ReactNode;
};

export const MarkdownDetails = ({
  summary,
  children,
}: MarkdownDetailsProps) => (
  <StyledDetails>
    <StyledDetailsSummary>{summary}</StyledDetailsSummary>
    <DetailsBody>{children}</DetailsBody>
  </StyledDetails>
);

const Blockquote = styled.blockquote(({ theme }) => ({
  borderLeft: "4px solid",
  borderColor: theme.token.colorBorder,
  paddingLeft: 16,
  margin: 0,
}));

const ALERT_CONFIG = {
  NOTE: { type: "info", message: "Note" },
  WARNING: { type: "warning", message: "Warning" },
  TIP: { type: "tip", message: "Tip" },
  CAUTION: { type: "error", message: "Caution" },
  IMPORTANT: { type: "important", message: "Important" },
} as const satisfies Record<string, Pick<AlertProps, "type" | "message">>;

const isAlertType = (
  alertType?: string,
): alertType is keyof typeof ALERT_CONFIG => {
  if (alertType == null) {
    return false;
  }

  return alertType in ALERT_CONFIG;
};

const getAlertProps = (alertType?: string) => {
  if (isAlertType(alertType)) {
    return ALERT_CONFIG[alertType];
  }

  return null;
};

export const MarkdownBlockquote = ({
  children,
  "alert-type": alertType,
}: { "alert-type"?: string } & Props) => {
  const t = useActiveRouteTranslations();
  const alertProps = getAlertProps(alertType);

  if (alertProps != null) {
    return (
      <Alert
        showIcon
        description={children}
        type={alertProps.type}
        title={t[alertProps.message]}
      />
    );
  }

  return <Blockquote>{children}</Blockquote>;
};

const MarkdownLinkButtonPropsSchema = z.object({
  trackerId: z.string(),
  link: SlugOrExternalLinkSchema,
  type: z.union([z.literal("primary"), z.literal("default")]).optional(),
});

export const MarkdownLinkButton = (props: Props) => {
  const parsedProps = MarkdownLinkButtonPropsSchema.safeParse(props);

  if (!parsedProps.success) {
    return null;
  }

  return <LinkButton {...parsedProps.data}>{props.children}</LinkButton>;
};
