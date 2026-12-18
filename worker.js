
import { pipeline, env } from
  "https://cdn.jsdelivr.net/npm/@huggingface/transformers@3.8.1";

env.allowLocalModels = false;
env.useBrowserCache = true;

// A memóriahasználat mérséklése
env.backends.onnx.wasm.numThreads = 1;

let generator = null;
let loading = false;
let generating = false;

function send(type, data = {}) {
  self.postMessage({ type, ...data });
}

function getError(error) {
  return error?.message || String(error);
}

self.onmessage = async (event) => {
  const { type, prompt, max_new_tokens } = event.data || {};

  // MODELL BETÖLTÉSE
  if (type === "load") {
    if (generator) {
      send("ready");
      return;
    }

    if (loading) return;

    loading = true;
    send("status", {
      message: "A modell előkészítése..."
    });

    try {
      const model = await pipeline(
        "text-generation",
        "onnx-community/Qwen2.5-0.5B-Instruct",
        {
          dtype: "q4",
          device: "wasm",

          progress_callback: (info) => {
            send("progress", {
              status: info.status,
              file: info.file || "",
              progress: info.progress ?? null,
              loaded: info.loaded ?? null,
              total: info.total ?? null
            });
          }
        }
      );

      generator = model;
      send("ready");

    } catch (error) {
      generator = null;
      send("error", {
        message: "Modellbetöltési hiba: " + getError(error)
      });

    } finally {
      loading = false;
    }

    return;
  }

  // VÁLASZ GENERÁLÁSA
  if (type === "generate") {
    if (!generator) {
      send("error", {
        message: "Az AI-modell még nincs betöltve."
      });
      return;
    }

    if (generating) return;

    if (typeof prompt !== "string" || !prompt.trim()) {
      send("error", {
        message: "Üres vagy hibás üzenet."
      });
      return;
    }

    generating = true;

    send("status", {
      message: "A DevMate AI gondolkodik..."
    });

    try {
      const result = await generator(prompt, {
        max_new_tokens: Math.min(
          Math.max(Number(max_new_tokens) || 120, 1),
          160
        ),
        do_sample: false
      });

      const answer = result?.[0]?.generated_text;

      if (typeof answer !== "string") {
        throw new Error("Nem érkezett érvényes válasz.");
      }

      send("answer", {
        text: answer.slice(prompt.length).trim()
      });

    } catch (error) {
      send("error", {
        message: "Válaszgenerálási hiba: " + getError(error)
      });

    } finally {
      generating = false;
    }
  }
};

