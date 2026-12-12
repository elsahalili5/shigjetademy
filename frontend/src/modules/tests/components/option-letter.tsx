import { getOptionLetter } from '../utils/points'

interface OptionLetterProps {
  index: number
  tone: 'plain' | 'correct' | 'chosen'
}

const TONE_CLASSES: Record<OptionLetterProps['tone'], string> = {
  plain: 'border-rule-strong text-ink-2',
  correct: 'border-green-deep bg-green-deep text-white',
  chosen: 'border-ink bg-ink text-white',
}

/** An option's letter in a small square, marked when it is correct or chosen */
export function OptionLetter({ index, tone }: OptionLetterProps) {
  return (
    <span className={`grid size-7 flex-none place-items-center rounded-lg border font-data text-[0.85rem] font-semibold ${TONE_CLASSES[tone]}`} aria-hidden="true">
      {getOptionLetter(index)}
    </span>
  )
}
