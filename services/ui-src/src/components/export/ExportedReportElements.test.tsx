import { MockedFunction } from "vitest";
import { render, screen } from "@testing-library/react";
import { renderElements } from "./ExportedReportElements";
import { ElementType } from "@pasrr/shared";
import { mockUseStore } from "utils/testing/setupTest";
import { useStore } from "utils";

vi.mock("utils/state/useStore");
const mockedUseStore = useStore as unknown as MockedFunction<typeof useStore>;
mockedUseStore.mockReturnValue(mockUseStore);

describe("Test ExportedReportElements", () => {
  test("render SubHeader element", () => {
    const element = renderElements({
      id: "mock_subHeaderId",
      text: "mock sub header",
      type: ElementType.SubHeader,
    });
    render(element);
    expect(screen.getByText("mock sub header")).toBeInTheDocument();
  });
  test("hides the table subheader but keeps its instructions", () => {
    render(
      renderElements(
        {
          id: "instructions",
          type: ElementType.SubHeader,
          text: "Resident dispositions",
          helperText: "Include eligible residents.",
        },
        true
      )
    );
    expect(screen.queryByText("Resident dispositions")).toBeNull();
    expect(screen.getByText("Include eligible residents.")).toBeVisible();
  });

  test("render ActionTable element", () => {
    const element = renderElements({
      type: ElementType.ActionTable,
      id: "mock_actionTableId",
      label: "action table",
      heading: "Action Table",
      modal: {
        title: "",
        elements: [],
      },
      rows: [
        {
          header: "no",
          id: "#",
          type: ElementType.Paragraph,
        },
        {
          header: "mock header 1",
          id: "mock_actionTableId_header1",
          type: ElementType.Paragraph,
        },
        {
          header: "mock header 2",
          id: "mock_actionTableId_header2",
          type: ElementType.Paragraph,
        },
      ],
      answer: [[{ id: "mock_actionTableId_header1", value: "mock value" }]],
      required: true,
    });
    render(element);
    expect(screen.getByText("action table")).toBeVisible();
    expect(
      screen.getByRole("columnheader", { name: "mock header 1" })
    ).toBeVisible();
    expect(
      screen.getByRole("columnheader", { name: "mock header 2" })
    ).toBeVisible();
    expect(screen.getByText("mock value")).toBeVisible();
  });
});
