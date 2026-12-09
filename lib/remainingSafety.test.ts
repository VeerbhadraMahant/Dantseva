import { describe, it, expect, vi } from "vitest";
import { processPages, pageText, isPageCoverage } from "./ocrPages";
import { recoverDocumentInsert } from "./storageRollback";

describe("remaining clinical safety", () => {
  it("preserves all three pages, even after page two fails", async () => {
    const read = vi.fn(async (page: number) => {
      if (page === 2) throw new Error("render failure");
      return { text: `data ${page}`, confidence: 95, status: "read" as const };
    });
    const result = await processPages(3, read);
    expect(read.mock.calls).toEqual([[1], [2], [3]]);
    expect(result).toMatchObject({ totalPages: 3, processedPages: 2, failedPages: [2] });
    expect(result.pages.map(p => p.status)).toEqual(["read", "failed", "read"]);
    expect(pageText(result)).toContain("Page 2 of 3");
    expect(pageText(result)).toContain("Unreadable");
    expect(pageText(result)).toContain("data 3");
    expect(isPageCoverage(result)).toBe(true);
    expect(isPageCoverage({ ...result, failedPages: [] })).toBe(false);
    expect(isPageCoverage({ ...result, pages: result.pages.slice(0, 1) })).toBe(false);
  });
  it("flags low confidence and empty page text", async () => {
    const result = await processPages(2, async n => ({ text: n === 1 ? "some text" : " ", confidence: 15, status: "review" }));
    expect(result.pages.map(p => p.status)).toEqual(["review", "failed"]);
  });
  it("compensates a failed insert after confirming there is no document row", async () => {
    const remove = vi.fn(async () => {}), enqueue = vi.fn(async () => {});
    expect(await recoverDocumentInsert({ find: async () => null, remove, enqueue })).toEqual({ kind: "removed" });
    expect(remove).toHaveBeenCalledOnce(); expect(enqueue).not.toHaveBeenCalled();
  });
  it("does not remove an object when the insert actually committed or the database is unreachable", async () => {
    const remove = vi.fn(async () => {}), enqueue = vi.fn(async () => {});
    expect(await recoverDocumentInsert({ find: async () => ({ id: "existing" }), remove, enqueue })).toEqual({ kind: "recovered", id: "existing" });
    expect(await recoverDocumentInsert({ find: async () => { throw new Error(); }, remove, enqueue })).toEqual({ kind: "queued", queued: true });
    expect(remove).not.toHaveBeenCalled(); expect(enqueue).toHaveBeenCalledOnce();
  });
});
