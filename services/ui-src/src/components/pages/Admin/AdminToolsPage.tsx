import { Link as RouterLink } from "react-router";
import {
  Heading,
  Link,
  List,
  ListItem,
  Text,
  useDisclosure,
} from "@chakra-ui/react";
import { AdminCreateReportModal, PageTemplate } from "components";
import { useStore } from "utils";
import { UserRoles } from "@pasrr/shared";

interface AdminToolBase {
  text: string;
  description: string;
  roles?: UserRoles[];
}

interface AdminLinkTool extends AdminToolBase {
  type: "link";
  to: string;
}

interface AdminButtonTool extends AdminToolBase {
  type: "button";
  onClick: () => void;
}

type AdminTool = AdminLinkTool | AdminButtonTool;

export const AdminToolsPage = () => {
  const { userRole } = useStore().user ?? {};
  const createReportModal = useDisclosure();

  const tools: AdminTool[] = [
    {
      text: "Banner editor",
      type: "link",
      to: "/admin/banner-editor",
      description: "Create banners to display on report dashboard(s).",
    },
    {
      text: "Create a report",
      type: "button",
      onClick: createReportModal.onOpen,
      description: "Create previous year report for state users.",
    },
    {
      text: "Notifications",
      type: "link",
      to: "/notifications",
      description:
        "Assign CMS PASRR team members to the states they manage so they receive report notifications.",
      roles: [UserRoles.APPROVER],
    },
  ];
  const visibleTools = tools.filter(
    ({ roles }) => !roles || roles.includes(userRole as UserRoles)
  );

  return (
    <PageTemplate>
      <Heading as="h1" variant="h1">
        Admin tools
      </Heading>
      <List>
        {visibleTools.map((tool) => (
          <ListItem key={tool.text} sx={sx.toolItem}>
            <Text sx={sx.toolLink}>
              {tool.type === "link" ? (
                <Link as={RouterLink} to={tool.to}>
                  {tool.text}
                </Link>
              ) : (
                <Link
                  as="button"
                  type="button"
                  sx={sx.buttonLink}
                  onClick={tool.onClick}
                >
                  {tool.text}
                </Link>
              )}
            </Text>
            <Text>{tool.description}</Text>
          </ListItem>
        ))}
      </List>
      <AdminCreateReportModal modalDisclosure={createReportModal} />
    </PageTemplate>
  );
};

const sx = {
  toolItem: {
    borderTop: "1px solid",
    borderColor: "gray_lighter",
    marginBottom: "spacer2",
    paddingY: "spacer2",
    "&:first-of-type": {
      borderTop: 0,
    },
  },
  toolLink: {
    fontWeight: "bold",
    marginBottom: "spacer1",
  },
  buttonLink: {
    "&:focus, &:focus:visited": {
      color: "base",
    },
  },
};
