
import { pipeline, env } from
  "https://cdn.jsdelivr.net/npm/@huggingface/transformers@3.8.1";

env.allowLocalModels = false;
env.useBrowserCache = true;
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

  if (type === "load") {
    if (generator) {
      send("ready");
      return;
    }

    if (loading) return;

    loading = true;

    send("status", {
      message: "A modell letöltésének előkészítése..."
    });

    try {
      const model = await pipeline(
        "text-generation",
        "onnx-community/Qwen2.5-0.5B-Instruct",
        {
          dtype: "q4",
          device: "wasm",

          progress_callback: (info) => {
            if (info.status === "progress") {
              send("progress", {
                status: "progress",
                progress: info.progress ?? 0,
                file: info.file || ""
              });
            }

            if (
              info.status === "initiate" ||
              info.status === "download"
            ) {
              send("status", {
                message: "Modellfájlok letöltése..."
              });
            }

            if (info.status === "done") {
              send("status", {
                message: "Fájl letöltve, előkészítés..."
              });
            }
          }
        }
      );

      send("status", {
        message: "A modell inicializálása..."
      });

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

  if (type === "generate") {
    if (!generator) {
      send("error", {
        message: "Az AI-modell még nincs betöltve."
      });
      return;
    }

    if (generating) return;

    if (
      typeof prompt !== "string" ||
      !prompt.trim()
    ) {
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
        do_sample: false,
        return_full_text: false
      });

      const answer = result?.[0]?.generated_text;

      if (typeof answer !== "string") {
        throw new Error("Nem érkezett érvényes válasz.");
      }

      send("answer", {
        text: answer.trim()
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
