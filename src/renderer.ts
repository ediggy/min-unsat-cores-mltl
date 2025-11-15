import "./index.css";

console.log("Renderer loaded!");

// Prevent duplicate event listeners during Vite hot reload
if ((window as any)._rendererLoaded) {
  console.log("Skipping duplicate renderer initialization");
} else {
  (window as any)._rendererLoaded = true;

  // Store panel text
  const panelText: Record<string, string> = {
    requirements: "",
    map: "",
    trace: ""
  };

  const panelPlaceholder: Record<string, string> = {
    requirements: "Upload your requirements (.c2po) or type them here...",
    map: "Upload your map (.map) or type it here...",
    trace: "Upload your trace (.csv) or type it here..."
  };

  let currentPanel = "requirements";

  function updateTabColors() {
    const tabs = document.querySelectorAll(".tab");
    tabs.forEach(tab => {
      const panel = tab.getAttribute("data-panel")!;
      if (panelText[panel].trim() === "") {
        tab.classList.add("empty");
      } else {
        tab.classList.remove("empty");
      }
    });
  }

  function getRequirementLines(text: string): string[] {
    return text
      .split("\n")
      .map(line => line.trim())
      .filter(line => line.length > 0);
  }

  window.addEventListener("DOMContentLoaded", () => {
    const fileInput = document.getElementById("file-input") as HTMLInputElement;
    const textArea = document.getElementById("text-area") as HTMLTextAreaElement;
    const tabs = document.querySelectorAll(".tab");
    const runButton = document.getElementById("run-unsat") as HTMLButtonElement;

    if (!fileInput || !textArea || !tabs.length) {
      console.error("UI elements not found");
      return;
    }

    // -------------------------
    // TAB SWITCHING
    // -------------------------
    tabs.forEach(tab => {
      tab.addEventListener("click", () => {
        tabs.forEach(t => t.classList.remove("active"));
        tab.classList.add("active");

        currentPanel = tab.getAttribute("data-panel")!;
        textArea.value = panelText[currentPanel];
        textArea.placeholder = panelPlaceholder[currentPanel];

        updateTabColors();
      });
    });

    // -------------------------
    // FILE UPLOAD
    // -------------------------
    fileInput.addEventListener("change", () => {
      const file = fileInput.files?.[0];
      if (!file) return;

      const reader = new FileReader();
      reader.onload = (event) => {
        const text = event.target?.result as string;
        panelText[currentPanel] = text;
        textArea.value = text;
        updateTabColors();
      };

      reader.readAsText(file);
    });

    // -------------------------
    // USER TYPING
    // -------------------------
    textArea.addEventListener("input", () => {
      panelText[currentPanel] = textArea.value;
      updateTabColors();
    });

    // -------------------------
    // RUN UNSAT CORE (test)
    // -------------------------
    runButton.addEventListener("click", async () => {
      const reqList = getRequirementLines(panelText.requirements);

      const result = await (window as any).api.runUnsat(reqList);

      if (result.success) {
        alert("Unsat Core: \n" + JSON.stringify(result.data, null, 2));
      } else {
        alert("Backend error: " + result.error);
      }
    });
  });
}
