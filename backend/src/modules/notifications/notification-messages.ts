type SetMessageParams = {
  groupName: string
  title: string
}

type StudentMessageParams = {
  studentName: string
  title: string
}

type AnnouncementMessageParams = {
  title: string
  body: string
}

/** Announcement and message bodies are plain text; the bell shows the start of it on one line */
const EXCERPT_LENGTH = 140

const toExcerpt = (body: string) => {
  const text = body.replace(/\s+/g, ' ').trim()
  return text.length > EXCERPT_LENGTH ? `${text.slice(0, EXCERPT_LENGTH - 1).trimEnd()}…` : text
}

type InboxMessageParams = {
  senderName: string
  body: string
}

type InvoiceMessageParams = {
  studentName: string
  description: string
  amountMinor: number
  currency: string
  dueDate: string
}

export const notificationMessages = {
  invoiceIssued: ({ studentName, description, amountMinor, currency, dueDate }: InvoiceMessageParams) => ({
    title: `New invoice: ${description}`,
    body: `${new Intl.NumberFormat('en', { style: 'currency', currency }).format(amountMinor / 100)} for ${studentName}, due ${dueDate}.`,
  }),
  announcement: ({ title, body }: AnnouncementMessageParams) => ({ title: `New announcement: ${title}`, body: toExcerpt(body) }),
  inboxMessage: ({ senderName, body }: InboxMessageParams) => ({ title: `New message from ${senderName}`, body: toExcerpt(body) }),
  assignmentSet: ({ groupName, title }: SetMessageParams) => ({ title: `New assignment: ${title}`, body: `Set for ${groupName}.` }),
  testSet: ({ groupName, title }: SetMessageParams) => ({ title: `New test: ${title}`, body: `Set for ${groupName}.` }),
  assignmentMarked: ({ studentName, title }: StudentMessageParams) => ({ title: `Marked: ${title}`, body: `${studentName}’s hand-in has a mark.` }),
  testResult: ({ studentName, title }: StudentMessageParams) => ({ title: `Result: ${title}`, body: `${studentName}’s test result is in.` }),
}
