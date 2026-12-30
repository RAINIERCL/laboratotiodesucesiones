export class GeminiService {
  static async generateMachineImage(prompt: string, aspectRatio: string = "1:1"): Promise<string | null> {
    const response = await fetch("/api/gemini/generate-machine-image", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ prompt, aspectRatio }),
    });

    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      const errorMessage =
        typeof data?.error === "string" ? data.error : `Error del servidor (${response.status})`;
      console.warn("Gemini API Error:", errorMessage);
      throw new Error(errorMessage);
    }

    return typeof data?.image === "string" ? data.image : null;
  }

  static async editMachineImage(base64Image: string, editPrompt: string): Promise<string | null> {
    const response = await fetch("/api/gemini/edit-machine-image", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ base64Image, editPrompt }),
    });

    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      const errorMessage =
        typeof data?.error === "string" ? data.error : `Error del servidor (${response.status})`;
      console.warn("Gemini API Edit Error:", errorMessage);
      throw new Error(errorMessage);
    }

    return typeof data?.image === "string" ? data.image : null;
  }
}
