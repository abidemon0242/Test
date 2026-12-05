(() => {
  "use strict";

  const form = document.getElementById("buyer-rfq-form");
  if (!form) return;

  const status = document.getElementById("buyer-form-status");
  const output = document.getElementById("buyer-rfq-output");
  const preview = document.getElementById("buyer-rfq-preview");
  const copyButton = document.getElementById("buyer-copy-enquiry");
  const downloadButton = document.getElementById("buyer-download-enquiry");
  const emailButton = document.getElementById("buyer-email-enquiry");

  let enquiryText = "";
  let emailSubject = "";

  const valueOr = (data, key, fallback = "Not specified") => {
    const value = String(data.get(key) || "").trim();
    return value || fallback;
  };

  function buildEnquiry(data) {
    const documents = data.getAll("documents");
    const lines = [
      "SEAFOOD EXPORT ENQUIRY",
      "Prepared using the Gemini Sea Food independent website concept",
      "",
      "BUYER DETAILS",
      "Name: " + valueOr(data, "name", ""),
      "Company: " + valueOr(data, "company"),
      "Business email: " + valueOr(data, "email", ""),
      "Phone / WhatsApp: " + valueOr(data, "phone"),
      "Destination country: " + valueOr(data, "country", ""),
      "",
      "PRODUCT REQUIREMENTS",
      "Product: " + valueOr(data, "product", ""),
      "Preferred size / grade: " + valueOr(data, "size"),
      "Product form / packing: " + valueOr(data, "packing"),
      "Preferred freezing style: " + valueOr(data, "freezing"),
      "Glazing / net weight: " + valueOr(data, "glazing"),
      "Estimated order volume: " + valueOr(data, "volume"),
      "Carton / retail pack configuration: " + valueOr(data, "carton"),
      "Branding / label requirements: " + valueOr(data, "label"),
      "Preferred trade term: " + valueOr(data, "incoterm"),
      "Preferred shipment window: " + valueOr(data, "shipment"),
      "Destination port / delivery notes: " + valueOr(data, "destination"),
      "",
      "DOCUMENTS REQUESTED",
      documents.length ? documents.join(", ") : "Please advise which current documents are available.",
      "",
      "Please confirm current specifications, availability, documentation, pricing and next steps.",
      "",
      "Note: This enquiry was prepared locally. It has not been submitted or stored by this website."
    ];
    return lines.join("\n");
  }

  function makeSubject(data) {
    return "Seafood export enquiry — " + (valueOr(data, "company", "") !== "Not specified" ? valueOr(data, "company", "") : valueOr(data, "name", "Buyer"));
  }

  form.addEventListener("submit", event => {
    event.preventDefault();
    if (!form.reportValidity()) return;

    const data = new FormData(form);
    enquiryText = buildEnquiry(data);
    emailSubject = makeSubject(data);
    preview.textContent = enquiryText;
    output.hidden = false;
    status.textContent = "Enquiry prepared locally. Review it, then copy, download or open an email draft.";
    copyButton.focus();
  });

  copyButton.addEventListener("click", async () => {
    if (!enquiryText) return;
    try {
      await navigator.clipboard.writeText(enquiryText);
      status.textContent = "Enquiry copied to your clipboard.";
    } catch (error) {
      const temporary = document.createElement("textarea");
      temporary.value = enquiryText;
      temporary.setAttribute("readonly", "");
      temporary.style.position = "fixed";
      temporary.style.opacity = "0";
      document.body.appendChild(temporary);
      temporary.select();
      const copied = document.execCommand("copy");
      temporary.remove();
      status.textContent = copied ? "Enquiry copied to your clipboard." : "Copy was blocked by this browser. Use Download .txt instead.";
    }
  });

  downloadButton.addEventListener("click", () => {
    if (!enquiryText) return;
    const file = new Blob([enquiryText], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(file);
    const link = document.createElement("a");
    link.href = url;
    link.download = "seafood-export-enquiry.txt";
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
    status.textContent = "Your enquiry summary download has been prepared.";
  });

  emailButton.addEventListener("click", () => {
    if (!enquiryText) return;
    const href = "mailto:gemini@gemcongroup.com?subject=" +
      encodeURIComponent(emailSubject) + "&body=" + encodeURIComponent(enquiryText);
    window.location.href = href;
    status.textContent = "Your email app should open with the enquiry. Review it and send it yourself.";
  });

  form.addEventListener("reset", () => {
    enquiryText = "";
    emailSubject = "";
    output.hidden = true;
    preview.textContent = "";
    status.textContent = "Form cleared. Nothing was uploaded or stored.";
  });
})();
