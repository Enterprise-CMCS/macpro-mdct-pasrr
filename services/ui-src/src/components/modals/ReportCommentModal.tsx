import { useEffect, useState } from "react";
import {
  TextField,
  Dropdown,
  DropdownChangeObject,
  ChoiceList,
} from "@cmsgov/design-system";
import { Divider, Text, Spinner, Button, Flex } from "@chakra-ui/react";
import {
  ReportStatus,
  Report,
  CommentType,
  Comment,
  LiteReport,
} from "@pasrr/shared";
import { completeReport, optionalTag, releaseReport, useStore } from "utils";
import { getStatus } from "utils/other/status";
import { useFlags } from "launchdarkly-react-client-sdk";
import {
  createComment,
  getComments,
} from "utils/api/requestMethods/commentMethods";
import { PreviousComments } from "./PreviousComments";
import { Modal } from "./Modal";

enum CommentVisibility {
  EXTERNAL = "external",
  INTERNAL = "internal",
}

const AdminReportStatusOptions = [
  ReportStatus.SUBMITTED,
  ReportStatus.COMPLETED,
  "Unlock",
];

export const ReportCommentModal = ({
  modalDisclosure,
  selectedReport,
}: Props) => {
  const { name, status, state, id } = selectedReport;
  const { userIsAdmin, userIsEndUser } = useStore().user ?? {};

  /*
   * The comment UI is hidden unless the showAddCommentsUI LaunchDarkly flag is
   * on, so this modal only updates a report's status. The comment logic here and
   * the backend comment support are kept in case we need to bring it back.
   */
  const showAddCommentsUi = Boolean(useFlags()?.showAddCommentsUi);

  const initialValues: {
    comment: string;
    status: string;
    commentType: CommentVisibility | "";
  } = {
    comment: "",
    status: status,
    commentType: userIsAdmin ? "" : CommentVisibility.EXTERNAL,
  };

  const noErrorState = {
    comment: "",
    status: "",
    overall: "",
    commentType: "",
  };

  const [displayValue, setDisplayValue] = useState(initialValues);
  const [errorMessages, setErrorMessages] = useState(noErrorState);
  const [commentsLoading, setCommentsLoading] = useState<boolean>(false);
  const [submitting, setSubmitting] = useState(false);
  const [pastComments, setPastComments] = useState<Comment[]>([]);

  const commentsDisabled = !userIsEndUser && !userIsAdmin;
  const commentsOptional = userIsAdmin;
  const statusDisabled = status !== ReportStatus.SUBMITTED || !userIsAdmin;
  // Status is the only input while the comment UI is hidden, so require it
  const statusRequired = !showAddCommentsUi;
  const statusOptions = [...new Set([...AdminReportStatusOptions, status])].map(
    (value) => ({
      label: value === status ? getStatus(selectedReport) : value,
      value,
    })
  );

  const fetchComments = async () => {
    setCommentsLoading(true);
    setPastComments([]);
    try {
      const comments = await getComments(id, state);
      setPastComments(comments);
    } catch (error) {
      console.error("Error fetching comments:", error);
      setErrorMessages((prev) => ({
        ...prev,
        overall:
          "There was an error fetching comments for this report. Please try again.",
      }));
    } finally {
      setCommentsLoading(false);
    }
  };

  useEffect(() => {
    if (showAddCommentsUi) fetchComments();
  }, []);

  const onChange = (
    event: React.ChangeEvent<HTMLInputElement> | DropdownChangeObject
  ) => {
    const { name, value } = event.target;
    setDisplayValue((prev) => ({
      ...prev,
      [name]: value,
    }));
    if (value) {
      setErrorMessages({
        ...errorMessages,
        [name]: "",
      });
    }
  };

  const onSubmit = async () => {
    setSubmitting(true);
    setErrorMessages(noErrorState);

    try {
      if (commentsDisabled) {
        return;
      }

      if (showAddCommentsUi && userIsAdmin && displayValue.commentType === "") {
        setErrorMessages({
          ...noErrorState,
          commentType: "Please select a comment type.",
        });
        return;
      }

      const didStatusChange = displayValue.status !== status;
      if (statusRequired && !didStatusChange) {
        setErrorMessages({
          ...noErrorState,
          status: "A new status is required.",
        });
        return;
      }

      const commentsEmpty = displayValue.comment.trim() === "";
      if (commentsEmpty && !commentsOptional) {
        setErrorMessages({
          ...noErrorState,
          comment: "A comment is required.",
        });
        return;
      }

      // Comments are optional for admins
      if ((!didStatusChange || !commentsOptional) && commentsEmpty) {
        setErrorMessages({
          ...noErrorState,
          overall: "Must change Status or provide a Comment to submit.",
        });
        return;
      }

      if (!statusDisabled && didStatusChange) {
        if (displayValue.status === "Unlock") {
          await releaseReport(selectedReport);
        } else if (displayValue.status === ReportStatus.COMPLETED) {
          await completeReport(selectedReport);
        }
      }

      await createComment(id, state, {
        comment: displayValue.comment,
        type: CommentType.REPORT,
        isInternal: displayValue.commentType === CommentVisibility.INTERNAL,
        ...(didStatusChange && { statusChange: displayValue.status }),
      });

      // Force close because status changed and need to refetch reports to get new status
      if (didStatusChange) return modalDisclosure.onClose(true);

      fetchComments();
      setDisplayValue((prev) => ({
        ...prev,
        comment: "",
      }));
    } catch (error) {
      console.error("Error creating comment:", error);
      setErrorMessages({
        ...noErrorState,
        overall:
          "There was an error submitting your comment. Please try again.",
      });
    } finally {
      setSubmitting(false);
    }
  };

  const modalProps = showAddCommentsUi
    ? {
        onConfirmHandler: modalDisclosure.onClose,
        content: {
          heading: "Add comment to report",
          subheading: userIsAdmin
            ? "Below CMS Project Officers can add comments or adjust the report status."
            : "Enter a comment below to comment on the report. A notification will be sent to your CMS Project Officer.",
          actionButtonText: "Close",
        },
      }
    : {
        onConfirmHandler: onSubmit,
        submitting,
        disableConfirm: statusDisabled,
        content: {
          heading: "Update report status",
          subheading:
            'CMS Business Owner Representatives, Approvers, and Project Officers can update the status of a report after the state submits it. Select "Completed" when you finish your review or "Unlock" to send it back to the state for edits.',
          actionButtonText: "Update Status",
          closeButtonText: "Cancel",
        },
      };

  return (
    <Modal modalDisclosure={modalDisclosure} {...modalProps}>
      <Flex direction="column" gap="spacer4" marginBottom="spacer4">
        <Text fontSize="body_lg">
          <b>Report:</b> {name}
        </Text>
        {errorMessages.overall && (
          <Text fontSize="body_md" color="red">
            {errorMessages.overall}
          </Text>
        )}

        {userIsAdmin && (
          <Dropdown
            label={optionalTag({
              label: "Status",
              required: statusRequired,
              skipOptionalTag: statusRequired,
            })}
            hint={
              statusDisabled
                ? "You can only update the status of a submitted report."
                : undefined
            }
            name="status"
            onChange={onChange}
            options={statusOptions}
            value={displayValue.status}
            disabled={statusDisabled}
            errorMessage={errorMessages.status}
          />
        )}
        {showAddCommentsUi && (
          <>
            {userIsAdmin && (
              <ChoiceList
                label="External or Internal Comment"
                hint="Choose whether this comment is hidden from the state or shared."
                name="commentType"
                type="radio"
                onChange={onChange}
                errorMessage={errorMessages.commentType}
                choices={[
                  {
                    label: "External (Shared with States)",
                    value: CommentVisibility.EXTERNAL,
                  },
                  {
                    label: "Internal (CMS Only)",
                    value: CommentVisibility.INTERNAL,
                  },
                ]}
              />
            )}
            <TextField
              name={"comment"}
              label={
                <>
                  Comment
                  {commentsOptional && (
                    <span className="optionalText"> (optional)</span>
                  )}
                </>
              }
              onChange={onChange}
              value={displayValue.comment}
              disabled={commentsDisabled}
              multiline
              rows={3}
              errorMessage={errorMessages.comment}
            />
          </>
        )}
      </Flex>
      {showAddCommentsUi && (
        <>
          <Button
            onClick={onSubmit}
            isDisabled={commentsDisabled}
            isLoading={submitting}
            variant="outline"
          >
            Add comment
          </Button>
          <Divider marginTop={"spacer3"} borderColor={"black"} />
          {commentsLoading ? (
            <Flex gap="spacer2" alignItems="center" marginTop="spacer4">
              <Spinner size="md" />
              <Text>Comments loading...</Text>
            </Flex>
          ) : null}
          {pastComments.length > 0 ? (
            <PreviousComments
              comments={pastComments}
              userIsAdmin={userIsAdmin!}
            />
          ) : null}
        </>
      )}
    </Modal>
  );
};

interface Props {
  modalDisclosure: {
    isOpen: boolean;
    onClose: (shouldReload?: boolean) => void;
  };
  selectedReport: Report | LiteReport;
}
