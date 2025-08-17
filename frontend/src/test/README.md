# Frontend Testing

This directory contains unit and integration tests for the frontend components.

## Test Setup

- **Framework**: Vitest with React Testing Library
- **Environment**: jsdom for DOM simulation
- **Mocking**: Vitest built-in mocking capabilities

## Running Tests

```bash
# Run all tests
npm run test

# Run tests once (CI mode)
npm run test:run

# Run tests with UI
npm run test:ui

# Run specific test file
npm run test:run src/test/basic.test.tsx
```

## Test Files

- `setup.ts` - Test configuration and global mocks
- `basic.test.tsx` - Basic testing framework validation
- `Dashboard.test.tsx` - Dashboard component tests
- `DepositRedeem.test.tsx` - Deposit/Redeem component tests
- `TransactionHistory.test.tsx` - Transaction history component tests

## Mocking Strategy

- Web3 context and hooks are mocked to provide predictable test data
- External libraries (ethers, lucide-react) are mocked for isolation
- Component tests focus on rendering and basic functionality

## Test Coverage

The current test suite covers:
- Component rendering without crashes
- Basic UI element presence
- Mock function interactions
- Testing framework validation

## Future Improvements

- Add more comprehensive component interaction tests
- Implement E2E tests with Playwright or Cypress
- Add visual regression testing
- Increase test coverage for edge cases and error handling