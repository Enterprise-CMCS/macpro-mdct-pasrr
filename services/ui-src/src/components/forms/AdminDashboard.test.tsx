import { MockedFunction } from "vitest";
import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { AdminDashboard } from "./AdminDashboard";
import { RouterWrappedComponent } from "utils/testing/mockRouter";
import { mockReport, mockReport2 } from "utils/testing/mockForm";
import userEvent from "@testing-library/user-event";
import { testA11yAct } from "utils/testing/commonTests";
import { useStore } from "utils";
import {
  mockAdminUserStore,
  mockApproverUserStore,
  mockHelpDeskUserStore,
} from "utils/testing/setupTest";

vi.mock("utils/state/useStore");
const mockedUseStore = useStore as unknown as MockedFunction<typeof useStore>;
mockedUseStore.mockReturnValue(mockAdminUserStore);

vi.mock("launchdarkly-react-client-sdk", () => ({
  useFlags: vi.fn().mockReturnValue({
    adminCanEditReport: true,
  }),
}));

const mockGetReport = vi
  .fn()
  .mockResolvedValue([mockReport, { ...mockReport2, reportingYear: 2025 }]);
vi.mock("../../utils/api/requestMethods/report", () => ({
  getReportByType: () => mockGetReport(),
}));

vi.mock("../../utils/api/requestMethods/commentMethods", () => ({
  getComments: vi.fn().mockResolvedValue([]),
  createComment: vi.fn().mockResolvedValue({}),
}));

vi.mock("../../utils/api/requestMethods/notificationRecipients", () => ({
  getAssignedStatesByEmail: vi.fn().mockResolvedValue([]),
}));

const mockUseNavigate = vi.fn();
vi.mock("react-router", async (importOriginal) => ({
  ...(await importOriginal()),
  useNavigate: () => mockUseNavigate,
}));

window.HTMLElement.prototype.scrollIntoView = vi.fn();

const renderDashboard = async () => {
  await act(async () => {
    render(
      <RouterWrappedComponent>
        <AdminDashboard />
      </RouterWrappedComponent>
    );
  });
};

describe("<AdminDashboard />", () => {
  beforeEach(async () => {
    vi.clearAllMocks();
    await renderDashboard();
  });
  test("AdminDashboard renders", async () => {
    expect(
      screen.getByRole("heading", { name: "PASRR Admin Dashboard" })
    ).toBeVisible();
    expect(
      screen.getByRole("button", { name: "Admin Instructions" })
    ).toBeVisible();
    expect(screen.getByRole("button", { name: "States select" })).toBeVisible();
    expect(
      screen.getByRole("button", { name: "All Filter by reporting year" })
    ).toBeVisible();
    expect(
      screen.getByRole("button", { name: "Clear All Filters" })
    ).toBeVisible();

    await waitFor(() => {
      expect(
        screen.queryByRole("columnheader", { name: "State/Territory" })
      ).toBeVisible();
    });

    expect(screen.getByText("plan id")).toBeVisible();
  });

  test("renders the instructions accordion closed by default", () => {
    expect(
      screen.getByRole("button", { name: "Admin Instructions" })
    ).toHaveAttribute("aria-expanded", "false");

    const panel = screen.getByRole("region", {
      name: "Admin Instructions",
      hidden: true,
    });
    expect(panel).not.toBeVisible();
  });

  test("shows the admin instructions when the accordion is opened", async () => {
    const accordionButton = screen.getByRole("button", {
      name: "Admin Instructions",
    });
    const panel = screen.getByRole("region", {
      name: "Admin Instructions",
      hidden: true,
    });
    await userEvent.click(accordionButton);
    expect(accordionButton).toHaveAttribute("aria-expanded", "true");

    await waitFor(() => {
      expect(panel).toBeVisible();
    });

    const paragraphs = within(panel).getAllByRole("paragraph");

    // section headings and the filtering intro
    [
      "Reviewing submissions",
      "Filtering state submissions",
      "The table below lists PASRR reports for all states.",
      "Reopening submissions for revision",
    ].forEach((text, index) =>
      expect(paragraphs[index]).toHaveTextContent(text)
    );

    const listItems = within(panel).getAllByRole("listitem");

    // one distinctive phrase from each bullet
    [
      "To view a state or territory’s submission, select “View”.",
      "After you finish your review",
      "Select an option from the",
      "Search and select multiple states",
      "To allow a state or territory to make corrections or edits",
      "Submission count is shown in the # column",
    ].forEach((text, index) =>
      expect(listItems[index]).toHaveTextContent(text)
    );
  });

  test("Reporting Year filter", async () => {
    await waitFor(() => {
      expect(screen.getByText("plan id")).toBeVisible();
    });

    const reportingYearDropdown = screen.getByRole("button", {
      name: "All Filter by reporting year",
    });
    await userEvent.click(reportingYearDropdown);

    expect(screen.getByRole("option", { name: "2026" })).toBeInTheDocument();
    expect(screen.getByRole("option", { name: "2025" })).toBeInTheDocument();

    await userEvent.click(screen.getByRole("option", { name: "2025" }));

    await waitFor(() => {
      expect(screen.getByText("plan mn id")).toBeVisible();
      expect(screen.queryByText("plan id")).not.toBeInTheDocument();
    });

    const reportingYearDropdown2025 = screen.getByRole("button", {
      name: "2025 Filter by reporting year",
    });
    await userEvent.click(reportingYearDropdown2025);
    await userEvent.click(screen.getByRole("option", { name: "All" }));

    await waitFor(() => {
      expect(screen.getByText("plan mn id")).toBeVisible();
      expect(screen.getByText("plan id")).toBeVisible();
    });
  });

  test("State filters are selectable", async () => {
    await waitFor(() => {
      expect(screen.getByText("plan id")).toBeVisible();
    });
    const stateFilter = screen.getByRole("button", { name: "States select" });
    fireEvent.click(stateFilter);

    const search = screen.getByRole("searchbox", {
      name: "Search States by name",
    });
    fireEvent.input(search, { target: { value: "New Jersey" } });
    const checkbox1 = screen.getByRole("checkbox", { name: "New Jersey" });
    await userEvent.click(checkbox1);
    fireEvent.input(search, { target: { value: "Ala" } });
    const checkbox2 = screen.getByRole("checkbox", { name: "Alabama" });
    await userEvent.click(checkbox2);
    expect(localStorage.getItem("states")).toEqual("AL,NJ");

    expect(
      screen.getByRole("button", { name: "Remove New Jersey tag" })
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Remove Alabama tag" })
    ).toBeInTheDocument();

    await userEvent.click(
      screen.getByRole("button", { name: "Remove Alabama tag" })
    );

    expect(
      screen.queryByRole("button", { name: "Remove Alabama tag" })
    ).not.toBeInTheDocument();

    const clearFilterBtn = screen.getByRole("button", {
      name: "Clear All Filters",
    });
    await userEvent.click(clearFilterBtn);
    expect(
      screen.queryByRole("button", { name: "Remove New Jersey tag" })
    ).not.toBeInTheDocument();
  });

  test("Table sort are clickable", async () => {
    await waitFor(() => {
      expect(screen.queryByText("plan id")).toBeVisible();
    });

    const sortResult = async (
      sort: string,
      columns: number[],
      results: string[]
    ) => {
      const content = screen.getAllByRole("cell");
      const sortBtn = screen.getByRole("button", { name: sort });
      await userEvent.click(sortBtn);
      expect([
        content[columns[0]].textContent,
        content[columns[1]].textContent,
      ]).toStrictEqual(results);
      await userEvent.click(sortBtn);
      expect([
        content[columns[0]].textContent,
        content[columns[1]].textContent,
      ]).toStrictEqual(results.toReversed());
    };

    await sortResult("State/Territory", [0, 7], ["Minnesota", "New Jersey"]);
    await sortResult("Submission name", [1, 8], ["plan id", "plan mn id"]);
    await sortResult("Reporting year", [2, 9], ["2025", "2026"]);
    await sortResult("Last Edited", [3, 10], ["04/17/2026", "04/17/2026"]);
    await sortResult("Status", [4, 11], ["In progress", "Not started"]);
  });

  test("View report", async () => {
    await waitFor(() => {
      expect(screen.getByText("plan id")).toBeVisible();
    });
    const reportBtn = screen.getAllByRole("button", {
      name: /^View .+ report$/,
    });
    await userEvent.click(reportBtn[0]);
    expect(mockUseNavigate).toHaveBeenCalled();
  });

  test("Can open and close update status modal", async () => {
    const updateStatusButton = screen.getAllByRole("button", {
      name: "Update Status",
    })[0];
    await userEvent.click(updateStatusButton);
    expect(
      screen.getByRole("dialog", { name: "Update report status" })
    ).toBeInTheDocument();
    await userEvent.click(screen.getAllByRole("button", { name: "Close" })[0]);
    expect(
      screen.queryByRole("dialog", { name: "Update report status" })
    ).not.toBeInTheDocument();
  });
});
describe("Update Status link", () => {
  const renderDashboardRows = async () => {
    await renderDashboard();
    // Wait for the rows so a missing link isn't just rows still loading
    await waitFor(() =>
      expect(
        screen.getAllByRole("button", { name: /^View .+ report$/ })
      ).toHaveLength(2)
    );
  };

  afterEach(() => {
    mockedUseStore.mockReturnValue(mockAdminUserStore);
  });

  test("is shown to admin roles like approvers", async () => {
    mockedUseStore.mockReturnValue(mockApproverUserStore);
    await renderDashboardRows();
    expect(
      screen.getAllByRole("button", { name: "Update Status" }).length
    ).toBeGreaterThan(0);
  });

  test("is hidden from read-only users", async () => {
    mockedUseStore.mockReturnValue(mockHelpDeskUserStore);
    await renderDashboardRows();
    expect(
      screen.queryByRole("button", { name: "Update Status" })
    ).not.toBeInTheDocument();
  });
});
describe("Test A11y", () => {
  testA11yAct(
    <RouterWrappedComponent>
      <AdminDashboard />
    </RouterWrappedComponent>
  );
});
