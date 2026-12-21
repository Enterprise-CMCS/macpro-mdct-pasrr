import { ComponentStyleConfig, theme } from "@chakra-ui/react";

const baseStyles = {
  table: {
    th: {
      borderColor: "gray_light",
      fontSize: "heading_sm",
      fontWeight: "heading_sm_bold",
      paddingLeft: 0,
      paddingRight: "spacer4",
      paddingY: "spacer2",
      letterSpacing: "normal",
      textTransform: "none",
      "&:not([scope='row'])": {
        borderBottom: "1px solid",
        color: "gray",
        paddingX: 0,
      },
    },
    tr: {
      borderBottom: "1px solid",
      borderColor: "gray_light",
    },
    td: {
      paddingLeft: 0,
      borderColor: "gray_light",
      textAlign: "left",
      "&:last-of-type": {
        paddingRight: 0,
      },
    },
    ".ds-c-inline-error": {
      color: "error_dark !important",
    },
  },
};

const stripedVariant = () => ({
  ...theme.components.Table.variants!.striped,
  table: {
    maxWidth: "100%",
    "tr td:first-of-type": {
      width: "8rem",
      fontWeight: "semibold",
    },
    td: {
      padding: "spacer1",
    },
    "td, tr": {
      border: 0,
    },
  },
});
const statusVariant = {
  td: {
    fontSize: "heading_sm",
    padding: "0.75rem",
    paddingLeft: 0,
    "&:first-of-type": {
      width: "65%",
      fontWeight: "heading_sm_bold",
    },
    "&:nth-of-type(2)": {
      width: "25%",
      div: {
        display: "flex",
      },
    },
    ".mobile &": {
      border: 0,
      width: "100%",
      paddingY: "spacer1",
    },
  },
  tr: {
    ".mobile &": {
      display: "grid",
      gridTemplateColumns: "50% 50%",
      paddingY: "spacer1",
    },
  },
  th: {
    ".mobile &": {
      "&:last-of-type": {
        display: "none",
      },
      padding: 0,
    },
    "tr &": {
      border: 0,
    },
  },
};

const exportVariant = {
  table: {
    tr: {
      borderColor: "gray_lighter",
    },
    th: {
      borderColor: "gray_lighter",
      "&:not([scope='row'])": {
        borderColor: "gray_lighter",
      },
    },
    td: {
      borderColor: "gray_lighter",
      fontSize: "heading_sm",
      width: "50%",
      "p:first-of-type": {
        fontWeight: "heading_sm_bold",
        color: "black",
      },
      "&:first-of-type": {
        "p:nth-of-type(2)": {
          color: "gray_medium",
        },
      },
    },
  },
};

const reportDetailsVariant = {
  table: {
    tr: {
      border: 0,
    },
    th: {
      borderColor: "transparent",
      "&:not([scope='row'])": {
        borderColor: "transparent",
      },
    },
    td: {
      borderColor: "transparent",
      fontSize: "body_sm",
      padding: 0,
      color: "black",
      width: "25%",
    },
  },
};

const metricVariant = {
  table: {
    boxShadow: "0px 2px 8px 0px #0000001F",
    th: {
      background: "primary_darkest",
      "&:not([scope='row'])": {
        color: "white",
        paddingX: "0.75rem",
        paddingY: "spacer2",
      },
    },
    tr: {
      border: 0,
      padding: "spacer2",

      "&:nth-of-type(even)": {
        background: "gray_lightest_highlight",
      },
      "&.white": {
        background: "white",
      },
      "&.grey": {
        background: "gray_lightest_highlight",
      },
    },
    td: {
      border: 0,
      paddingX: "0.75rem",
      paddingY: "spacer2",
      "label, button": {
        margin: 0,
        display: "flex",
        justifyContent: "center",
      },
      ".chakra-checkbox span": {
        width: "32px",
        height: "32px",
        borderColor: "black",
        svg: {
          width: "1.4rem",
        },
      },
      ".ds-c-single-input-date-field": {
        minWidth: "100px",
      },
      ".ds-c-label-mask": {
        display: "none",
      },
      ".ds-c-label": {
        border: 0,
        clip: "rect(0 0 0 0)",
        height: "1px",
        margin: "-1px",
        overflow: "hidden",
        padding: 0,
        position: "absolute",
        width: "1px",
      },
      input: {
        fieldSizing: "content",
        minWidth: "50px",
      },
      "&:last-of-type": {
        paddingRight: "0.75rem",
      },
      verticalAlign: "bottom",
    },
  },
};

const summationVariant = {
  table: {
    tr: {
      border: 0,
      "&:nth-of-type(even)": {
        background: "gray_lightest_highlight",
      },
      "&.white": {
        background: "white",
      },
      "&.grey": {
        background: "gray_lightest_highlight",
      },
      "&.has-error": {
        td: {
          verticalAlign: "bottom",
        },
      },
    },
    td: {
      border: 0,
      lineHeight: "body_md",
      paddingX: "spacer2",
      paddingY: "spacer1",
      verticalAlign: "middle",
      input: {
        fieldSizing: "content",
        minWidth: "3rem",
        maxWidth: "30rem",
      },
      "label, button": {
        margin: 0,
        display: "flex",
        justifyContent: "center",
      },
      ".ds-c-label": {
        border: 0,
        clip: "rect(0 0 0 0)",
        height: "1px",
        margin: "-1px",
        overflow: "hidden",
        padding: 0,
        position: "absolute",
        width: "1px",
      },
      ".ds-c-label-mask": {
        display: "none",
      },
      "&:last-of-type": {
        paddingRight: "spacer2",
      },
    },
    tbody: {
      td: {
        "&:first-of-type": {
          maxWidth: "25rem",
        },
        "&:nth-of-type(2)": {
          maxWidth: "10rem",
        },
      },
    },
    thead: {
      th: {
        background: "primary_darkest",
        fontSize: "body_lg",
        "&:not([scope='row'])": {
          border: 0,
          color: "white",
          paddingX: "spacer2",
          paddingY: "1.25rem",
        },
      },
    },
    tfoot: {
      td: {
        background: "gray_lighter",
        fontWeight: "bold",
        padding: "spacer2",
        textAlign: "right",
        "&:first-of-type": {
          textAlign: "left",
        },
      },
    },
  },
};

const pdfVariant = {
  table: {
    // Prevent browsers from repeating the total on each printed page of a split table.
    "@media print": { tfoot: { display: "table-row-group" } },
    th: {
      "&:not([scope='row'])": {
        borderBottomWidth: "2px",
      },
    },
    tr: {
      "&.borderless": {
        border: 0,
      },
    },
    td: {
      fontSize: "body_sm",
    },
    tbody: {
      td: {
        "&:first-of-type": {
          maxWidth: "25rem",
        },
      },
    },
  },
};

const variants = {
  striped: stripedVariant,
  status: statusVariant,
  export: exportVariant,
  reportDetails: reportDetailsVariant,
  metric: metricVariant,
  pdf: pdfVariant,
  summation: summationVariant,
};

const sizes = {};

const tableTheme: ComponentStyleConfig = {
  baseStyle: baseStyles,
  sizes: sizes,
  variants: variants,
};

export default tableTheme;
