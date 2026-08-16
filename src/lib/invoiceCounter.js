export function resolveNextInvoiceNumber(remoteValue) {
  const parsed = Number(remoteValue);
  if (!Number.isFinite(parsed) || parsed < 1) {
    return 1;
  }
  return Math.max(1, Math.floor(parsed));
}

export function getNextInvoiceId(nextInvNum) {
  const safeNum = resolveNextInvoiceNumber(nextInvNum);
  return `AAM${String(safeNum).padStart(3, '0')}`;
}
