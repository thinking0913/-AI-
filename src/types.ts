export type ViewType = 'reader' | 'manager';

export interface Project {
  id: string;
  name: string;
  createdAt: number;
  description?: string;
  theory?: string; // 形成的理论/结论
}

export interface Document {
  id: string;
  projectId: string;
  name: string;
  content: string;
  createdAt: number;
}

export interface Code {
  id: string;
  projectId: string;
  documentId: string;
  name: string; // 一级编码/开放式编码
  category: string; // 二级编码/主轴编码
  theme: string; // 三级编码/核心编码
  quote: string;
  memo: string;
  startIndex: number;
  endIndex: number;
  createdAt: number;
}

export interface Category {
  id: string;
  projectId: string;
  name: string;
  description?: string;
}

export interface AIResult {
  code_name: string;
  category: string;
  theme: string;
  quote: string;
  memo: string;
}
