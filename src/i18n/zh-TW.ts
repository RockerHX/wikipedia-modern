import type { DevelopmentMessages, Messages } from "./en";

export const zhTW: Messages = {
  contents: "本頁目錄",
  search: "搜尋維基百科",
  theme: "切換明暗主題",
  original: "檢視原版",
  restore: "現代閱讀",
  article: "百科條目",
  top: "概覽",
};

export const zhTWDevelopment: DevelopmentMessages = {
  development: "開發模式",
  developmentSwitcher: "開發視覺切換",
  language: {
    label: "預覽語言",
    automatic: "自動（跟隨頁面）",
  },
  inspector: {
    button: "檢查頁面",
    panel: "頁面內容檢查",
    title: "視覺檢查",
    close: "關閉檢查面板",
    articleText: "正文文字",
    textChanged: "與原版不同",
    noText: "無文字",
    image: "圖片",
    imageFailed: "載入失敗",
    pageWidth: "頁面寬度",
    reviewCount: (count: number): string => `${count} 項需要複核`,
    intact: "正文結構檢查通過",
    review: "需要複核",
    hiddenControls: "新版版面隱藏的原站控制項",
    comparison: "原版 / 目前",
    metrics: {
      headings: "章節標題",
      paragraphs: "段落",
      images: "圖片",
      tables: "表格",
      citations: "引用",
      links: "連結",
    },
    hiddenUi: {
      header: "原站頂部列",
      menu: "原站左側選單",
      sidePanel: "原站右側欄",
      pageTools: "原站頁面工具",
      notices: "原站通知",
      language: "語言選擇",
      contents: "原站目錄",
      subtitle: "頁面副標題",
      badges: "頁面徽章",
      titleTools: "標題列工具",
    },
  },
};
