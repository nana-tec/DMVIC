# DMVIC Client SDK Workspace

A pnpm workspace containing the DMVIC TypeScript client SDK with comprehensive testing using Vitest.

## Structure

```
.
├── packages/
│   └── dmvic-client/          # Main DMVIC client package
│       ├── src/               # Source code
│       ├── tests/             # Test files
│       └── dist/              # Build output
├── .github/workflows/         # CI/CD workflows
└── pnpm-workspace.yaml        # Workspace configuration
```

## Quick Start

### Prerequisites

- Node.js 18+
- pnpm 8+

### Installation

```bash
# Clone the repository
git clone <repository-url>
cd dmvic-client-workspace

# Install dependencies
pnpm install
```

### Development Commands

```bash
# Install dependencies for all packages
pnpm install

# Build all packages
pnpm build

# Run tests for all packages
pnpm test

# Run tests with coverage
pnpm test:coverage

# Run tests in watch mode
pnpm test:watch

# Lint all packages
pnpm lint

# Format all packages
pnpm format

# Clean build outputs
pnpm clean
```

## Package: @dmvic/client

The main DMVIC client SDK package with the following features:

- **Native Fetch**: Uses native fetch API with undici fallback for X.509 certificate support
- **TypeScript**: Full type definitions for all API endpoints
- **X.509 Certificates**: Support for mutual TLS authentication
- **Token Management**: Automatic caching and refresh
- **Comprehensive Testing**: Full test coverage using Vitest and MSW
- **Error Handling**: Structured error responses
- **Validation**: Built-in request validation

### Key Changes from Original

1. **Fetch Implementation**: Replaced `ofetch` with native fetch and undici for certificate support
2. **Test Framework**: Added comprehensive Vitest test suite with MSW mocking
3. **Workspace Structure**: Organized as pnpm workspace for better development experience
4. **Build System**: Uses tsup for fast TypeScript compilation
5. **Error Handling**: Enhanced error handling with timeout and abort controller support

### Usage

```typescript
import { createDmvicClient, COVER_TYPES } from "@dmvic/client";

const client = createDmvicClient({
  environment: "development",
  baseURL: "https://uat-api.dmvic.co.ke/api",
  credentials: {
    username: "your_username",
    password: "your_password",
  },
  clientId: "your_client_id",
});

// Use the client
const certificate = await client.getCertificate("CERT123");
```

## Testing

The workspace includes comprehensive testing:

- **Unit Tests**: All classes and functions tested
- **Integration Tests**: Full API flow testing with mocked responses
- **Error Scenarios**: Network errors, timeouts, and API errors
- **Edge Cases**: Invalid inputs, expired tokens, etc.

### Test Structure

```
tests/
├── setup.ts              # Test setup and configuration
├── mocks/
│   ├── server.ts         # MSW server setup
│   └── handlers.ts       # API mock handlers
├── client.test.ts        # Main client tests
├── cache.test.ts         # Cache functionality tests
├── utils.test.ts         # Utility function tests
└── errors.test.ts        # Error handling tests
```

### Running Tests

```bash
# Run all tests
pnpm test

# Run with coverage
pnpm test:coverage

# Run in watch mode
pnpm test:watch

# Run with UI
pnpm test:ui
```

## Build and Release

### Building

```bash
# Build all packages
pnpm build

# Build specific package
pnpm --filter @dmvic/client build
```

### Publishing

The CI pipeline automatically publishes to NPM when pushing to main branch.

For manual publishing:

```bash
pnpm --filter @dmvic/client publish
```

## CI/CD

GitHub Actions workflow includes:

- **Testing**: Runs on Node.js 18, 20, and 22
- **Linting**: ESLint and Prettier checks
- **Type Checking**: TypeScript compilation
- **Coverage**: Codecov integration
- **Publishing**: Automatic NPM publishing on main branch

## Development Guidelines

### Code Style

- Use TypeScript strict mode
- Follow ESLint and Prettier configurations
- Write comprehensive tests for new features
- Document public APIs with JSDoc

### Adding New Features

1. Implement the feature in `src/`
2. Add comprehensive tests in `tests/`
3. Update type definitions if needed
4. Update README documentation
5. Ensure all tests pass and coverage remains high

### Testing New Features

- Write unit tests for all new functions/methods
- Add integration tests for API endpoints
- Test error scenarios and edge cases
- Use MSW for API mocking in tests

## Architecture

### Client Architecture

```
DmvicClient
├── Token Management (TTLCache)
├── HTTP Client (native fetch + undici)
├── X.509 Certificate Support
├── Request/Response Processing
└── Error Handling
```

### Key Components

- **DmvicClient**: Main client class with all API methods
- **TTLCache**: Time-based token caching
- **DmvicError**: Structured error handling
- **Validators**: Request validation utilities
- **Constants**: API endpoints and enums
