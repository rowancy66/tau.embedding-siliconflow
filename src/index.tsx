/* eslint-disable react-refresh/only-export-components -- 插件入口默认导出插件定义。 */
import {
  definePlugin,
  type EmbeddingInstance,
  type JsonValue,
  type PluginContext,
} from "@tau/plugins";
import { messages } from "./i18n";

declare const __PLUGIN_META__: { id: string; name: string; version: string };

const DEFAULT_BASE_URL = "https://api.siliconflow.cn/v1";

/** 预置的硅基流动免费嵌入模型；dimensions 仅作展示，实际维度以接口返回为准。 */
const MODELS = [
  { id: "BAAI/bge-m3", label: "BAAI/bge-m3（1024 维）", dimensions: 1024 },
  {
    id: "BAAI/bge-large-zh-v1.5",
    label: "BAAI/bge-large-zh-v1.5（1024 维·中文）",
    dimensions: 1024,
  },
  {
    id: "BAAI/bge-large-en-v1.5",
    label: "BAAI/bge-large-en-v1.5（1024 维·英文）",
    dimensions: 1024,
  },
  {
    id: "netease-youdao/bce-embedding-base_v1",
    label: "bce-embedding-base_v1（768 维·中英双语）",
    dimensions: 768,
  },
] as const;

function readString(config: JsonValue, key: string): string {
  if (!config || typeof config !== "object" || Array.isArray(config)) return "";
  const value = config[key];
  return typeof value === "string" ? value.trim() : "";
}

function parseEmbeddingResponse(raw: string): Record<string, unknown> {
  try {
    const payload: unknown = JSON.parse(raw);
    if (payload && typeof payload === "object" && !Array.isArray(payload)) {
      return payload as Record<string, unknown>;
    }
  } catch {
    // 响应不是合法 JSON，按空对象处理，下面统一抛出可读错误。
  }
  return {};
}

function errorMessage(payload: Record<string, unknown>): string {
  const error = payload.error;
  if (error && typeof error === "object" && !Array.isArray(error)) {
    const message = (error as Record<string, unknown>).message;
    if (typeof message === "string" && message.trim()) return message.trim();
  }
  return "";
}

function createEmbeddingInstance(
  context: PluginContext,
  config: JsonValue,
  modelId: string
): EmbeddingInstance {
  const apiKey = readString(config, "apiKey");
  const baseUrl = (readString(config, "baseUrl") || DEFAULT_BASE_URL).replace(/\/+$/, "");
  const model = modelId.trim();

  return {
    async embed(texts: string[], signal: AbortSignal): Promise<number[][]> {
      signal.throwIfAborted();
      if (!apiKey) throw new Error("请先在插件设置中填写硅基流动的 API Key");
      if (!model) throw new Error("请选择嵌入模型");

      const response = await context.fetch(`${baseUrl}/embeddings`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${apiKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          model,
          input: texts,
          encoding_format: "float",
        }),
        signal,
      });

      const payload = parseEmbeddingResponse(await response.text());
      if (!response.ok) {
        const detail = errorMessage(payload);
        throw new Error(
          detail
            ? `嵌入接口请求失败（HTTP ${response.status}）：${detail}`
            : `嵌入接口请求失败（HTTP ${response.status}）`
        );
      }

      if (!Array.isArray(payload.data) || payload.data.length !== texts.length) {
        throw new Error("嵌入接口返回的向量条数与输入文本不一致");
      }

      const slots: number[][] = new Array(texts.length);
      for (const item of payload.data) {
        if (!item || typeof item !== "object" || Array.isArray(item)) continue;
        const entry = item as Record<string, unknown>;
        if (!Number.isInteger(entry.index)) {
          throw new Error("嵌入接口返回的向量序号无效");
        }
        const index = entry.index as number;
        if (index < 0 || index >= texts.length) {
          throw new Error("嵌入接口返回的向量序号超出范围");
        }
        const embedding = entry.embedding;
        if (
          !Array.isArray(embedding) ||
          embedding.length === 0 ||
          embedding.some(value => typeof value !== "number" || !Number.isFinite(value))
        ) {
          throw new Error("嵌入接口返回了无效的向量数据");
        }
        slots[index] = embedding as number[];
      }

      const vectors: number[][] = [];
      for (let i = 0; i < slots.length; i++) {
        if (slots[i] === undefined) {
          throw new Error(`嵌入接口返回的向量缺少第 ${i + 1} 条`);
        }
        vectors.push(slots[i]);
      }
      return vectors;
    },
  };
}

export default definePlugin({
  ...__PLUGIN_META__,
  i18n: messages,
  create: () => ({
    activate(context: PluginContext) {
      if (!context.embeddings) {
        throw new Error("请升级到支持嵌入插件接口的 Tau 客户端");
      }

      context.embeddings.register({
        id: context.pluginId,
        name: "硅基流动嵌入",
        maxBatchSize: 64,
        create: (config, modelId) => createEmbeddingInstance(context, config, modelId),
      });

      context.settings.register({
        id: "connection",
        title: "硅基流动嵌入",
        target: "embeddings",
        models: MODELS.map(model => ({ ...model })),
        form: {
          groups: [
            {
              title: messages.ref("connection.title"),
              description: messages.ref("connection.description"),
              link: {
                label: messages.ref("connection.console"),
                url: "https://cloud.siliconflow.cn/account/ak",
              },
              fields: [
                {
                  key: "apiKey",
                  label: messages.ref("connection.apiKey"),
                  type: "secret",
                },
                {
                  key: "baseUrl",
                  label: messages.ref("connection.baseUrl"),
                  type: "url",
                  default: DEFAULT_BASE_URL,
                  description: messages.ref("connection.baseUrlHint"),
                  summary: true,
                },
              ],
            },
          ],
        },
      });
    },
  }),
});
