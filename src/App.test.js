import { render, screen } from '@testing-library/react';
import App from './App';

test('renders birthday cake app', () => {
  render(<App />);
  const cakeElement = screen.getByAltText(/birthday cake/i);
  expect(cakeElement).toBeInTheDocument();
});
