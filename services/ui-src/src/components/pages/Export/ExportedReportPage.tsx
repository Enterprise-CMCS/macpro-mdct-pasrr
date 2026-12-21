import React, { useEffect, useState } from "react";
import { Helmet } from "react-helmet";

import {
  Box,
  Center,
  Heading,
  Spinner,
  Flex,
  Table,
  Tbody,
  Td,
  Th,
  Thead,
  Tr,
} from "@chakra-ui/react";
import { formatMonthDayYear, useStore } from "utils";
import { ElementType, Report, ReportPages, StateNames } from "@pasrr/shared";
import { getReportName } from "types";
import { ExportedReportBanner, ExportedReportWrapper } from "components";
import { shouldRender } from "./ExportedReportPageHelpers";

export const ExportedReportPage = () => {
  const { report } = useStore();
  const [renderedReport, setRenderedReport] = useState<React.JSX.Element[]>([]);
  const reportPages = structuredClone(report?.pages);

  useEffect(() => {
    if (!reportPages) return;
    setRenderedReport(renderReportSections(reportPages));
  }, [report]);

  if (!reportPages) return null;

  return (
    <Box>
      <ExportedReportBanner reportName={getReportName(report?.type)} />
      <Box sx={sx.container}>
        {(report && reportPages.length > 0 && (
          <Flex sx={sx.innerContainer}>
            {/* pdf metadata */}
            <Helmet>
              <title>{reportTitle(report)}</title>
              <meta name="author" content="CMS" />
              <meta
                name="subject"
                content="Preadmission Screening and Resident Review Report"
              />
              <meta name="language" content="English" />
            </Helmet>
            <Box>
              {/* report heading */}
              <Heading as="h1" variant="h1">
                {reportTitle(report)}
              </Heading>
              {/* report details */}
              {reportDetails(report)}
            </Box>
            {/* report submission set up */}
            {reportSubmissionSetUp(report)}
            {/* report sections */}
            {renderedReport}
          </Flex>
        )) || (
          <Center>
            <Spinner size="lg" />
          </Center>
        )}
      </Box>
    </Box>
  );
};

export const reportTitle = (report: Report) => {
  const year = report.reportingYear;
  return `${StateNames[report.state]} ${getReportName(report.type)} Annual Report - 01/01/${year}-12/31/${year}`;
};

export const reportDetails = (report: Report) => {
  return (
    <Table variant={"reportDetails"}>
      <Thead>
        <Tr>
          <Th>Reporting year</Th>
          <Th>Last edited</Th>
          <Th>Edited by</Th>
          <Th>Status</Th>
        </Tr>
      </Thead>
      <Tbody>
        <Tr>
          <Td>{report.reportingYear}</Td>
          <Td>{formatMonthDayYear(report.lastEdited!)}</Td>
          <Td>{report.lastEditedBy}</Td>
          <Td>{report.status}</Td>
        </Tr>
      </Tbody>
    </Table>
  );
};

export const reportSubmissionSetUp = (_report: Report) => {
  return null;
};

export const renderReportSections = (reportPages: ReportPages) => {
  const sections = reportPages.filter(shouldRender);
  const subsectionIds = new Set(
    sections.flatMap((section) => section.childPageIds ?? [])
  );
  return sections.map((section, idx) => {
    const header = section.elements?.find(
      (el) => el.type === ElementType.Header
    );
    const previous = sections[idx - 1];
    const followsParent = previous?.childPageIds?.includes(section.id);
    const isSubsection = subsectionIds.has(section.id);
    return (
      <Flex
        mt={followsParent ? 0 : "spacer4"}
        key={section.id}
        flexDirection="column"
      >
        <Heading
          as={isSubsection ? "h3" : "h2"}
          variant={isSubsection ? "subHeader" : "h2"}
        >
          {header?.text ?? section.title}
        </Heading>
        <ExportedReportWrapper section={section} />
      </Flex>
    );
  });
};

export const sx = {
  container: {
    width: "100%",
    maxWidth: "55.25rem",
    margin: "0 auto",
    paddingY: "spacer6",
    paddingX: "spacer2",
    "h1, h2, h3": {
      marginBottom: "spacer3",
      color: "black",
      breakAfter: "avoid",
    },
    h4: {
      color: "black",
    },
    ".performance-rate-header": {
      marginBottom: "spacer2",
      color: "black",
    },
  },
  innerContainer: {
    width: "100%",
    maxWidth: "40rem",
    margin: "auto",
    "@media print": {
      margin: "5rem 0",
    },
    flexDir: "column",
  },
};
