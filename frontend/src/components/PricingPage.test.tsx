import { screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { renderRoute } from '#/test/render-route'

describe('Pricing page', () => {
  it('states the one price and offers a demo', async () => {
    renderRoute('/pricing')

    expect(await screen.findByRole('heading', { level: 1, name: /One price\.\s*3% of course fees\./ })).toBeInTheDocument()
    expect(screen.getAllByRole('link', { name: /Book a demo/ })[0]).toHaveAttribute('href', '/contact')
    expect(screen.getByText(/no charge per user/)).toBeInTheDocument()
  })

  it('works out the split for a course: what families pay, the 3% commission and what the school keeps', async () => {
    const { user } = renderRoute('/pricing')

    const fee = await screen.findByLabelText('Course fee per student')
    await user.clear(fee)
    await user.type(fee, '100')
    const students = screen.getByLabelText('Students on the course')
    await user.clear(students)
    await user.type(students, '10')
    await user.click(screen.getByRole('radio', { name: 'Yearly' }))

    const split = within(screen.getByRole('status', { name: 'Your split' }))
    expect(split.getByText('Families pay').nextElementSibling).toHaveTextContent('€1,000.00')
    expect(split.getByText('Platform commission (3%)').nextElementSibling).toHaveTextContent('€30.00')
    expect(split.getAllByText('€970.00')).toHaveLength(2)
    expect(split.getByText('every year')).toBeInTheDocument()
  })

  it('says what is wrong with an amount it cannot read', async () => {
    const { user } = renderRoute('/pricing')

    const fee = await screen.findByLabelText('Course fee per student')
    await user.clear(fee)
    await user.type(fee, 'forty')

    expect(fee).toHaveAttribute('aria-invalid', 'true')
    expect(screen.getByText('Enter an amount like 45 or 45.50.')).toBeInTheDocument()
  })

  it('answers the public-school question without calling the platform free', async () => {
    renderRoute('/pricing')

    expect(await screen.findByRole('button', { name: 'What about public schools or courses with no fee?' })).toBeInTheDocument()
    expect(document.body).not.toHaveTextContent(/\bfree\b/i)
  })
})
