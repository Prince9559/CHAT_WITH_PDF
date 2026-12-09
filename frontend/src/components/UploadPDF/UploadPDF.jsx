
import "./UploadPDF.css";
import axios from "axios";
import { useState } from "react";
import { toast } from "react-toastify";

const API = "https://chat-with-pdf-t5h4.onrender.com/api";

function UploadPDF({ setPdfUploaded }) {
  const [fileName, setFileName] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleFile(e) {
    const file = e.target.files[0];

    if (!file) return;

    if (file.type !== "application/pdf") {
      toast.error("Please select a valid PDF file");
      e.target.value = "";
      return;
    }

    setFileName(file.name);
    setLoading(true);

    // Show processing notification
    const toastId = toast.loading(
      `📄 ${file.name} - Please wait while your PDF is processing...`
    );

    try {
      const formData = new FormData();
      formData.append("pdf", file);

      const response = await axios.post(
        `${API}/upload`,
        formData,
        { timeout: 300000 }
      );

      console.log("Upload response:", response.data);

      if (!response.data.success) {
        throw new Error(
          response.data.message || "PDF upload failed"
        );
      }

      setPdfUploaded(true);

      // Update processing notification to success
      toast.update(toastId, {
        render: "✅ PDF uploaded successfully! You can now ask questions.",
        type: "success",
        isLoading: false,
        autoClose: 3000,
        closeOnClick: true,
      });

    } catch (err) {
      console.error(
        "PDF Upload Error:",
        err.response?.data || err.message
      );

      setPdfUploaded(false);

      // Update notification to error
      toast.update(toastId, {
        render:
          err.response?.data?.message ||
          err.message ||
          "PDF upload failed. Please try again.",
        type: "error",
        isLoading: false,
        autoClose: 4000,
        closeOnClick: true,
      });

    } finally {
      setLoading(false);
      e.target.value = "";
    }
  }

  return (
    <div className="upload-container">
      <label className="upload-box">
        {loading ? "⏳ Uploading PDF..." : "📄 Choose PDF"}

        <input
          type="file"
          accept="application/pdf"
          onChange={handleFile}
          disabled={loading}
          hidden
        />
      </label>

      {fileName && (
        <p className="file-name">📄 {fileName}</p>
      )}

      {loading && (
        <p>Please wait while your PDF is processing...</p>
      )}
    </div>
  );
}

export default UploadPDF;
