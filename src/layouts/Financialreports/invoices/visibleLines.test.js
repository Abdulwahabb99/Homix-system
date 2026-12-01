import { removedLinesNote, splitRemovedLines } from "./visibleLines";

const line = (id, state) => ({ id, state });

describe("splitRemovedLines (saved-invoice dialog)", () => {
  it("drops removed lines, keeps included / deferred / frozen in order, and counts what it dropped", () => {
    const { visible, removedCount } = splitRemovedLines([line(1, "included"), line(2, "removed"), line(3, "frozen"), line(4, "deferred"), line(5, "removed")]);
    expect(visible.map((l) => l.id)).toEqual([1, 3, 4]);
    expect(removedCount).toBe(2);
  });
  it("nothing removed: same lines, zero count", () => {
    const { visible, removedCount } = splitRemovedLines([line(1, "included")]);
    expect(visible).toHaveLength(1);
    expect(removedCount).toBe(0);
  });
  it("empty input", () => {
    expect(splitRemovedLines([])).toEqual({ removedCount: 0, visible: [] });
  });
});

describe("removedLinesNote", () => {
  it("one muted line only when N > 0", () => {
    expect(removedLinesNote(0)).toBe("");
    expect(removedLinesNote(1)).toBe("تم حذف 1 طلب من الفاتورة (راجع سجل النشاط)");
    expect(removedLinesNote(3)).toBe("تم حذف 3 طلب من الفاتورة (راجع سجل النشاط)");
  });
});
