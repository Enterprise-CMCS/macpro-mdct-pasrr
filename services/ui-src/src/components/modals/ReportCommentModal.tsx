import { Fragment, useEffect, useState } from "react";
import {
  TextField,
  Dropdown,
  DropdownChangeObject,
  DropdownOption,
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
import { acceptReport, releaseReport, useStore } from "utils";
import { useFlags } from "launchdarkly-react-client-sdk";
import {
  createComment,
  getComments,
} from "utils/api/requestMethods/commentMethods";
import { PreviousComments } from "./PreviousComments";
import { Modal } from "./Modal";

const AdminReportStatusOptions = [
  ReportStatus.SUBMITTED,
  ReportStatus.ACCEPTED,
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
   * The SDK camelCases flag keys, so "showAddCommentsUI" is read as
   * showAddCommentsUi.
   */
  const showCommentUI = !!useFlags()?.showAddCommentsUi;

  const initialValues: {
    comment: string;
    status: string;
    commentType: "external" | "internal" | "";
  } = {
    comment: "",
    status: status,
    commentType: userIsAdmin ? "" : "external",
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
  const [statusOptions, setStatusOptions] = useState<DropdownOption[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [pastComments, setPastComments] = useState<Comment[]>([]);

  const commentsDisabled = !userIsEndUser && !userIsAdmin;
  const commentsOptional = userIsAdmin;
  const statusDisabled = status !== ReportStatus.SUBMITTED || !userIsAdmin;
  // Status is the only input while the comment UI is hidden, so require it
  const statusRequired = !showCommentUI;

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
    if (showCommentUI) fetchComments();
    const statuses = new Set([...AdminReportStatusOptions, status]);
    const statusOptions = [];
    for (const status of statuses.values()) {
      statusOptions.push({
        label: status,
        value: status,
      });
    }
    setStatusOptions(statusOptions);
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

      if (showCommentUI && userIsAdmin && displayValue.commentType === "") {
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
        } else if (displayValue.status === ReportStatus.ACCEPTED) {
          await acceptReport(selectedReport);
        }
      }

      await createComment(id, state, {
        comment: displayValue.comment,
        type: CommentType.REPORT,
        isInternal: displayValue.commentType === "internal",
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

  // Close without reloading reports. Wrapped so the close buttons' click event
  // isn't passed through as onClose's shouldReload argument.
  const closeModal = () => modalDisclosure.onClose();

  const modalProps = showCommentUI
    ? {
        onConfirmHandler: closeModal,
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
            "Below CMS Project Officers can update the report status.",
          actionButtonText: "Update Status",
          closeButtonText: "Cancel",
        },
      };

  return (
    <Modal
      modalDisclosure={{
        isOpen: modalDisclosure.isOpen,
        onClose: closeModal,
      }}
      {...modalProps}
    >
      <Flex direction="column" gap="spacer4" marginBottom="spacer4">
        <Text fontSize="body_lg" fontWeight="body_lg">
          <b>Report:</b> {name}
        </Text>
        {errorMessages.overall && (
          <Text fontSize="body_md" color="red">
            {errorMessages.overall}
          </Text>
        )}

        {userIsAdmin && (
          <Dropdown
            label={
              <>
                Status
                {!statusRequired && (
                  <span className="optionalText"> (optional)</span>
                )}
              </>
            }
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
        {showCommentUI && (
          <Fragment>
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
                    value: "external",
                  },
                  { label: "Internal (CMS Only)", value: "internal" },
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
          </Fragment>
        )}
      </Flex>
      {showCommentUI && (
        <Fragment>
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
        </Fragment>
      )}
    </Modal>
  );
};

interface Props {
  modalDisclosure: {
    isOpen: boolean;
    onClose: (shouldReport?: boolean) => void;
  };
  selectedReport: Report | LiteReport;
}
