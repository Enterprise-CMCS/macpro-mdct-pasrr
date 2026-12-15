import { MockedFunction } from "vitest";
import { ReportCommentModal } from "./ReportCommentModal";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { testA11yAct } from "utils/testing/commonTests";
import { Comment, CommentType, ReportStatus } from "@pasrr/shared";
import { acceptReport, releaseReport, useStore } from "utils";
import {
  mockAdminUserStore,
  mockHelpDeskUserStore,
  mockUseStore,
} from "utils/testing/setupTest";
import { useFlags } from "launchdarkly-react-client-sdk";
import { mockReport } from "utils/testing/mockForm";

const mockGetComments = vi.fn().mockResolvedValue([
  {
    contextId: "mockContextId",
    created: 123456,
    id: "mock_commentId",
    author: "Mock Author",
    authorEmail: "mockEmail",
    isInternal: false,
    comment: "Mock comment",
    type: CommentType.REPORT,
  } as Comment,
]);

const mockCreateComment = vi.fn().mockResolvedValue({
  contextId: "mockContextId",
  created: 123456,
  id: "mock_commentId",
  author: "Mock Author",
  authorEmail: "mockEmail",
  isInternal: false,
  comment: "Mock comment",
} as Comment);

vi.mock("utils/api/requestMethods/commentMethods", () => ({
  getComments: (contextId: string, state: string) =>
    mockGetComments(contextId, state),
  createComment: (contextId: string, state: string, bodyParams: any) =>
    mockCreateComment(contextId, state, bodyParams),
}));

vi.mock("utils/state/useStore");
window.HTMLElement.prototype.scrollIntoView = vi.fn();
const mockedUseStore = useStore as unknown as MockedFunction<typeof useStore>;
mockedUseStore.mockReturnValue(mockUseStore);

vi.mock("launchdarkly-react-client-sdk");
const mockFlags = vi.mocked(useFlags);
mockFlags.mockReturnValue({
  adminCommentsEnabled: true,
});

vi.mock("utils/api/requestMethods/report");
const mockReleaseReport = vi.mocked(releaseReport);
const mockAcceptReport = vi.mocked(acceptReport);

const mockCloseHandler = vi.fn();

const mockSubmittedReport = {
  ...mockReport,
  status: ReportStatus.SUBMITTED,
};

const ReportCommentModalComponent = (report = mockReport) => (
  <ReportCommentModal
    modalDisclosure={{
      isOpen: true,
      onClose: mockCloseHandler,
    }}
    selectedReport={report}
  />
);

const renderReportCommentModalComponent = async (report = mockReport) => {
  render(ReportCommentModalComponent(report));
  await waitFor(() => expect(screen.getByRole("dialog")).toBeInTheDocument());
  // Comments are only fetched when the showAddCommentsUi flag is on
  await waitFor(() =>
    expect(screen.queryByText("Comments loading...")).not.toBeInTheDocument()
  );
};
describe("ReportCommentModal component", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockedUseStore.mockReturnValue(mockAdminUserStore);
    // showAddCommentsUi is off by default, so the comment UI is hidden
    mockFlags.mockReturnValue({
      adminCommentsEnabled: true,
    });
  });
  describe("unsubmitted report", () => {
    beforeEach(async () => {
      await renderReportCommentModalComponent();
    });
    test("shows the contents", () => {
      expect(
        screen.getByRole("heading", { name: "Update report status" })
      ).toBeInTheDocument();
      expect(
        screen.getByRole("dialog", { name: "Update report status" })
      ).toBeInTheDocument();
      expect(
        screen.getByText(
          "Below CMS Project Officers can update the report status."
        )
      ).toBeInTheDocument();
      expect(screen.getAllByLabelText("Status")[1]).toBeInTheDocument();
    });

    test("does not show a requirement tag on the status dropdown", () => {
      expect(screen.queryByText("Required")).not.toBeInTheDocument();
      expect(screen.queryByText(/\(optional\)/)).not.toBeInTheDocument();
    });

    test("does not fetch or show previous comments", () => {
      expect(mockGetComments).not.toHaveBeenCalled();
      expect(screen.queryByText("Comments loading...")).not.toBeInTheDocument();
      expect(screen.queryByText("Previous Comments")).not.toBeInTheDocument();
    });

    test("hides the comment UI", () => {
      expect(
        screen.queryByRole("heading", { name: "Add comment to report" })
      ).not.toBeInTheDocument();
      expect(
        screen.queryByText("External or Internal Comment")
      ).not.toBeInTheDocument();
      expect(
        screen.queryByRole("textbox", { name: /Comment/i })
      ).not.toBeInTheDocument();
      expect(
        screen.queryByRole("button", { name: "Add comment" })
      ).not.toBeInTheDocument();
    });

    test("Modal top close button closes without reloading reports", async () => {
      await userEvent.click(screen.getByRole("button", { name: /Close/ }));
      expect(mockCloseHandler).toHaveBeenCalledTimes(1);
      expect(mockCloseHandler).toHaveBeenCalledWith();
    });

    test("Modal bottom cancel button closes without reloading reports", async () => {
      await userEvent.click(screen.getByRole("button", { name: "Cancel" }));
      expect(mockCloseHandler).toHaveBeenCalledTimes(1);
      expect(mockCloseHandler).toHaveBeenCalledWith();
    });

    test("Status dropdown and Update Status button disabled for unsubmitted report", async () => {
      const statusDropdown = screen.getAllByLabelText("Status")[1];
      expect(statusDropdown).toBeDisabled();
      expect(
        screen.getByRole("button", { name: "Update Status" })
      ).toBeDisabled();
    });
  });
  describe("submitted report", () => {
    beforeEach(async () => {
      mockedUseStore.mockReturnValue(mockAdminUserStore);
      await renderReportCommentModalComponent(mockSubmittedReport);
    });

    test("Admin must select a new status to submit", async () => {
      await userEvent.click(
        screen.getByRole("button", { name: "Update Status" })
      );
      expect(screen.getByText("A new status is required.")).toBeVisible();
      expect(mockReleaseReport).not.toHaveBeenCalled();
      expect(mockAcceptReport).not.toHaveBeenCalled();
      expect(mockCreateComment).not.toHaveBeenCalled();
    });

    test("Status error clears after selecting a new status", async () => {
      await userEvent.click(
        screen.getByRole("button", { name: "Update Status" })
      );
      expect(screen.getByText("A new status is required.")).toBeVisible();
      await userEvent.click(screen.getAllByLabelText("Status")[1]);
      await userEvent.click(screen.getByRole("option", { name: "Accepted" }));
      expect(
        screen.queryByText("A new status is required.")
      ).not.toBeInTheDocument();
    });

    test("Admin can release a submitted report", async () => {
      const statusDropdown = screen.getAllByLabelText("Status")[1];
      expect(statusDropdown).toBeEnabled();
      await userEvent.click(statusDropdown);
      await userEvent.click(screen.getByRole("option", { name: "Unlock" }));
      await userEvent.click(
        screen.getByRole("button", { name: "Update Status" })
      );
      expect(mockReleaseReport).toHaveBeenCalled();
      expect(mockCloseHandler).toHaveBeenCalledWith(true);
      expect(mockCreateComment).toHaveBeenCalledWith(
        mockSubmittedReport.id,
        mockSubmittedReport.state,
        {
          comment: "",
          type: "report",
          isInternal: false,
          statusChange: "Unlock",
        }
      );
    });

    test("Admin can accept a submitted report", async () => {
      const statusDropdown = screen.getAllByLabelText("Status")[1];
      expect(statusDropdown).toBeEnabled();
      await userEvent.click(statusDropdown);
      await userEvent.click(screen.getByRole("option", { name: "Accepted" }));
      await userEvent.click(
        screen.getByRole("button", { name: "Update Status" })
      );
      expect(mockAcceptReport).toHaveBeenCalled();
      expect(mockCreateComment).toHaveBeenCalledWith(
        mockSubmittedReport.id,
        mockSubmittedReport.state,
        {
          comment: "",
          type: "report",
          isInternal: false,
          statusChange: ReportStatus.ACCEPTED,
        }
      );
    });
  });

  describe("test permissions", () => {
    beforeEach(() => {
      vi.clearAllMocks();
    });

    test("admin user can submit when flag true", async () => {
      mockFlags.mockReturnValue({
        adminCommentsEnabled: true,
      });
      mockedUseStore.mockReturnValue(mockAdminUserStore);
      await renderReportCommentModalComponent(mockSubmittedReport);
      expect(
        screen.getByRole("button", { name: "Update Status" })
      ).toBeEnabled();
    });

    test("admin user cannot submit when flag false", async () => {
      mockFlags.mockReturnValue({
        adminCommentsEnabled: false,
      });
      mockedUseStore.mockReturnValue(mockAdminUserStore);
      await renderReportCommentModalComponent(mockSubmittedReport);
      expect(
        screen.getByRole("button", { name: "Update Status" })
      ).toBeDisabled();
    });

    test("other users can never submit", async () => {
      mockFlags.mockReturnValue({
        adminCommentsEnabled: true,
      });
      mockedUseStore.mockReturnValue(mockHelpDeskUserStore);
      await renderReportCommentModalComponent(mockSubmittedReport);
      expect(
        screen.getByRole("button", { name: "Update Status" })
      ).toBeDisabled();
      expect(
        screen.queryByRole("textbox", { name: /Comment/i })
      ).not.toBeInTheDocument();
    });
  });

  describe("with showAddCommentsUI flag on", () => {
    beforeEach(() => {
      mockFlags.mockReturnValue({
        adminCommentsEnabled: true,
        showAddCommentsUi: true,
      });
    });

    test("shows the comment UI with an optional status", async () => {
      await renderReportCommentModalComponent();
      expect(
        screen.getByRole("heading", { name: "Add comment to report" })
      ).toBeInTheDocument();
      expect(
        screen.getByText(
          "Below CMS Project Officers can add comments or adjust the report status."
        )
      ).toBeInTheDocument();
      expect(
        screen.getAllByLabelText("Status (optional)")[1]
      ).toBeInTheDocument();
      expect(
        screen.getByText("External or Internal Comment")
      ).toBeInTheDocument();
      expect(
        screen.getByRole("textbox", { name: "Comment(optional)" })
      ).toBeEnabled();
      expect(screen.getByRole("button", { name: "Add comment" })).toBeEnabled();
      expect(
        screen.queryByRole("button", { name: "Update Status" })
      ).not.toBeInTheDocument();
    });

    test("fetches and shows previous comments and status changes", async () => {
      mockGetComments.mockResolvedValueOnce([
        {
          contextId: "mockContextId",
          created: 123456,
          id: "mock_commentId",
          author: "CMS User",
          authorEmail: "mockEmail",
          isInternal: false,
          comment: "",
          statusChange: ReportStatus.ACCEPTED,
        },
        {
          contextId: "mockContextId",
          created: 123456,
          id: "mock_commentId",
          author: "CMS User",
          authorEmail: "mockEmail",
          isInternal: false,
          comment: "Second comment from cms user",
        },
        {
          contextId: "mockContextId",
          created: 123456,
          id: "mock_commentId",
          author: "CMS User",
          authorEmail: "mockEmail",
          isInternal: false,
          comment: "First comment from cms user",
        },
      ] as Comment[]);
      await renderReportCommentModalComponent();
      expect(mockGetComments).toHaveBeenCalledWith(
        mockReport.id,
        mockReport.state
      );
      expect(screen.getByText("Previous Comments")).toBeInTheDocument();
      const commentBoxes = screen.getAllByRole("textbox");
      // new comment box, then two existing comments (no box for an empty
      // comment with only a status change); most recent comment first
      expect(commentBoxes).toHaveLength(3);
      expect(commentBoxes[1]).toHaveValue("Second comment from cms user");
      expect(commentBoxes[2]).toHaveValue("First comment from cms user");
      expect(
        screen.getByText("Status changed to: Accepted")
      ).toBeInTheDocument();
    });

    test("footer Close button closes the modal", async () => {
      await renderReportCommentModalComponent();
      // Top close link and footer Close button; no Cancel button
      const closeButtons = screen.getAllByRole("button", { name: "Close" });
      expect(closeButtons).toHaveLength(2);
      expect(
        screen.queryByRole("button", { name: "Cancel" })
      ).not.toBeInTheDocument();
      await userEvent.click(closeButtons[1]);
      expect(mockCloseHandler).toHaveBeenCalledTimes(1);
      expect(mockCloseHandler).toHaveBeenCalledWith();
      expect(mockCreateComment).not.toHaveBeenCalled();
    });

    test("admin user can save an external comment", async () => {
      await renderReportCommentModalComponent();
      await userEvent.type(
        screen.getByRole("textbox", { name: "Comment(optional)" }),
        "Test comment"
      );
      await userEvent.click(screen.getByText("External (Shared with States)"));
      await userEvent.click(screen.getByText("Add comment"));
      expect(mockCreateComment).toHaveBeenCalledWith(
        mockReport.id,
        mockReport.state,
        {
          comment: "Test comment",
          type: "report",
          isInternal: false,
        }
      );
    });

    test("admin user can make internal comments", async () => {
      await renderReportCommentModalComponent();
      await userEvent.type(
        screen.getByRole("textbox", { name: "Comment(optional)" }),
        "Test comment"
      );
      await userEvent.click(screen.getByText("Internal (CMS Only)"));
      await userEvent.click(screen.getByText("Add comment"));
      expect(mockCreateComment).toHaveBeenCalledWith(
        mockReport.id,
        mockReport.state,
        {
          comment: "Test comment",
          type: "report",
          isInternal: true,
        }
      );
    });

    test("admin user gets error if they do not select a comment type", async () => {
      await renderReportCommentModalComponent();
      await userEvent.type(
        screen.getByRole("textbox", { name: "Comment(optional)" }),
        "Test comment"
      );
      await userEvent.click(screen.getByText("Add comment"));
      expect(screen.getByText("Please select a comment type.")).toBeVisible();
      expect(mockCreateComment).not.toHaveBeenCalled();
    });

    test("admin user must change status or provide a comment to submit", async () => {
      await renderReportCommentModalComponent();
      await userEvent.click(screen.getByText("External (Shared with States)"));
      await userEvent.click(screen.getByText("Add comment"));
      expect(
        screen.getByText("Must change Status or provide a Comment to submit.")
      ).toBeVisible();
      expect(mockCreateComment).not.toHaveBeenCalled();
    });

    test("admin user can accept a submitted report", async () => {
      await renderReportCommentModalComponent(mockSubmittedReport);
      await userEvent.click(screen.getAllByLabelText("Status (optional)")[1]);
      await userEvent.click(screen.getByRole("option", { name: "Accepted" }));
      await userEvent.click(screen.getByText("External (Shared with States)"));
      await userEvent.click(screen.getByText("Add comment"));
      expect(mockAcceptReport).toHaveBeenCalled();
      expect(mockCreateComment).toHaveBeenCalledWith(
        mockSubmittedReport.id,
        mockSubmittedReport.state,
        {
          comment: "",
          type: "report",
          isInternal: false,
          statusChange: ReportStatus.ACCEPTED,
        }
      );
    });

    test("state user must leave a comment to submit", async () => {
      mockedUseStore.mockReturnValue(mockUseStore);
      await renderReportCommentModalComponent();
      expect(screen.getByRole("textbox", { name: "Comment" })).toBeEnabled();
      await userEvent.click(screen.getByText("Add comment"));
      expect(screen.getByText("A comment is required.")).toBeVisible();
    });

    test("admin user cannot edit comment when adminCommentsEnabled is false", async () => {
      mockFlags.mockReturnValue({
        adminCommentsEnabled: false,
        showAddCommentsUi: true,
      });
      await renderReportCommentModalComponent();
      expect(
        screen.getByRole("textbox", { name: "Comment(optional)" })
      ).toBeDisabled();
      expect(
        screen.getByRole("button", { name: "Add comment" })
      ).toBeDisabled();
    });

    test("other users can never edit comment", async () => {
      mockedUseStore.mockReturnValue(mockHelpDeskUserStore);
      await renderReportCommentModalComponent();
      expect(screen.getByRole("textbox", { name: "Comment" })).toBeDisabled();
    });
  });

  testA11yAct(ReportCommentModalComponent());
});
