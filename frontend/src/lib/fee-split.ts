import { BASIS_POINTS, splitPayment } from '@shigjetademy/shared/money'

type GetFeeSplitParams = {
  /** One student's fee for one payment, in minor units */
  feeMinor: number
  students: number
  feeRateBps: number
}

/** What families pay in total, the platform commission and what the school keeps, rounded per student payment exactly as the ledger does */
export const getFeeSplit = ({ feeMinor, students, feeRateBps }: GetFeeSplitParams) => {
  const perStudent = splitPayment({ grossMinor: feeMinor, feeRateBps })
  return {
    collectedMinor: feeMinor * students,
    commissionMinor: perStudent.feeMinor * students,
    keptMinor: perStudent.netMinor * students,
  }
}

/** 300 basis points as "3%" */
export const formatRate = (feeRateBps: number) => `${(feeRateBps / BASIS_POINTS) * 100}%`
