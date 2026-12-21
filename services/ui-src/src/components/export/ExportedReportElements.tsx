import { Box, Heading } from "@chakra-ui/react";
import { ElementType, PageElement } from "@pasrr/shared";
import { notAnsweredText } from "../../constants";
import { ActionTableExport } from "components/fields/ActionTable";
import { parseHtml } from "utils";
import { FieldGroupExport } from "components/fields/FieldGroup";
import { SummationTableExport } from "components/fields/SummationTable";

//elements that are rendered as part of the table that does not need a unique renderer
const tableElementList = [
  ElementType.Textbox,
  ElementType.Radio,
  ElementType.TextAreaField,
  ElementType.NumberField,
  ElementType.Dropdown,
  ElementType.ListInput,
];

const renderElementList = [
  ...tableElementList,
  ElementType.SubHeader,
  ElementType.Paragraph,
  ElementType.ActionTable,
  ElementType.FieldGroup,
  ElementType.SummationTable,
];

export const shouldUseTable = (type: ElementType) => {
  return tableElementList.includes(type);
};

// A list with no non-blank entries has not been answered.
export const isUnansweredList = (element: PageElement) =>
  element.type === ElementType.ListInput &&
  !element.answer?.some((item) => item.trim());

export const renderElements = (element: PageElement, tableCaption?: string) => {
  const { type } = element;
  if (!renderElementList.includes(type)) return;

  switch (type) {
    case ElementType.SubHeader:
      return (
        <Box key={element.id}>
          {element.text !== tableCaption && (
            <Heading as="h3" variant="subHeader">
              {element.text}
            </Heading>
          )}
          {element.helperText && (
            <Box sx={instructionStyles}>{parseHtml(element.helperText)}</Box>
          )}
        </Box>
      );
    case ElementType.Paragraph:
      if (element.style === "paragraph")
        return (
          <Box mb="spacer3" key={element.id}>
            {parseHtml(element.text)}
          </Box>
        );
      return;
    case ElementType.ActionTable:
      return ActionTableExport(element);
    case ElementType.AccordionGroup:
      return "";
    case ElementType.FieldGroup:
      return FieldGroupExport(element);
    case ElementType.SummationTable:
      return SummationTableExport(element);
  }

  if (isUnansweredList(element)) return notAnsweredText;

  if (!("answer" in element)) {
    return notAnsweredText;
  }

  return element.answer ?? notAnsweredText;
};

const instructionStyles = {
  ul: { paddingLeft: "spacer4" },
  "p + p, ul + p": { mt: "spacer2" },
};
