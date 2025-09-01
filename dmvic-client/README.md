# @dmvic/client

[![npm version](https://badge.fury.io/js/%40dmvic%2Fclient.svg)](https://badge.fury.io/js/%40dmvic%2Fclient)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.5-blue.svg)](https://www.typescriptlang.org/)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)
[![Build Status](https://github.com/kemboielvis/dmvic-client/workflows/CI/badge.svg)](https://github.com/kemboielvis/dmvic-client/actions)

A comprehensive TypeScript client library for the DMVIC (Digital Motor Vehicle Insurance Certificate) API with full support for X.509 certificate authentication, certificate issuance, validation, and management.

## Features

- 🔐 **X.509 Certificate Authentication** - Full support for mutual TLS authentication
- 🚗 **Certificate Management** - Issue, retrieve, cancel, and validate motor insurance certificates
- 📋 **Multiple Certificate Types** - Support for Type A (PSV), Type B (Commercial), Type C (Private), and Type D (Motorcycle) certificates
- ✅ **Insurance Validation** - Validate existing insurance coverage and detect double insurance
- 🏢 **Member Company Stock** - Check available certificate stock for member companies
- 🔄 **Automatic Token Management** - Built-in token refresh and caching
- 📝 **Full TypeScript Support** - Complete type definitions for all API responses
- ⚡ **Promise-Based API** - Modern async/await interface
- 🛡️ **Comprehensive Error Handling** - Detailed error codes and messages
- 🧪 **Well Tested** - Extensive test coverage with Vitest

## Installation

```bash
npm install @dmvic/client
```

```bash
yarn add @dmvic/client
```

```bash
pnpm add @dmvic/client
```

## Quick Start

### Basic Usage

```typescript
import { DmvicClient } from '@dmvic/client';

const client = new DmvicClient({
  environment: 'production', // or 'development' for UAT
  baseURL: 'https://api.dmvic.com/api',
  credentials: {
    username: 'your-username',
    password: 'your-password'
  },
  clientId: 'your-client-id',
  timeout: 30000,
  debug: false
});

// Login and get a certificate
async function example() {
  try {
    await client.login();
    
    const certificate = await client.getCertificate('CERT123456');
    console.log('Certificate retrieved:', certificate);
  } catch (error) {
    console.error('Error:', error);
  }
}
```

### X.509 Certificate Authentication

For production environments requiring mutual TLS authentication:

```typescript
import { DmvicClient } from '@dmvic/client';

const client = new DmvicClient({
  environment: 'production',
  baseURL: 'https://api.dmvic.com/api',
  credentials: {
    username: 'your-username',
    password: 'your-password'
  },
  clientId: 'your-client-id',
  certificates: {
    certPath: '/path/to/client.crt',
    keyPath: '/path/to/client.key',
    caPath: '/path/to/ca.crt' // Optional
  },
  insecureSkipVerify: false, // Set to true only for testing
  debug: true
});
```

## API Reference

### Authentication

#### `login(): Promise<string>`

Authenticates with the DMVIC API and returns an access token.

```typescript
const token = await client.login();
console.log('Access token:', token);
```

#### `getToken(): string`

Returns the current cached token.

#### `isTokenValid(): boolean`

Checks if the current token is valid and not expired.

### Certificate Operations

#### `getCertificate(certificateNumber: string): Promise<CertificateResponse>`

Retrieves a certificate by its number.

```typescript
const certificate = await client.getCertificate('CERT123456');
console.log('Certificate URL:', certificate.callbackObj.URL);
```

#### `downloadCertificate(certificateNumber: string, filePath: string): Promise<void>`

Downloads a certificate PDF to the specified file path.

```typescript
await client.downloadCertificate('CERT123456', './certificates/');
// Downloads to ./certificates/CERT123456.pdf
```

#### `cancelCertificate(certificateNumber: string, reasonID: number): Promise<CancellationResponse>`

Cancels a certificate with a specific reason.

```typescript
import { CANCEL_REASONS } from '@dmvic/client';

const result = await client.cancelCertificate('CERT123456', CANCEL_REASONS.VEHICLE_SOLD);
console.log('Transaction reference:', result.callbackObj.TransactionReferenceNumber);
```

### Insurance Validation

#### `validateInsurance(request: InsuranceValidationRequest): Promise<InsuranceValidationResponse>`

Validates existing insurance coverage.

```typescript
const validation = await client.validateInsurance({
  vehicleRegistrationnumber: 'KAA123A',
  Chassisnumber: 'CHASSIS123456',
  certificateNumber: 'CERT789012'
});

console.log('Insurance details:', validation.callbackObj.validateInsurance);
```

#### `validateDoubleInsurance(request: DoubleInsuranceRequest): Promise<DoubleInsuranceResponse>`

Checks for double insurance coverage.

```typescript
const doubleInsurance = await client.validateDoubleInsurance({
  policystartdate: '2024-01-01',
  policyenddate: '2024-12-31',
  vehicleregistrationnumber: 'KAA123A',
  chassisnumber: 'CHASSIS123456'
});

if (Object.keys(doubleInsurance.callbackObj.doubleInsurance).length > 0) {
  console.log('Double insurance detected!');
}
```

### Certificate Issuance

#### Type A Certificates (PSV/Taxi)

```typescript
import { CERTIFICATE_TYPES, COVER_TYPES } from '@dmvic/client';

const typeARequest = {
  MemberCompanyID: 1,
  TypeOfCertificate: CERTIFICATE_TYPES.TYPE_A_TAXI,
  Typeofcover: COVER_TYPES.COMPREHENSIVE,
  Policyholder: 'John Doe',
  policynumber: 'POL123456',
  Commencingdate: '2024-01-01',
  Expiringdate: '2024-12-31',
  Registrationnumber: 'KAA123A',
  Chassisnumber: 'CHASSIS123456',
  Phonenumber: '+254700000000',
  Bodytype: 'Sedan',
  Vehiclemake: 'Toyota',
  Vehiclemodel: 'Corolla',
  Enginenumber: 'ENG123456',
  Email: 'john@example.com',
  SumInsured: 1000000,
  InsuredPIN: 'A123456789A',
  Licensedtocarry: 4
};

const response = await client.issueTypeACertificate(typeARequest);
console.log('Certificate number:', response.callbackObj.issueCertificate.ActualCertificateNumber);
```

#### Type B Certificates (Commercial Vehicles)

```typescript
import { VEHICLE_TYPES, COVER_TYPES } from '@dmvic/client';

const typeBRequest = {
  MemberCompanyID: 1,
  VehicleType: VEHICLE_TYPES.GENERAL_CARTAGE,
  Typeofcover: COVER_TYPES.COMPREHENSIVE,
  // ... other required fields
  Tonnage: 5,
  Licensedtocarry: 2
};

const response = await client.issueTypeBCertificate(typeBRequest);
```

#### Type C Certificates (Private Vehicles)

```typescript
const typeCRequest = {
  MemberCompanyID: 1,
  Typeofcover: COVER_TYPES.COMPREHENSIVE,
  // ... other required fields
};

const response = await client.issueTypeCCertificate(typeCRequest);
```

#### Type D Certificates (Motorcycles)

```typescript
import { CERTIFICATE_TYPES } from '@dmvic/client';

const typeDRequest = {
  MemberCompanyID: 1,
  TypeOfCertificate: CERTIFICATE_TYPES.TYPE_D_MOTORCYCLE,
  Typeofcover: COVER_TYPES.THIRD_PARTY,
  // ... other required fields
  Licensedtocarry: 2,
  Tonnage: 0.2
};

const response = await client.issueTypeDCertificate(typeDRequest);
```

#### Confirm Certificate Issuance

```typescript
const confirmation = await client.confirmCertificateIssuance({
  certificateNumber: 'CERT123456'
});

console.log('Confirmation successful:', confirmation.success);
```

### Member Company Operations

#### `getMemberCompanyStock(memberCompanyID: number): Promise<StockResponse>`

Retrieves available certificate stock for a member company.

```typescript
const stock = await client.getMemberCompanyStock(1);
console.log('Stock available:', stock.success);
```

## Constants and Enums

The library exports useful constants for certificate types, cover types, vehicle types, and cancel reasons:

```typescript
import {
  CERTIFICATE_TYPES,
  COVER_TYPES,
  VEHICLE_TYPES,
  CANCEL_REASONS
} from '@dmvic/client';

// Certificate types
console.log(CERTIFICATE_TYPES.TYPE_A_TAXI); // 8
console.log(CERTIFICATE_TYPES.TYPE_D_MOTORCYCLE); // 4

// Cover types  
console.log(COVER_TYPES.COMPREHENSIVE); // 100
console.log(COVER_TYPES.THIRD_PARTY); // 200

// Vehicle types (for Type B certificates)
console.log(VEHICLE_TYPES.GENERAL_CARTAGE); // 2
console.log(VEHICLE_TYPES.TANKERS); // 5

// Cancel reasons
console.log(CANCEL_REASONS.VEHICLE_SOLD); // 15
console.log(CANCEL_REASONS.NON_PAYMENT); // 21
```

## Utility Functions

The library provides helpful utility functions:

```typescript
import {
  getCancelReasonDescription,
  getCoverTypeDescription,
  getCertificateTypeDescription,
  getVehicleTypeDescription
} from '@dmvic/client';

console.log(getCancelReasonDescription(15)); // "Vehicle sold"
console.log(getCoverTypeDescription(100)); // "Comprehensive (COMP)"
console.log(getCertificateTypeDescription(8)); // "Type A Taxi"
console.log(getVehicleTypeDescription(2)); // "General Cartage"
```

## Error Handling

The library uses a comprehensive error handling system with specific error types:

```typescript
import { DmvicError } from '@dmvic/client';

try {
  await client.getCertificate('INVALID');
} catch (error) {
  if (error instanceof DmvicError) {
    console.log('Error type:', error.type); // 'InternalError' or 'ExternalError'
    console.log('Error code:', error.code);
    console.log('Error message:', error.message);
    console.log('Error details:', error.details);
  }
}
```

## Configuration Options

### DmvicConfig Interface

```typescript
interface DmvicConfig {
  environment?: 'development' | 'staging' | 'production';
  baseURL: string;
  credentials: {
    username: string;
    password: string;
  };
  clientId: string;
  timeout?: number; // Default: 30000ms
  tokenTTL?: number; // Default: 24 hours
  insecureSkipVerify?: boolean; // Default: false
  debug?: boolean; // Default: false
  certificates?: {
    certPath: string;
    keyPath: string;
    caPath?: string;
  };
}
```

## Environment Setup

### Development/UAT Environment

```typescript
const client = new DmvicClient({
  environment: 'development',
  baseURL: 'https://uat-api.dmvic.com/api',
  credentials: {
    username: 'test-username',
    password: 'test-password'
  },
  clientId: 'test-client-id',
  debug: true
});
```

### Production Environment

```typescript
const client = new DmvicClient({
  environment: 'production',
  baseURL: 'https://api.dmvic.com/api',
  credentials: {
    username: process.env.DMVIC_USERNAME!,
    password: process.env.DMVIC_PASSWORD!
  },
  clientId: process.env.DMVIC_CLIENT_ID!,
  certificates: {
    certPath: process.env.DMVIC_CERT_PATH!,
    keyPath: process.env.DMVIC_KEY_PATH!,
    caPath: process.env.DMVIC_CA_PATH
  }
});
```

## TypeScript Support

This library is written in TypeScript and includes comprehensive type definitions:

```typescript
import type {
  DmvicConfig,
  TypeAIssuanceRequest,
  CertificateResponse,
  InsuranceValidationRequest,
  DmvicError
} from '@dmvic/client';
```

## Testing

Run the test suite:

```bash
npm test
```

Run tests in watch mode:

```bash
npm run test:watch
```

Generate test coverage:

```bash
npm run test:coverage
```

## Building

Build the library:

```bash
npm run build
```

Build in watch mode:

```bash
npm run build:watch
```

## Contributing

1. Fork the repository
2. Create your feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add some amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## Support

For support, email kemboielvis@gmail.com or create an issue on GitHub.

## Changelog

See [CHANGELOG.md](CHANGELOG.md) for a list of changes and version history.

## Requirements

- Node.js >= 18.0.0
- TypeScript >= 5.0.0 (for development)

## Related

- [DMVIC Official Documentation](https://dmvic.com)
- [TypeScript Documentation](https://www.typescriptlang.org/docs/)
- [X.509 Certificate Guide](https://en.wikipedia.org/wiki/X.509)
