import { MockedFunction } from "vitest";
import { ReportCommentDrawer } from "./ReportCommentDrawer";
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

const ReportCommentDrawerComponent = (report = mockReport) => (
  <ReportCommentDrawer
    modalDisclosure={{
      isOpen: true,
      onClose: mockCloseHandler,
    }}
    selectedReport={report}
  />
);

const renderReportCommentDrawerComponent = async (report = mockReport) => {
  render(ReportCommentDrawerComponent(report));
  await waitFor(() => expect(mockGetComments).toHaveBeenCalled());
};
describe("ReportCommentDrawer component", () => {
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
      await renderReportCommentDrawerComponent();
    });
    test("shows the contents", () => {
      expect(
        screen.getByRole("dialog", { name: "Update report status" })
      ).toBeInTheDocument();
      expect(
        screen.getByText(
          "Below CMS Project Officers can update the report status."
        )
      ).toBeInTheDocument();
      expect(screen.getAllByLabelText("StatusRequired")[1]).toBeInTheDocument();
    });

    test("marks the status dropdown as required", () => {
      const requiredTags = screen.getAllByText("Required");
      expect(requiredTags.length).toBeGreaterThan(0);
      requiredTags.forEach((tag) => expect(tag).toHaveClass("requiredText"));
      expect(screen.queryByText(/\(optional\)/)).not.toBeInTheDocument();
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

    test("Modals close button can be clicked", async () => {
      await userEvent.click(screen.getByRole("button", { name: /Close/ }));
      expect(mockCloseHandler).toHaveBeenCalledTimes(1);
    });

    test("Status dropdown and Update Status button disabled for unsubmitted report", async () => {
      const statusDropdown = screen.getAllByLabelText("StatusRequired")[1];
      expect(statusDropdown).toBeDisabled();
      expect(
        screen.getByRole("button", { name: "Update Status" })
      ).toBeDisabled();
    });
  });
  describe("submitted report", () => {
    beforeEach(async () => {
      mockedUseStore.mockReturnValue(mockAdminUserStore);
      await renderReportCommentDrawerComponent(mockSubmittedReport);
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
      await userEvent.click(screen.getAllByLabelText("StatusRequired")[1]);
      await userEvent.click(screen.getByRole("option", { name: "Accepted" }));
      expect(
        screen.queryByText("A new status is required.")
      ).not.toBeInTheDocument();
    });

    test("Admin can release a submitted report", async () => {
      const statusDropdown = screen.getAllByLabelText("StatusRequired")[1];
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
      const statusDropdown = screen.getAllByLabelText("StatusRequired")[1];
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

  describe("Comment functionality", () => {
    describe("with previous comments", () => {
      beforeEach(async () => {
        vi.clearAllMocks();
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

        await renderReportCommentDrawerComponent();
      });

      test("Shows previous comments and status changes", async () => {
        const previousComments = screen.getAllByRole("textbox");
        expect(previousComments).toHaveLength(2); // two for existing, no textbox for empty comment with status change
        // most recent comment should be first in the list
        expect(previousComments[0]).toHaveValue("Second comment from cms user");
        expect(previousComments[1]).toHaveValue("First comment from cms user");
        expect(
          screen.getByText("Status changed to: Accepted")
        ).toBeInTheDocument();
      });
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
      await renderReportCommentDrawerComponent(mockSubmittedReport);
      expect(
        screen.getByRole("button", { name: "Update Status" })
      ).toBeEnabled();
    });

    test("admin user cannot submit when flag false", async () => {
      mockFlags.mockReturnValue({
        adminCommentsEnabled: false,
      });
      mockedUseStore.mockReturnValue(mockAdminUserStore);
      await renderReportCommentDrawerComponent(mockSubmittedReport);
      expect(
        screen.getByRole("button", { name: "Update Status" })
      ).toBeDisabled();
    });

    test("other users can never submit", async () => {
      mockFlags.mockReturnValue({
        adminCommentsEnabled: true,
      });
      mockedUseStore.mockReturnValue(mockHelpDeskUserStore);
      await renderReportCommentDrawerComponent(mockSubmittedReport);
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
      await renderReportCommentDrawerComponent();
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

    test("footer Close button closes the drawer", async () => {
      await renderReportCommentDrawerComponent();
      // Header close link and footer Close button
      const closeButtons = screen.getAllByRole("button", { name: "Close" });
      expect(closeButtons).toHaveLength(2);
      await userEvent.click(closeButtons[1]);
      expect(mockCloseHandler).toHaveBeenCalledTimes(1);
      expect(mockCreateComment).not.toHaveBeenCalled();
    });

    test("admin user can save an external comment", async () => {
      await renderReportCommentDrawerComponent();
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
      await renderReportCommentDrawerComponent();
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
      await renderReportCommentDrawerComponent();
      await userEvent.type(
        screen.getByRole("textbox", { name: "Comment(optional)" }),
        "Test comment"
      );
      await userEvent.click(screen.getByText("Add comment"));
      expect(screen.getByText("Please select a comment type.")).toBeVisible();
      expect(mockCreateComment).not.toHaveBeenCalled();
    });

    test("admin user must change status or provide a comment to submit", async () => {
      await renderReportCommentDrawerComponent();
      await userEvent.click(screen.getByText("External (Shared with States)"));
      await userEvent.click(screen.getByText("Add comment"));
      expect(
        screen.getByText("Must change Status or provide a Comment to submit.")
      ).toBeVisible();
      expect(mockCreateComment).not.toHaveBeenCalled();
    });

    test("admin user can accept a submitted report", async () => {
      await renderReportCommentDrawerComponent(mockSubmittedReport);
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
      await renderReportCommentDrawerComponent();
      expect(screen.getByRole("textbox", { name: "Comment" })).toBeEnabled();
      await userEvent.click(screen.getByText("Add comment"));
      expect(screen.getByText("A comment is required.")).toBeVisible();
    });

    test("admin user cannot edit comment when adminCommentsEnabled is false", async () => {
      mockFlags.mockReturnValue({
        adminCommentsEnabled: false,
        showAddCommentsUi: true,
      });
      await renderReportCommentDrawerComponent();
      expect(
        screen.getByRole("textbox", { name: "Comment(optional)" })
      ).toBeDisabled();
      expect(
        screen.getByRole("button", { name: "Add comment" })
      ).toBeDisabled();
    });

    test("other users can never edit comment", async () => {
      mockedUseStore.mockReturnValue(mockHelpDeskUserStore);
      await renderReportCommentDrawerComponent();
      expect(screen.getByRole("textbox", { name: "Comment" })).toBeDisabled();
    });
  });

  testA11yAct(ReportCommentDrawerComponent());
});
