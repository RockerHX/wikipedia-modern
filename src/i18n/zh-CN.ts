import type { DevelopmentMessages, Messages } from "./en";

export const zhCN: Messages = {
  contents: "本页目录",
  search: "搜索维基百科",
  theme: "切换明暗主题",
  original: "查看原版",
  restore: "现代阅读",
  article: "百科条目",
  top: "概览",
};

export const zhCNDevelopment: DevelopmentMessages = {
  development: "开发模式",
  developmentSwitcher: "开发视觉切换",
  language: {
    label: "预览语言",
    automatic: "自动（跟随页面）",
  },
  inspector: {
    button: "检查页面",
    panel: "页面内容检查",
    title: "视觉检查",
    close: "关闭检查面板",
    articleText: "正文文本",
    textChanged: "与原版不同",
    noText: "无文本",
    image: "图片",
    imageFailed: "加载失败",
    pageWidth: "页面宽度",
    reviewCount: (count: number): string => `${count} 项需要复核`,
    intact: "正文结构检查通过",
    review: "需要复核",
    hiddenControls: "为新版布局隐藏的原站控件",
    comparison: "原版 / 当前",
    metrics: {
      headings: "章节标题",
      paragraphs: "段落",
      images: "图片",
      tables: "表格",
      citations: "引用",
      links: "链接",
    },
    hiddenUi: {
      header: "原站顶部栏",
      menu: "原站左侧菜单",
      sidePanel: "原站右侧栏",
      pageTools: "原站页面工具",
      notices: "原站通知",
      language: "语言选择",
      contents: "原站目录",
      subtitle: "页面副标题",
      badges: "页面徽标",
      titleTools: "标题栏工具",
    },
  },
};
