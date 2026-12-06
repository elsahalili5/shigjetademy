const RECEIPT_NUMBER_LENGTH = 8

/** A short number to quote for an invoice, taken from its id: "RC-3F9A12BC" */
export const getReceiptNumber = (invoiceId: string) => `RC-${invoiceId.replaceAll('-', '').slice(0, RECEIPT_NUMBER_LENGTH).toUpperCase()}`
