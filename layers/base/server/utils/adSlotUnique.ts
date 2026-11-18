/** True when another row already uses this slot. The current row is ignored on update. */
export function otherAdUsesSlot(rows: unknown, slot: string, currentId?: string) {
  if (!Array.isArray(rows) || !slot)
    return false
  return rows.some((row) => {
    if (!row || typeof row !== 'object')
      return false
    const ad = row as { _id?: string, slot?: string }
    if (currentId && String(ad._id) === currentId)
      return false
    return ad.slot === slot
  })
}

function selfCheckAdSlotUnique() {
  const rows = [
    { _id: 'a', slot: 'Home Top' },
    { _id: 'b', slot: 'Home Mid 1' },
  ]
  if (!otherAdUsesSlot(rows, 'Home Top', 'b'))
    throw new Error('ad slot check: occupied slot was allowed')
  if (otherAdUsesSlot(rows, 'Home Top', 'a'))
    throw new Error('ad slot check: the row being edited counted as a duplicate')
  if (otherAdUsesSlot(rows, 'Home Bottom'))
    throw new Error('ad slot check: empty slot was blocked')
}

selfCheckAdSlotUnique()
