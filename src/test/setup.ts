import 'fake-indexeddb/auto';
import '@testing-library/jest-dom';

// Polyfill window.scrollTo in jsdom
Object.defineProperty(window, 'scrollTo', {
  value: () => {},
  writable: true,
});
