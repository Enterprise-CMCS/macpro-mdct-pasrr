import { ElementType } from "@pasrr/shared";
import { MockedFunction } from "vitest";
import { screen, render } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { useStore } from "utils";
import { ExportedReportPage } from "./ExportedReportPage";

vi.mock("utils/state/useStore");
const mockedUseStore = useStore as unknown as MockedFunction<typeof useStore>;

const report = {
  type: "PASRR",
  id: "mock-report-id",
  state: "PA",
  name: "mock-title",
  reportingYear: 2026,
  budgetPeriod: 1,
  pages: [
    {
      id: "idrc",
      title: "ID/RC",
      childPageIds: ["mock-page-id-1"],
    },
    {
      title: "Specialized services only",
      id: "mock-page-id-1",
      elements: [
        {
          type: ElementType.Header,
          id: "header",
          text: "Residents who require specialized services",
        },
        {
          type: ElementType.Paragraph,
          id: "intro",
          style: "paragraph",
          text: "All fields are required unless marked optional.",
        },
      ],
    },
    { title: "Review & Submit", id: "review-submit" },
  ],
  lastEdited: 1751987780396,
  lastEditedBy: "last edited",
  status: "In progress",
};

describe("ExportedReportPage", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockedUseStore.mockReturnValue({
      report: report,
    });
  });
  test("ExportReportPage is visible", () => {
    render(
      <MemoryRouter>
        <ExportedReportPage />
      </MemoryRouter>
    );
    expect(
      screen.getByText(
        "Pennsylvania PASRR Annual Report - 01/01/2026-12/31/2026"
      )
    ).toBeInTheDocument();
  });

  test("renders the reporting year and form instructions and excludes Review & Submit", () => {
    render(
      <MemoryRouter>
        <ExportedReportPage />
      </MemoryRouter>
    );
    expect(screen.queryByText("Review & Submit")).not.toBeInTheDocument();
    expect(
      screen.getByRole("columnheader", { name: "Reporting year" })
    ).toBeVisible();
    expect(screen.getByRole("cell", { name: "2026" })).toBeVisible();
    expect(screen.queryByText("Specialized services only")).toBeNull();
    expect(
      screen.getByRole("heading", {
        name: "Residents who require specialized services",
      })
    ).toBeVisible();
    expect(
      screen.getByText("All fields are required unless marked optional.")
    ).toBeVisible();
  });
});
