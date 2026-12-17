# SiliconFlow Embeddings

Turn your notes into vectors with SiliconFlow embedding models, so you can find semantically similar notes with natural-language search. Ships with free BGE models including BGE-M3, with strong Chinese semantic retrieval.

## Get Started

1. Install **SiliconFlow Embeddings** from the Plugin Center, then turn it on under **Installed** on the plugin page.

2. Create an API Key on the [SiliconFlow console](https://cloud.siliconflow.cn/account/ak), enter it in the plugin's **Settings**, and save. The **Model endpoint** is pre-filled with `https://api.siliconflow.cn/v1` — leave it as is.

3. Go to **Settings → Embedding Model**, pick a model under the **SiliconFlow Embeddings** group and click **Set as current**. Tau verifies the connection first; once it passes, click **Index now** under **Active**.

## Bundled Models

| Model | Dimensions | Notes |
| --- | --- | --- |
| BAAI/bge-m3 | 1024 | Multilingual, good Chinese, free |
| BAAI/bge-large-zh-v1.5 | 1024 | Chinese, free |
| BAAI/bge-large-en-v1.5 | 1024 | English, free |
| netease-youdao/bce-embedding-base_v1 | 768 | Chinese + English, free |

Whether a model is free follows SiliconFlow's current pricing page. Dimensions are for display only; the actual value comes from the API response.

## FAQ

**Does it cost money?** The models above are currently marked free on SiliconFlow, but pricing may change — check their site. Generating vectors follows the provider's billing rules; both indexing and search call the embedding API.

**Does it index automatically once enabled?** No. To avoid unexpected charges, new or edited notes are only updated after you click **Index now** in **Settings → Embedding Model**.

**What happens when I switch models?** Switching and confirming clears the existing index and rebuilds it with the new model. Vectors from different models cannot be mixed.

**Can I use paid models?** Yes. Pick another SiliconFlow embedding model in **Settings → Embedding Model**, but verify the model ID and pricing yourself.

## Notes

- Note content is sent to SiliconFlow; make sure their data policy works for you.
- Your API Key is a credential — don't share it or paste it into screenshots or bug reports.
