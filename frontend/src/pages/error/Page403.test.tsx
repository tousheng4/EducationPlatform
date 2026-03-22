import { describe, it, expect } from 'vitest'
import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import Page403 from './Page403'

describe('Page403', () => {
  it('renders forbidden messaging', () => {
    render(
      <MemoryRouter>
        <Page403 />
      </MemoryRouter>,
    )
    expect(screen.getByText('403')).toBeInTheDocument()
  })
})
