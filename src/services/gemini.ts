import { GoogleGenAI, Type } from "@google/genai";
import { AIResult } from "../types";

export const getAIClient = () => {
  // Try localStorage first (manual override)
  let apiKey = typeof window !== 'undefined' ? localStorage.getItem('GEMINI_API_KEY_OVERRIDE') : null;
  
  // Fallback to process.env
  if (!apiKey) {
    apiKey = process.env.GEMINI_API_KEY;
  }
  
  // Detect if it's the placeholder or empty
  if (!apiKey || apiKey === "MY_GEMINI_API_KEY" || apiKey.trim() === "") {
    console.warn("GEMINI_API_KEY is not configured.");
    apiKey = ""; 
  }
  
  return new GoogleGenAI({ apiKey });
};

const ai = getAIClient();

const getActiveKey = () => {
  const localKey = typeof window !== 'undefined' ? localStorage.getItem('GEMINI_API_KEY_OVERRIDE') : null;
  return localKey || process.env.GEMINI_API_KEY;
};

const CODING_SCHEMA = {
  type: Type.ARRAY,
  items: {
    type: Type.OBJECT,
    properties: {
      code_name: { type: Type.STRING, description: "一级编码/开放式编码名称 (例如：工作生活界限模糊)" },
      category: { type: Type.STRING, description: "二级编码/主轴编码名称 (例如：心理影响)" },
      theme: { type: Type.STRING, description: "三级编码/选择式编码名称 (例如：远程办公体验)" },
      quote: { type: Type.STRING, description: "文本中的原始引述" },
      memo: { type: Type.STRING, description: "对该编码的简短解释或分析备忘录" },
    },
    required: ["code_name", "category", "theme", "quote", "memo"],
  },
};

const stripJsonMarkdown = (text: string) => {
  return text.replace(/```json\n?|```/g, '').trim();
};

export async function generateOpenCodes(text: string): Promise<AIResult[]> {
  const apiKey = getActiveKey();
  if (!apiKey || apiKey === "MY_GEMINI_API_KEY") {
    throw new Error("检测到系统配置缺失，请点击【系统配置】输入您的 API Key。");
  }

  const sanitizedText = text.trim().substring(0, 40000);
  if (sanitizedText.length < 10) {
    throw new Error("文档文字太少，无法进行有意义的编码分析。");
  }

  const prompt = `分析下列研究文本，执行扎根理论三级编码任务。
  请务必遵守以下严苛的逻辑准则（核心要求：三级编码必须呈层层递进的一对多包含关系）：
  
  1. 开放式编码 (Level 1)：直接贴合文本的初步概念。
  2. 主轴编码 (Level 2)：将多个相互关联的一级编码归纳为一个特定的范畴。
  3. 选择式编码 (Level 3)：将多个二级编码进一步升华为更高层级的核心主题。
  
  【极其重要】：
  - 严禁出现一对一的平铺逻辑。
  - 同一个 [category] 必须包含 2 个及以上的 [code_name]。
  - 同一个 [theme] 必须包含 2 个及以上的 [category]。
  - 最终结果中，编码的数量规模必须满足：Level 1 > Level 2 > Level 3。
  
  输出 JSON 列表，每项包含：code_name, category, theme, quote, memo。
  
  文本内容：
  """
  ${sanitizedText}
  """`;

  try {
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: CODING_SCHEMA,
      },
    });

    const rawText = response.text;
    if (!rawText) throw new Error("引擎未返回任何分析数据。");

    const cleanedJson = stripJsonMarkdown(rawText);
    return JSON.parse(cleanedJson);
  } catch (error: any) {
    console.error("Gemini Error (Open Coding):", error);
    if (error instanceof SyntaxError) {
      throw new Error("分析结果解析失败，请尝试刷新页面重试。");
    }
    throw new Error(error?.message || "引擎响应中止，可能由于文本敏感或过长。");
  }
}

export async function suggestCodeForSelection(selection: string, context: string): Promise<AIResult[]> {
  const apiKey = getActiveKey();
  if (!apiKey || apiKey === "MY_GEMINI_API_KEY") {
    throw new Error("检测到系统配置缺失，请点击【系统配置】输入您的 API Key。");
  }

  const prompt = `根据上下文语境，为选中文段提供三级编码建议。
  遵循：三级编码应呈现归纳递进关系，但允许根据内容独特性保留 1:1 关系（不强制要求每个范畴必须包含多个子项）。
  
  语境："""${context}"""
  选段："""${selection}"""`;

  try {
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: CODING_SCHEMA,
      },
    });

    if (!response.text) {
      throw new Error("服务响应为空，请重试");
    }

    return JSON.parse(response.text.trim());
  } catch (error: any) {
    console.error("Failed to suggest code:", error);
    throw new Error(error?.message || "引擎响应异常，请重试");
  }
}

export async function generateAxialCodes(texts: string[]): Promise<AIResult[]> {
  const apiKey = getActiveKey();
  if (!apiKey || apiKey === "MY_GEMINI_API_KEY") {
    throw new Error("检测到系统配置缺失，请点击【系统配置】输入您的 API Key。");
  }

  const combinedText = texts.join("\n---\n").substring(0, 50000);
  const prompt = `对多份文档执行深度主轴编码与选择式编码分析。
  【准则】：
  1. 逻辑架构应符合 3 (主题) < 2 (范畴) < 1 (概念) 的规模趋势。
  2. 鼓励归纳合并，但**针对高度独立的特殊案例，允许保留 1:1 的层级路径**。
  3. 严禁毫无归纳的机械平铺。
  
  数据："""${combinedText}"""`;

  try {
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: CODING_SCHEMA,
      },
    });

    if (!response.text) {
      throw new Error("服务响应为空，请重试");
    }

    return JSON.parse(response.text.trim());
  } catch (error: any) {
    console.error("Failed to generate axial coding:", error);
    throw new Error(error?.message || "聚合分析引擎异常，请重试");
  }
}

export async function generateGroundedTheory(codes: any[]): Promise<string> {
  const apiKey = getActiveKey();
  if (!apiKey || apiKey === "MY_GEMINI_API_KEY") {
    throw new Error("检测到系统配置缺失，请点击【系统配置】输入您的 API Key。");
  }
  const codeSummary = codes.map(c => `- [${c.theme} > ${c.category} > ${c.name}]: ${c.memo}`).join("\n");
  const prompt = `基于以下扎根理论编码汇总，合成最终的研究模型与结论报告：
  
  编码架构：
  ${codeSummary}
  
  论证要求：
  1. 深度解析核心范畴间的逻辑演进。
  2. 构建理论模型或核心故事线。
  3. 提炼具有学术价值的研究结论。
  
  请直接输出 Markdown 格式的学术分析成果。`;

  const response = await ai.models.generateContent({
    model: "gemini-3-flash-preview",
    contents: prompt,
  });

  return response.text || "生成失败，请重试。";
}
