import React from 'react';
import { render } from '@testing-library/react';
import { linkify } from '../../src/lib/utils';
import '@testing-library/jest-dom';

describe('linkify', () => {
    it('converts a simple URL into a link', () => {
        const text = 'Check this out: https://example.com';
        const result = linkify(text);
        const { container } = render(<div>{result}</div>);

        const link = container.querySelector('a');
        expect(link).toBeInTheDocument();
        expect(link).toHaveAttribute('href', 'https://example.com');
        expect(link).toHaveTextContent('https://example.com');
    });

    it('handles multiple URLs', () => {
        const text = 'Go to https://google.com and then https://yahoo.co.jp';
        const result = linkify(text);
        const { container } = render(<div>{result}</div>);

        const links = container.querySelectorAll('a');
        expect(links).toHaveLength(2);
        expect(links[0]).toHaveAttribute('href', 'https://google.com');
        expect(links[1]).toHaveAttribute('href', 'https://yahoo.co.jp');
    });

    it('excludes trailing punctuation from URL', () => {
        const text = 'Visit https://example.com.';
        const result = linkify(text);
        const { container } = render(<div>{result}</div>);

        const link = container.querySelector('a');
        expect(link).toHaveAttribute('href', 'https://example.com');
        expect(container.textContent).toBe('Visit https://example.com.');
    });

    it('correctly handles Japanese text surrounding URL', () => {
        const text = '詳しくはhttps://test.com/releaseをご覧ください';
        const result = linkify(text);
        const { container } = render(<div>{result}</div>);

        const link = container.querySelector('a');
        expect(link).toHaveAttribute('href', 'https://test.com/release');
        expect(container.textContent).toBe('詳しくはhttps://test.com/releaseをご覧ください');
    });
});
