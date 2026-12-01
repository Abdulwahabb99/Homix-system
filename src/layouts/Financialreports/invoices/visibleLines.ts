/**
 * سطور جدول تفاصيل الفاتورة المحفوظة: المحذوفة (state = removed) لا تُعرض في الجدول — سجل النشاط يحتفظ بحدث الحذف،
 * وتحت الجدول سطر واحد يذكر عددها. المؤجَّلة والمجمّدة تبقى ظاهرة بتسميتها.
 */
export interface LineWithState {
  state: string;
}

export interface VisibleLines<T extends LineWithState> {
  visible: T[];
  removedCount: number;
}

export function splitRemovedLines<T extends LineWithState>(lines: readonly T[]): VisibleLines<T> {
  const visible = lines.filter((line) => line.state !== "removed");
  return { removedCount: lines.length - visible.length, visible };
}

/** «تم حذف N طلب من الفاتورة (راجع سجل النشاط)» — فارغ إن لم يُحذف شيء */
export function removedLinesNote(removedCount: number): string {
  return removedCount > 0 ? `تم حذف ${removedCount} طلب من الفاتورة (راجع سجل النشاط)` : "";
}
