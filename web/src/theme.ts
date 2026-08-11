import { createTheme, type MantineColorsTuple } from "@mantine/core";

const tealAccent: MantineColorsTuple = [
  "#e6fffb",
  "#c3fff4",
  "#96f6e4",
  "#63e6d0",
  "#36d4bc",
  "#1bbfa7",
  "#0fa892",
  "#0b8a78",
  "#0a6f62",
  "#06574d",
];

export const theme = createTheme({
  primaryColor: "tealAccent",
  colors: {
    tealAccent,
  },
  fontFamily: '"IBM Plex Sans", "Segoe UI", sans-serif',
  fontFamilyMonospace: '"IBM Plex Mono", ui-monospace, monospace',
  defaultRadius: "md",
  headings: {
    fontFamily: '"IBM Plex Sans", "Segoe UI", sans-serif',
    fontWeight: "600",
  },
});
