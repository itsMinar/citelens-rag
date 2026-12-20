import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { UploadDocument } from "../../src/components/documents/UploadDocument.jsx";
import { AuthContext } from "../../src/context/authContext.js";
import { api } from "../../src/lib/api.js";
import { MAX_FILE_SIZE } from "../../src/lib/files.js";

const authValue = {
  token: "test-token",
  user: { id: "u1", email: "ada@example.com" },
  initializing: false,
  isAuthenticated: true,
};

function renderUpload(onUploaded = vi.fn()) {
  render(
    <AuthContext.Provider value={authValue}>
      <UploadDocument onUploaded={onUploaded} />
    </AuthContext.Provider>,
  );
  return {
    input: screen.getByLabelText(/click to browse or drag and drop/i),
    onUploaded,
  };
}

function selectFile(input, file) {
  fireEvent.change(input, { target: { files: [file] } });
}

describe("UploadDocument", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("rejects unsupported file types before uploading", async () => {
    const { input } = renderUpload();
    selectFile(input, new File(["binary"], "installer.exe", { type: "application/octet-stream" }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Unsupported file type. Please upload a PDF, TXT, or DOCX file.",
    );
    expect(screen.queryByRole("button", { name: /upload & index/i })).not.toBeInTheDocument();
  });

  it("rejects files larger than the 10 MB limit", async () => {
    const { input } = renderUpload();
    const largeFile = new File([new Uint8Array(MAX_FILE_SIZE + 1)], "huge.pdf", {
      type: "application/pdf",
    });
    selectFile(input, largeFile);

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "The file is larger than the 10 MB limit.",
    );
    expect(screen.queryByRole("button", { name: /upload & index/i })).not.toBeInTheDocument();
  });

  it("uploads a valid document and reports the indexed chunk count", async () => {
    const user = userEvent.setup();
    const document = { id: "doc-9", filename: "notes.pdf", status: "processed", chunkCount: 4 };
    const uploadSpy = vi.spyOn(api.documents, "upload").mockResolvedValue({
      message: "Document uploaded and processed successfully",
      document,
      chunkCount: 4,
    });

    const { input, onUploaded } = renderUpload();
    const file = new File(["%PDF-1.4 sample"], "notes.pdf", { type: "application/pdf" });
    selectFile(input, file);

    expect(screen.getByText("notes.pdf")).toBeInTheDocument();
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: /upload & index/i }));

    expect(uploadSpy).toHaveBeenCalledWith("test-token", file, expect.any(AbortSignal));
    expect(await screen.findByText("Upload complete")).toBeInTheDocument();
    expect(
      screen.getByText('"notes.pdf" was uploaded and indexed into 4 searchable chunks.'),
    ).toBeInTheDocument();
    expect(onUploaded).toHaveBeenCalledWith(document);
    expect(screen.queryByRole("button", { name: /upload & index/i })).not.toBeInTheDocument();
  });

  it("keeps the selected file and shows the error when the upload fails", async () => {
    const user = userEvent.setup();
    vi.spyOn(api.documents, "upload").mockRejectedValue(
      new Error("Unable to extract text from this document"),
    );

    const { input, onUploaded } = renderUpload();
    selectFile(input, new File(["hello"], "notes.txt", { type: "text/plain" }));
    await user.click(screen.getByRole("button", { name: /upload & index/i }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Unable to extract text from this document",
    );
    expect(screen.getByText("notes.txt")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /upload & index/i })).toBeInTheDocument();
    expect(onUploaded).not.toHaveBeenCalled();
  });

  it("allows removing a selected file before uploading", async () => {
    const user = userEvent.setup();
    const { input } = renderUpload();
    selectFile(input, new File(["hello"], "notes.txt", { type: "text/plain" }));

    await user.click(screen.getByRole("button", { name: /remove notes\.txt/i }));

    expect(screen.queryByRole("button", { name: /upload & index/i })).not.toBeInTheDocument();
  });
});
