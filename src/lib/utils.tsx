import React from 'react';

export function cn(
  ...classes: Array<string | false | null | undefined>
) {
  return classes.filter(Boolean).join(' ');
}

export function linkify(text: string) {
  // Match URLs but ensure they end with a valid character (alphanumeric, /, etc.)
  // This prevents matching trailing punctuation like periods or commas.
  const urlRegex = /(https?:\/\/[a-zA-Z0-9\-._~:/?#\[\]@!$&'()*+,;=%]*[a-zA-Z0-9\-_~/?#@!$&'*+=%])/g;
  return text.split(urlRegex).map((part, i) => {
    if (part.match(urlRegex)) {
      return (
        <a
          key={i}
          href={part}
          target="_blank"
          rel="noopener noreferrer"
          className="text-[var(--color-accent)] underline"
        >
          {part}
        </a>
      );
    }
    return part;
  });
}