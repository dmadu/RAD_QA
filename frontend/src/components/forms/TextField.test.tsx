import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import { TextField } from './TextField';

describe('TextField', () => {
  it('renders a visible label associated with the input', () => {
    render(<TextField id="url" label="RSS feed URL" value="" onChange={() => undefined} />);
    const input = screen.getByLabelText('RSS feed URL');
    expect(input.tagName).toBe('INPUT');
    expect(input.getAttribute('aria-invalid')).toBeNull();
  });

  it('marks the input invalid and references the error text', () => {
    render(
      <TextField
        id="url"
        label="RSS feed URL"
        hint="Use https"
        error="Enter a URL"
        value=""
        onChange={() => undefined}
      />,
    );
    const input = screen.getByLabelText('RSS feed URL');
    expect(input.getAttribute('aria-invalid')).toBe('true');
    const ids = (input.getAttribute('aria-describedby') ?? '').split(' ');
    expect(ids).toContain('url-error');
    expect(ids).toContain('url-hint');
    expect(document.getElementById('url-error')?.textContent).toBe('Enter a URL');
  });
});
