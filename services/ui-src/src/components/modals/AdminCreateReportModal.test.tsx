import { MockedFunction } from "vitest";
import { act, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { AdminCreateReportModal } from "components";
import {
  mockStateUserStore,
  RouterWrappedComponent,
} from "utils/testing/setupTest";
import { useStore } from "utils";
import { testA11yAct } from "utils/testing/commonTests";

const mockCloseHandler = vi.fn();
const mockCreateReport = vi.fn();
const mockGetReportByType = vi.fn();

vi.mock("utils/state/useStore");
const mockedUseStore = useStore as unknown as MockedFunction<typeof useStore>;
mockedUseStore.mockReturnValue({
  ...mockStateUserStore,
  devDate: "2026-10-15",
});

vi.mock("utils/api/requestMethods/report", () => ({
  createReport: (...args: unknown[]) => mockCreateReport(...args),
  getReportByType: () => mockGetReportByType(),
}));

const addModalComponent = (
  <RouterWrappedComponent>
    <AdminCreateReportModal
      modalDisclosure={{
        isOpen: true,
        onClose: mockCloseHandler,
      }}
    />
  </RouterWrappedComponent>
);

const yearSelect = () =>
  screen.getAllByLabelText(
    /Which reporting year do you want to create/
  )[0] as HTMLSelectElement;
const stateSelect = () =>
  screen.getAllByLabelText(
    /Which state or territory is this report for/
  )[0] as HTMLSelectElement;
const optionValues = (select: HTMLSelectElement) =>
  Array.from(select.options, (o) => o.value).filter(Boolean);

describe("Test general modal functionality", () => {
  beforeEach(async () => {
    mockGetReportByType.mockResolvedValue([]);
    await act(async () => {
      await render(addModalComponent);
    });
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  test("Modal top close button can be clicked", async () => {
    await userEvent.click(screen.getByRole("button", { name: /close/i }));
    expect(mockCloseHandler).toHaveBeenCalledTimes(1);
  });

  test("Modal bottom cancel button can be clicked", async () => {
    await userEvent.click(screen.getByRole("button", { name: "Cancel" }));
    expect(mockCloseHandler).toHaveBeenCalledTimes(1);
  });
});

describe("Test Admin Create Report Modal", () => {
  beforeEach(async () => {
    mockGetReportByType.mockResolvedValue([]);
    await act(async () => {
      await render(addModalComponent);
    });
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  test("Modal shows proper add contents", async () => {
    await waitFor(() =>
      expect(
        screen.getByRole("heading", { name: "Create a report" })
      ).toBeVisible()
    );
    expect(
      screen.getByText(
        "Create a previous year’s report for a state or territory."
      )
    ).toBeVisible();
    expect(
      screen.getByRole("button", {
        name: "- Select an option - Which reporting year do you want to create?",
      })
    ).toBeVisible();
    expect(
      screen.getByRole("button", {
        name: "- Select an option - Which state or territory is this report for?",
      })
    ).toBeVisible();
    expect(screen.getByRole("button", { name: "Create" })).toBeVisible();
  });

  test("Year dropdown lists the current year and five years back", () => {
    expect(optionValues(yearSelect())).toEqual([
      "2026",
      "2025",
      "2024",
      "2023",
      "2022",
      "2021",
    ]);
  });

  test("State dropdown and Create button are disabled until selections are made", async () => {
    expect(stateSelect()).toBeDisabled();
    expect(screen.getByRole("button", { name: "Create" })).toBeDisabled();

    await userEvent.selectOptions(yearSelect(), "2025");
    expect(stateSelect()).toBeEnabled();
    expect(screen.getByRole("button", { name: "Create" })).toBeDisabled();

    await userEvent.selectOptions(stateSelect(), "AL");
    expect(screen.getByRole("button", { name: "Create" })).toBeEnabled();
  });

  test("Changing the year resets the selected state", async () => {
    await userEvent.selectOptions(yearSelect(), "2025");
    await userEvent.selectOptions(stateSelect(), "AL");
    await userEvent.selectOptions(yearSelect(), "2024");
    expect(stateSelect()).toHaveValue("");
  });

  testA11yAct(addModalComponent);
});

describe("Test existing reports filtering", () => {
  afterEach(() => {
    vi.clearAllMocks();
  });

  test("States with a report for the selected year are not offered", async () => {
    mockGetReportByType.mockResolvedValue([
      { state: "AL", reportingYear: 2025 },
      { state: "AK", reportingYear: 2024 },
    ]);
    await act(async () => {
      await render(addModalComponent);
    });
    await userEvent.selectOptions(yearSelect(), "2025");

    const values = optionValues(stateSelect());
    expect(values).not.toContain("AL");
    expect(values).toContain("AK");
  });

  test("All states are offered when loading reports fails", async () => {
    mockGetReportByType.mockRejectedValue(new Error("fail"));
    await act(async () => {
      await render(addModalComponent);
    });
    await userEvent.selectOptions(yearSelect(), "2025");
    expect(optionValues(stateSelect())).toContain("AL");
  });
});

describe("Test dev tools date", () => {
  afterEach(() => {
    vi.clearAllMocks();
    mockedUseStore.mockReturnValue({
      ...mockStateUserStore,
      devDate: "2026-10-15",
    });
  });

  test("Years start from the dev date when it is an epoch-ms string", async () => {
    mockedUseStore.mockReturnValue({
      ...mockStateUserStore,
      devDate: "1822276800000", // 9/30/2027, as set by dev tools
    });
    mockGetReportByType.mockResolvedValue([]);
    await act(async () => {
      await render(addModalComponent);
    });
    expect(optionValues(yearSelect())[0]).toBe("2027");
  });
});

describe("Test submit", () => {
  beforeEach(async () => {
    mockGetReportByType.mockResolvedValue([]);
    await act(async () => {
      await render(addModalComponent);
    });
    await userEvent.selectOptions(yearSelect(), "2025");
    await userEvent.selectOptions(stateSelect(), "AL");
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  test("Simulate submitting modal", async () => {
    mockCreateReport.mockResolvedValue({});
    await userEvent.click(screen.getByRole("button", { name: "Create" }));

    await waitFor(() => expect(mockCloseHandler).toHaveBeenCalledTimes(1));
    expect(mockCreateReport).toHaveBeenCalledWith("PASRR", "AL", {
      mockDate: "2026-10-15",
      reportingYear: 2025,
    });
  });

  test("Failed submit shows an error alert and keeps the modal open", async () => {
    mockCreateReport.mockRejectedValue(new Error("Request - Already exists"));
    await userEvent.click(screen.getByRole("button", { name: "Create" }));

    expect(await screen.findByText("Failed to create report")).toBeVisible();
    expect(screen.getByText("Already exists")).toBeVisible();
    expect(mockCloseHandler).not.toHaveBeenCalled();
  });
});
