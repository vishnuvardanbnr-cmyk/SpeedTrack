# SpeedTrack - DeFi Investment Platform

## Overview
SpeedTrack is a decentralized investment platform frontend for Solidity smart contracts that handle investment pools, referral systems, and token rewards. The platform enables users to:
- Register with referral codes
- Activate accounts at different levels (1-5)
- Invest in personal and global pools
- Earn daily ROI and referral income
- Track transactions and team performance

## Project Architecture

### Frontend (client/)
- **Framework**: React with TypeScript
- **Routing**: Wouter
- **State Management**: TanStack Query v5
- **UI Components**: Shadcn/ui
- **Styling**: Tailwind CSS with custom design tokens
- **Forms**: React Hook Form with Zod validation

### Backend (server/)
- **Framework**: Express.js
- **Storage**: In-memory storage (simulates blockchain data)
- **API**: RESTful endpoints for all operations

### Shared (shared/)
- **schema.ts**: Data models, types, and contract constants

## Key Features

### Landing Page (/)
- Hero section with call-to-action
- Features showcase (4 cards)
- How it works steps
- Activation levels display
- Registration modal

### Dashboard (/dashboard)
- Stats overview (Total Invested, ROI Balance, Referrals, Reward Points)
- Quick actions
- Pool previews
- Recent transactions

### Investment (/dashboard/invest)
- Pool cards with progress bars
- Tabs for All/Personal/Global pools
- Investment modal with fee breakdown

### My Pools (/dashboard/pools)
- Active/Filled pool tracking
- User investments list

### Referrals (/dashboard/referrals)
- Team stats
- Level income structure (10 levels)
- Referral code sharing
- Direct referrals list

### Transactions (/dashboard/transactions)
- Full transaction history
- Filtering by type
- Export functionality

### Profile (/dashboard/profile)
- Personal information form
- Wallet information
- Activation level management

## API Endpoints

### Users
- `POST /api/users/register` - Register new user
- `GET /api/users/me` - Get current user
- `PATCH /api/users/me` - Update profile
- `GET /api/users/me/stats` - Get dashboard stats
- `POST /api/users/activate` - Activate/upgrade level

### Pools
- `GET /api/pools/active` - Get active pools
- `GET /api/pools/:id` - Get pool by ID

### Investments
- `POST /api/investments` - Create investment
- `GET /api/investments/me` - Get user investments

### Transactions
- `GET /api/transactions` - Get all transactions

### Referrals
- `GET /api/referrals/direct` - Get direct referrals

## Contract Constants
- **Activation Fees**: $10, $20, $30, $50, $100 (levels 1-5)
- **Max Investments**: $500, $1000, $2000, $5000, $10000 (levels 1-5)
- **Level Income %**: 4%, 2%, 1%, 0.4%, 0.4%, 0.4%, 0.4%, 0.4%, 0.4%, 0.6%
- **Daily ROI**: 0.3%

## Design System
- **Fonts**: Inter (sans), JetBrains Mono (mono)
- **Theme**: Dark/Light mode with toggle
- **Colors**: Blue primary (#1d4ed8), semantic success/error states
- **Components**: Cards, badges, progress bars, modals, forms

## Demo Data
The app includes demo data for testing:
- Admin user (SPEEDTRACK referral code)
- Demo user with Level 3 activation
- 5 referral users
- Sample transactions and investments
- Active pools (personal and global)

## Running the Application
```bash
npm run dev
```
The server starts on port 5000, serving both API and frontend.
