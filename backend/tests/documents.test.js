import request from "supertest";
import { describe, expect, it, vi } from "vitest";
import { app, auth, registerUser } from "./helpers.js";

vi.mock("../src/services/embedding.service.js", () => ({
  embedTexts: vi.fn(async (texts) => texts.map(() => [0.1, 0.2, 0.3])),
  embedText: vi.fn(async () => [0.1, 0.2, 0.3]),
}));

describe("document routes", () => {
  it("requires authentication", async () => {
    const list = await request(app).get("/api/documents");
    expect(list.status).toBe(401);
    expect(list.body.code).toBe("AUTH_REQUIRED");

    const upload = await request(app).post("/api/documents/upload");
    expect(upload.status).toBe(401);

    const remove = await request(app).delete("/api/documents/any-id");
    expect(remove.status).toBe(401);
  });

  it("rejects uploads without a file", async () => {
    const { token } = await registerUser();
    const response = await request(app).post("/api/documents/upload").set(auth(token));

    expect(response.status).toBe(400);
    expect(response.body.code).toBe("FILE_REQUIRED");
  });

  it("rejects unsupported file types", async () => {
    const { token } = await registerUser();
    const response = await request(app)
      .post("/api/documents/upload")
      .set(auth(token))
      .attach("file", Buffer.from("MZ fake executable"), {
        filename: "malware.exe",
        contentType: "application/octet-stream",
      });

    expect(response.status).toBe(415);
    expect(response.body.code).toBe("UNSUPPORTED_FILE_TYPE");
  });

  it("rejects files whose content does not match their extension", async () => {
    const { token } = await registerUser();

    const fakePdf = await request(app)
      .post("/api/documents/upload")
      .set(auth(token))
      .attach("file", Buffer.from("this is not a pdf"), {
        filename: "fake.pdf",
        contentType: "application/pdf",
      });

    expect(fakePdf.status).toBe(400);
    expect(fakePdf.body.code).toBe("INVALID_FILE_CONTENT");

    const binaryTxt = await request(app)
      .post("/api/documents/upload")
      .set(auth(token))
      .attach("file", Buffer.from([0x00, 0x01, 0x02, 0x03]), {
        filename: "binary.txt",
        contentType: "text/plain",
      });

    expect(binaryTxt.status).toBe(400);
    expect(binaryTxt.body.code).toBe("INVALID_FILE_CONTENT");
  });

  it("rejects files larger than the configured limit", async () => {
    const { token } = await registerUser();
    const oversized = Buffer.alloc(1024 * 1024 + 10, "a");

    const response = await request(app)
      .post("/api/documents/upload")
      .set(auth(token))
      .attach("file", oversized, {
        filename: "large.txt",
        contentType: "text/plain",
      });

    expect(response.status).toBe(413);
    expect(response.body.code).toBe("FILE_TOO_LARGE");
  });

  it("rejects documents with no readable text", async () => {
    const { token } = await registerUser();
    const response = await request(app)
      .post("/api/documents/upload")
      .set(auth(token))
      .attach("file", Buffer.from("   \n\t  "), {
        filename: "empty.txt",
        contentType: "text/plain",
      });

    expect(response.status).toBe(422);
    expect(response.body.code).toBe("NO_TEXT_CONTENT");
  });

  it("uploads, lists, isolates per user, and deletes documents", async () => {
    const owner = await registerUser();
    const otherUser = await registerUser();

    const upload = await request(app)
      .post("/api/documents/upload")
      .set(auth(owner.token))
      .attach(
        "file",
        Buffer.from("The capital of France is Paris. It is home to the Eiffel Tower."),
        { filename: "france.txt", contentType: "text/plain" },
      );

    expect(upload.status).toBe(201);
    expect(upload.body.chunkCount).toBeGreaterThanOrEqual(1);
    expect(upload.body.document).toMatchObject({
      filename: "france.txt",
      fileType: "txt",
      status: "processed",
    });
    const documentId = upload.body.document.id;

    const ownerList = await request(app).get("/api/documents").set(auth(owner.token));
    expect(ownerList.status).toBe(200);
    expect(ownerList.body.documents).toHaveLength(1);
    expect(ownerList.body.documents[0]).toMatchObject({
      id: documentId,
      filename: "france.txt",
      chunkCount: upload.body.chunkCount,
    });

    const otherList = await request(app).get("/api/documents").set(auth(otherUser.token));
    expect(otherList.status).toBe(200);
    expect(otherList.body.documents).toHaveLength(0);

    const blockedDelete = await request(app)
      .delete(`/api/documents/${documentId}`)
      .set(auth(otherUser.token));
    expect(blockedDelete.status).toBe(404);
    expect(blockedDelete.body.code).toBe("DOCUMENT_NOT_FOUND");

    const stillThere = await request(app).get("/api/documents").set(auth(owner.token));
    expect(stillThere.body.documents).toHaveLength(1);

    const deleted = await request(app)
      .delete(`/api/documents/${documentId}`)
      .set(auth(owner.token));
    expect(deleted.status).toBe(200);
    expect(deleted.body.document.id).toBe(documentId);

    const afterDelete = await request(app).get("/api/documents").set(auth(owner.token));
    expect(afterDelete.body.documents).toHaveLength(0);

    const deleteAgain = await request(app)
      .delete(`/api/documents/${documentId}`)
      .set(auth(owner.token));
    expect(deleteAgain.status).toBe(404);
  });
});
