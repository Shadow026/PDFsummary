const N8N_WEBHOOK_URL = "http://localhost:5678/webhook-test/138815ca-e7da-4cb2-9601-09f0d7f84aca";
const MAX_FILE_SIZE_MB = 20;

const form = document.querySelector("#summaryForm");
const emailInput = document.querySelector("#email");
const fileInput = document.querySelector("#pdfFile");
const fileName = document.querySelector("#fileName");
const dropZone = document.querySelector("#dropZone");
const emailError = document.querySelector("#emailError");
const fileError = document.querySelector("#fileError");
const statusBox = document.querySelector("#statusBox");
const submitButton = document.querySelector("#submitButton");
const includeDetails = document.querySelector("#includeDetails");

function setStatus(message, type = "info") {
  statusBox.textContent = message;
  statusBox.classList.toggle("is-error", type === "error");
  statusBox.classList.toggle("is-success", type === "success");
}

function formatFileSize(bytes) {
  const mb = bytes / (1024 * 1024);
  return `${mb.toFixed(mb >= 10 ? 0 : 1)} MB`;
}

function getSelectedFile() {
  return fileInput.files && fileInput.files.length > 0 ? fileInput.files[0] : null;
}

function validateForm() {
  const email = emailInput.value.trim();
  const file = getSelectedFile();
  const maxBytes = MAX_FILE_SIZE_MB * 1024 * 1024;
  let isValid = true;

  emailError.textContent = "";
  fileError.textContent = "";

  if (!emailInput.validity.valid || email.length === 0) {
    emailError.textContent = "Escribe un correo valido.";
    isValid = false;
  }

  if (!file) {
    fileError.textContent = "Selecciona un archivo PDF.";
    isValid = false;
  } else if (file.type !== "application/pdf" && !file.name.toLowerCase().endsWith(".pdf")) {
    fileError.textContent = "El archivo debe estar en formato PDF.";
    isValid = false;
  } else if (file.size > maxBytes) {
    fileError.textContent = `El PDF no debe superar ${MAX_FILE_SIZE_MB} MB.`;
    isValid = false;
  }

  return isValid;
}

function updateFileLabel() {
  const file = getSelectedFile();

  if (!file) {
    fileName.textContent = "Selecciona o arrastra un PDF";
    return;
  }

  fileName.textContent = `${file.name} (${formatFileSize(file.size)})`;
}

function assignDroppedFile(event) {
  const droppedFile = event.dataTransfer.files[0];

  if (!droppedFile) {
    return;
  }

  const files = new DataTransfer();
  files.items.add(droppedFile);
  fileInput.files = files.files;
  updateFileLabel();
  validateForm();
}

fileInput.addEventListener("change", () => {
  updateFileLabel();
  validateForm();
});

emailInput.addEventListener("input", () => {
  if (emailInput.value.trim()) {
    emailError.textContent = "";
  }
});

["dragenter", "dragover"].forEach((eventName) => {
  dropZone.addEventListener(eventName, (event) => {
    event.preventDefault();
    dropZone.classList.add("is-dragging");
  });
});

["dragleave", "drop"].forEach((eventName) => {
  dropZone.addEventListener(eventName, (event) => {
    event.preventDefault();
    dropZone.classList.remove("is-dragging");
  });
});

dropZone.addEventListener("drop", assignDroppedFile);

form.addEventListener("submit", async (event) => {
  event.preventDefault();

  if (!validateForm()) {
    setStatus("Revisa los campos marcados antes de enviar.", "error");
    return;
  }

  if (N8N_WEBHOOK_URL.includes("TU-N8N-DOMINIO")) {
    setStatus("Configura primero la URL real del webhook de n8n en app.js.", "error");
    return;
  }

  const formData = new FormData();
  formData.append("email", emailInput.value.trim());
  formData.append("pdf_file", getSelectedFile());
  formData.append("include_details", includeDetails.checked ? "true" : "false");
  formData.append("source", "resumen-pdf-web");

  submitButton.disabled = true;
  setStatus("Enviando el PDF a n8n...");

  try {
    const response = await fetch(N8N_WEBHOOK_URL, {
      method: "POST",
      body: formData,
    });

    if (!response.ok) {
      throw new Error(`n8n respondio con estado ${response.status}`);
    }

    setStatus("Solicitud enviada. Revisa el correo cuando n8n termine el resumen.", "success");
    form.reset();
    updateFileLabel();
  } catch (error) {
    setStatus(`No se pudo enviar la solicitud: ${error.message}`, "error");
  } finally {
    submitButton.disabled = false;
  }
});
