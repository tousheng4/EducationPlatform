import React from 'react'
import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import Page404 from './Page404'

describe('Page404', () => {
  it('renders 404 page title', () => {
    render(
      <MemoryRouter>
        <Page404 />
      </MemoryRouter>,
    )
    expect(screen.getByText('404')).toBeInTheDocument()
  })
})

