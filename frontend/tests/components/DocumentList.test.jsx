import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { DocumentList } from "../../src/components/documents/DocumentList.jsx";

const DOCUMENTS = [
  {
    id: "doc-1",
    filename: "handbook.pdf",
    fileType: "pdf",
    size: 2048,
    status: "processed",
    chunkCount: 12,
    createdAt: "2026-01-10T10:00:00.000Z",
    updatedAt: "2026-01-10T10:05:00.000Z",
  },
  {
    id: "doc-2",
    filename: "meeting-notes.txt",
    fileType: "txt",
    size: 512,
    status: "processing",
    chunkCount: 0,
    createdAt: "2026-02-01T09:00:00.000Z",
    updatedAt: "2026-02-01T09:00:00.000Z",
  },
];

describe("DocumentList", () => {
  it("renders document metadata and opens the details dialog", async () => {
    const user = userEvent.setup();
    render(
      <DocumentList
        documents={DOCUMENTS}
        loading={false}
        error={null}
        onRetry={vi.fn()}
        onDelete={vi.fn()}
      />,
    );

    expect(screen.getByTitle("handbook.pdf")).toBeInTheDocument();
    expect(screen.getByTitle("meeting-notes.txt")).toBeInTheDocument();
    expect(screen.getByText("2 documents")).toBeInTheDocument();
    expect(screen.getByText("Processed")).toBeInTheDocument();
    expect(screen.getByText("12 chunks")).toBeInTheDocument();
    expect(screen.getByText("2 KB")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: /view details for handbook\.pdf/i }));

    const dialog = screen.getByRole("dialog", { name: "handbook.pdf" });
    expect(within(dialog).getByText("Document details")).toBeInTheDocument();
    expect(within(dialog).getByText("doc-1")).toBeInTheDocument();
    expect(within(dialog).getByText("Searchable chunks")).toBeInTheDocument();

    await user.click(within(dialog).getByRole("button", { name: "Close details" }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("confirms before deleting and reports success", async () => {
    const user = userEvent.setup();
    const onDelete = vi.fn().mockResolvedValue({ message: "Document deleted successfully" });
    render(
      <DocumentList
        documents={DOCUMENTS}
        loading={false}
        error={null}
        onRetry={vi.fn()}
        onDelete={onDelete}
      />,
    );

    await user.click(screen.getByRole("button", { name: /delete handbook\.pdf/i }));

    const confirmDialog = screen.getByRole("alertdialog");
    expect(within(confirmDialog).getByText("Delete this document?")).toBeInTheDocument();

    await user.click(within(confirmDialog).getByRole("button", { name: "Delete document" }));

    expect(onDelete).toHaveBeenCalledWith("doc-1");
    expect(await screen.findByText('"handbook.pdf" was deleted.')).toBeInTheDocument();
  });

  it("keeps the dialog closed when deletion is cancelled", async () => {
    const user = userEvent.setup();
    const onDelete = vi.fn();
    render(
      <DocumentList
        documents={DOCUMENTS}
        loading={false}
        error={null}
        onRetry={vi.fn()}
        onDelete={onDelete}
      />,
    );

    await user.click(screen.getByRole("button", { name: /delete handbook\.pdf/i }));
    await user.click(
      within(screen.getByRole("alertdialog")).getByRole("button", { name: "Cancel" }),
    );

    expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument();
    expect(onDelete).not.toHaveBeenCalled();
  });

  it("shows an error when deletion fails", async () => {
    const user = userEvent.setup();
    const onDelete = vi.fn().mockRejectedValue(new Error("Document could not be deleted"));
    render(
      <DocumentList
        documents={DOCUMENTS}
        loading={false}
        error={null}
        onRetry={vi.fn()}
        onDelete={onDelete}
      />,
    );

    await user.click(screen.getByRole("button", { name: /delete handbook\.pdf/i }));
    await user.click(
      within(screen.getByRole("alertdialog")).getByRole("button", { name: "Delete document" }),
    );

    expect(await screen.findByText("Document could not be deleted")).toBeInTheDocument();
  });

  it("shows an empty state when the library has no documents", () => {
    render(
      <DocumentList
        documents={[]}
        loading={false}
        error={null}
        onRetry={vi.fn()}
        onDelete={vi.fn()}
      />,
    );

    expect(screen.getByText("No documents yet")).toBeInTheDocument();
    expect(screen.getByText("0 documents")).toBeInTheDocument();
  });

  it("shows a load error with a working retry action", async () => {
    const user = userEvent.setup();
    const onRetry = vi.fn();
    render(
      <DocumentList
        documents={[]}
        loading={false}
        error="Unable to load your documents."
        onRetry={onRetry}
        onDelete={vi.fn()}
      />,
    );

    expect(screen.getByText("Unable to load your documents.")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: /try again/i }));
    expect(onRetry).toHaveBeenCalledTimes(1);
  });
});
