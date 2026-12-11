import { Link as RouterLink } from "react-router";
import {
  Button,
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

type AdminTool = {
  text: string;
  description: string;
  roles?: UserRoles[];
} & ({ type: "link"; to: string } | { type: "button"; onClick: () => void });

export const AdminToolsPage = () => {
  const { userRole } = useStore().user ?? {};
  const createReportModal = useDisclosure();

  const tools: AdminTool[] = [
    {
      text: "Banner editor",
      type: "link",
      to: "/admin/banner-editor",
      description:
        "Create and edit announcement banners to display on state report dashboards.",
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
        "Assign CMS Project Officers to the states they manage and receive report notifications.",
      roles: [UserRoles.APPROVER],
    },
  ];
  const visibleTools = tools.filter(
    ({ roles }) => !roles || roles.includes(userRole as UserRoles)
  );

  return (
    <PageTemplate>
      <Heading as="h1" variant="h1" sx={sx.headerText}>
        Admin tools
      </Heading>
      <List sx={sx.toolList}>
        {visibleTools.map((tool) => (
          <ListItem key={tool.text} sx={sx.toolItem}>
            {tool.type === "link" ? (
              <Link as={RouterLink} to={tool.to} sx={sx.toolLink}>
                {tool.text}
              </Link>
            ) : (
              <Button variant="link" onClick={tool.onClick} sx={sx.toolLink}>
                {tool.text}
              </Button>
            )}
            <Text sx={sx.toolDescription}>{tool.description}</Text>
          </ListItem>
        ))}
      </List>
      <AdminCreateReportModal
        modalDisclosure={{
          isOpen: createReportModal.isOpen,
          onClose: createReportModal.onClose,
        }}
      />
    </PageTemplate>
  );
};

const sx = {
  headerText: {
    marginBottom: "spacer4",
  },
  toolList: {
    padding: 0,
    margin: 0,
  },
  toolItem: {
    paddingY: "spacer2",
  },
  toolLink: {
    fontWeight: "bold",
  },
  toolDescription: {
    marginTop: "spacer1",
  },
};
