export const en = {
  contents: "On this page",
  search: "Search Wikipedia",
  theme: "Toggle color theme",
  original: "Original view",
  restore: "Modern view",
  article: "Encyclopedia",
  top: "Overview",
};

export const enDevelopment = {
  development: "Development",
  developmentSwitcher: "Development view switcher",
  language: {
    label: "Preview language",
    automatic: "Auto (page language)",
  },
  inspector: {
    button: "Inspect page",
    panel: "Page content inspection",
    title: "Visual inspection",
    close: "Close inspection panel",
    articleText: "Article text",
    textChanged: "Different from original",
    noText: "No text",
    image: "Image",
    imageFailed: "Failed to load",
    pageWidth: "Page width",
    reviewCount: (count: number): string => `${count} ${count === 1 ? "item" : "items"} to review`,
    intact: "Article structure looks intact",
    review: "Review",
    hiddenControls: "Original controls hidden by this layout",
    comparison: "Original / current",
    metrics: {
      headings: "Headings",
      paragraphs: "Paragraphs",
      images: "Images",
      tables: "Tables",
      citations: "Citations",
      links: "Links",
    },
    hiddenUi: {
      header: "Original header",
      menu: "Original menu",
      sidePanel: "Original side panel",
      pageTools: "Page tools",
      notices: "Site notices",
      language: "Language selector",
      contents: "Original contents",
      subtitle: "Page subtitle",
      badges: "Page badges",
      titleTools: "Title bar tools",
    },
  },
};

export type Messages = typeof en;
export type DevelopmentMessages = typeof enDevelopment;
