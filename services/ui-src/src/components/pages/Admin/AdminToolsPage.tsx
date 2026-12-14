import { Link as RouterLink } from "react-router";
import { Heading, Link, List, ListItem, Text } from "@chakra-ui/react";
import { PageTemplate } from "components";
import { useStore } from "utils";
import { UserRoles } from "@pasrr/shared";

type AdminTool = {
  text: string;
  to: string;
  description: string;
  roles?: UserRoles[];
};

const tools: AdminTool[] = [
  {
    text: "Banner editor",
    to: "/admin/banner-editor",
    description: "Create banners to display on report dashboard(s).",
  },
  {
    text: "Notifications",
    to: "/notifications",
    description:
      "Assign CMS PASRR team members to the states they manage so they receive report notifications.",
    roles: [UserRoles.APPROVER],
  },
];

export const AdminToolsPage = () => {
  const { userRole } = useStore().user ?? {};
  const visibleTools = tools.filter(
    ({ roles }) => !roles || roles.includes(userRole as UserRoles)
  );

  return (
    <PageTemplate>
      <Heading as="h1" variant="h1">
        Admin tools
      </Heading>
      <List>
        {visibleTools.map(({ text, to, description }) => (
          <ListItem key={to} sx={sx.toolItem}>
            <Text sx={sx.toolLink}>
              <Link as={RouterLink} to={to}>
                {text}
              </Link>
            </Text>
            <Text>{description}</Text>
          </ListItem>
        ))}
      </List>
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
};
