# SpeedTrack - Web3 Racing Finance Platform

## Overview

SpeedTrack is a Web3 decentralized finance (DeFi) application built around a "2X Pool" investment system. The platform enables users to connect cryptocurrency wallets, register with referral codes, activate accounts through tiered investment levels, and participate in automated pool investment cycles. Users can earn through ROI distributions, referral commissions, and ST token rewards. The application interacts with Solidity smart contracts deployed on a blockchain network for all financial operations.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture
- **Framework**: React 18 with TypeScript
- **Routing**: Wouter (lightweight React router)
- **State Management**: TanStack React Query for server state, React Context for Web3 wallet state
- **Styling**: Tailwind CSS with custom theme (neon-blue, electric-purple, dark-primary color scheme)
- **UI Components**: shadcn/ui component library (Radix UI primitives with custom styling)
- **Build Tool**: Vite with Replit-specific plugins for development

### Backend Architecture
- **Runtime**: Node.js with Express
- **Language**: TypeScript (ESM modules)
- **API Pattern**: RESTful endpoints prefixed with `/api`
- **Build**: esbuild for server bundling, Vite for client

### Data Storage
- **ORM**: Drizzle ORM with PostgreSQL dialect
- **Schema Location**: `shared/schema.ts` (shared between client and server)
- **Migrations**: Drizzle Kit with migrations in `/migrations` directory
- **Database**: PostgreSQL (requires DATABASE_URL environment variable)
- **In-Memory Fallback**: MemStorage class available for development/testing

### Web3 Integration
- **Wallet Connection**: Custom Web3Context provider managing wallet state
- **Smart Contract Interaction**: Ethers.js library for blockchain communication
- **Contract Location**: `client/src/lib/web3/` directory contains all blockchain logic
- **Key Features**: Account activation, pool investments, ROI claiming, referral tracking, ST token trading
- **Network Configuration**: Configurable blockchain network settings

### Key Design Patterns
- **Monorepo Structure**: Client code in `/client`, server in `/server`, shared types in `/shared`
- **Path Aliases**: `@/` maps to `client/src`, `@shared/` maps to `shared` directory
- **Component Organization**: 
  - `components/speedtrack/` for domain-specific components (modals, sections, guards, UI)
  - `components/ui/` for shadcn primitive components
- **Flow Guards**: Multi-step registration flow with guards preventing access before completion
- **Error Handling**: Custom error parser for smart contract errors, toast notification system

### Authentication Flow
- Wallet-based authentication (no traditional username/password for end users)
- Multi-step registration: Connect wallet → Register with referral → Complete profile → Activate account
- Protected routes check wallet connection and registration status

## External Dependencies

### Blockchain
- **Network**: Configurable EVM-compatible blockchain
- **Smart Contracts**: 
  - SpeedTrack main contract (pool investments, referrals, ROI distribution)
  - STToken contract (ERC20 token with liquidity pool mechanics)
  - USDT token contract (stablecoin for transactions)

### Third-Party Services
- **Font Awesome**: Icon library loaded via CDN
- **Google Fonts**: Orbitron and Poppins fonts for typography

### Key NPM Dependencies
- `ethers`: Ethereum blockchain interaction
- `@tanstack/react-query`: Server state management
- `drizzle-orm` + `drizzle-zod`: Database ORM and schema validation
- `express`: Node.js web server
- `wouter`: Client-side routing
- `zod`: Schema validation