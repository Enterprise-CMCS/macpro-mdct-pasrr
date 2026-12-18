import { getReport as getReportFromDatabase } from "../../storage/reports";
import {
  PageElement,
  Report,
  PasrrSubType,
  AccordionGroupItem,
  AccordionGroupTemplate,
  ElementType,
  PageStatus,
  FieldGroupTemplate,
} from "@pasrr/shared";

// TODO: populate with PASRR element/page ids that should not carry answers
// forward when a report is copied, once the PASRR report schema is defined.
const SKIP_COPY_ANSWER_IDS: string[] = [];

const SKIP_COPY_PAGE_IDS: string[] = [];

const copyAccordionAnswers = (
  oldAccordions: AccordionGroupItem[],
  newAccordions: AccordionGroupItem[]
) => {
  for (const oldAccordionItem of oldAccordions) {
    for (const oldChildItem of oldAccordionItem.elements) {
      if ("answer" in oldChildItem) {
        const newAccordionItem = newAccordions.find(
          (newAccordionItem) =>
            newAccordionItem.label === oldAccordionItem.label
        );

        const newChildItem = newAccordionItem?.elements.find(
          (newChildItem) => newChildItem.id === oldChildItem.id
        ) as PageElement;
        if (oldChildItem?.type === newChildItem.type) {
          newChildItem.answer = structuredClone(oldChildItem.answer);

          if (oldChildItem.type === ElementType.FieldGroup) {
            copyFieldGroupAnswers(
              oldChildItem.elements,
              (newChildItem as FieldGroupTemplate).elements
            );
          }
        }
      }
    }
  }
};

const copyFieldGroupAnswers = (
  oldElements: PageElement[],
  newElements: PageElement[]
) => {
  for (const oldElement of oldElements) {
    const newElement = newElements.find(
      (newElement) => newElement.id === oldElement.id
    );
    if (newElement && "answer" in oldElement) {
      Object.assign(newElement, {
        answer: structuredClone(oldElement.answer),
      });
    }
  }
};

const copyAnswer = (
  oldElements: PageElement[],
  newElements: PageElement[],
  _newSubType: PasrrSubType,
  status?: PageStatus
) => {
  for (const oldElement of oldElements) {
    const newElement = newElements.find(
      (newElement) => newElement.id === oldElement.id
    );

    // Copying over accordion group answers
    if ("accordions" in oldElement) {
      copyAccordionAnswers(
        oldElement.accordions,
        (newElement as AccordionGroupTemplate).accordions
      );
    }

    if (oldElement.type === ElementType.FieldGroup) {
      copyFieldGroupAnswers(
        oldElement.elements,
        (newElement as FieldGroupTemplate).elements
      );
    }

    // when copying, don't use pre-filled answers
    if (newElement && "answer" in newElement) {
      delete newElement.answer;
    }
    // disable all elements in an abandoned page
    if (status === PageStatus.ABANDONED) {
      (newElement as any).disabled = true;
    }
    if (!("answer" in oldElement)) {
      continue;
    }
    if (newElement?.type === oldElement.type) {
      if (SKIP_COPY_ANSWER_IDS.includes(newElement.id)) {
        delete newElement.answer;
      } else {
        newElement.answer = oldElement.answer;
      }
    }
  }
};

export const copyReport = async (newReport: Report) => {
  const { copyFromReportId, pages: newPages, state, type, subType } = newReport;
  const reportToCopy = await getReportFromDatabase(
    type,
    state,
    copyFromReportId!
  );
  if (!reportToCopy) return;

  for (const oldPage of reportToCopy.pages) {
    if (SKIP_COPY_PAGE_IDS.includes(oldPage.id)) continue;
    if (oldPage.elements) {
      const newPage = newPages.find((newPage) => newPage.id === oldPage.id);

      const newElements = newPage?.elements;
      if (!newElements) continue;

      if (newPage && newPage.status !== oldPage.status) {
        newPage.status = oldPage.status;
      }

      copyAnswer(oldPage.elements, newElements, subType, newPage?.status);
    }
  }
};
