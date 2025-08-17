import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import React from 'react';

// Simple test component
const TestComponent: React.FC<{ title: string }> = ({ title }) => {
  return (
    <div>
      <h1>{title}</h1>
      <p>This is a test component</p>
    </div>
  );
};

describe('Basic Testing Setup', () => {
  it('renders a simple component', () => {
    render(<TestComponent title="Test Title" />);
    expect(screen.getByText('Test Title')).toBeInTheDocument();
    expect(screen.getByText('This is a test component')).toBeInTheDocument();
  });

  it('can use vitest mocks', () => {
    const mockFn = vi.fn();
    mockFn('test');
    expect(mockFn).toHaveBeenCalledWith('test');
  });

  it('can test basic DOM interactions', () => {
    render(
      <div>
        <button>Click me</button>
        <input placeholder="Enter text" />
      </div>
    );
    
    expect(screen.getByRole('button', { name: 'Click me' })).toBeInTheDocument();
    expect(screen.getByPlaceholderText('Enter text')).toBeInTheDocument();
  });

  it('validates testing environment setup', () => {
    // Test that our setup file is working
    expect(global.ResizeObserver).toBeDefined();
    expect(window.matchMedia).toBeDefined();
  });

  it('can test React components with props', () => {
    const props = {
      title: 'Dynamic Title',
      onClick: vi.fn(),
    };
    
    const DynamicComponent: React.FC<typeof props> = ({ title, onClick }) => (
      <button onClick={onClick}>{title}</button>
    );
    
    render(<DynamicComponent {...props} />);
    
    const button = screen.getByRole('button', { name: 'Dynamic Title' });
    expect(button).toBeInTheDocument();
    
    button.click();
    expect(props.onClick).toHaveBeenCalled();
  });
});