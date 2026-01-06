# SpeedTrack Design Guidelines

## Design Approach
**Design System Foundation**: Material Design with crypto/fintech adaptations
- Rationale: Information-dense financial platform requiring clarity, trust, and data hierarchy
- Reference inspirations: Binance (data density), Coinbase (trust/simplicity), Stripe (clean financial UX)

## Core Design Principles
1. **Trust & Clarity**: Professional, transparent layouts that build confidence
2. **Data Hierarchy**: Clear visual separation between critical financial info and secondary details
3. **Progressive Disclosure**: Complex information revealed strategically, not all at once
4. **Responsive Financial Tables**: Investment pools, transaction history, referral trees must work on all devices

## Typography System
- **Primary Font**: Inter (via Google Fonts CDN)
- **Mono Font**: JetBrains Mono (for addresses, transaction IDs, numerical data)

**Hierarchy**:
- Hero/Dashboard Titles: text-4xl/5xl, font-bold
- Section Headers: text-2xl/3xl, font-semibold
- Card Titles: text-lg, font-semibold
- Data Labels: text-sm, font-medium, uppercase tracking
- Body: text-base
- Financial Numbers: Mono font, tabular-nums, emphasized with font-semibold

## Layout System
**Spacing Units**: Tailwind 4, 6, 8, 12, 16 for consistency
- Card padding: p-6
- Section spacing: py-12 to py-16
- Component gaps: gap-4 to gap-6
- Max width containers: max-w-7xl for dashboards, max-w-md for forms

**Grid Strategy**:
- Dashboard: 3-column stats cards (lg:grid-cols-3, md:grid-cols-2, base:grid-cols-1)
- Pool listings: 2-column cards on desktop (lg:grid-cols-2)
- Forms: Single column, max-w-md centered

## Component Library

### Navigation
- **Top Nav**: Sticky header with logo, wallet connection, user menu
- **Sidebar** (Desktop Dashboard): Fixed left sidebar with icons + labels
  - Dashboard, Invest, Pools, Referrals, Transactions, Profile sections
- **Mobile**: Bottom tab bar with 5 primary actions

### Dashboard Cards
- **Stat Cards**: Elevated cards (shadow-md) with icon, label, large number, trend indicator
- **Pool Cards**: Border cards showing pool size, filled amount, progress bar, CTA
- **Transaction Cards**: Compact rows with icon, type, amount, timestamp

### Data Display
- **Tables**: Striped rows, sticky headers, sortable columns, responsive (stack on mobile)
- **Progress Bars**: Gradient fills showing pool completion
- **Referral Tree**: Hierarchical visual with connection lines (consider using library like react-organizational-chart)

### Forms
- **Input Fields**: Consistent height (h-12), rounded-lg, border-2 focus states
- **Labels**: Above inputs, text-sm font-medium
- **Validation**: Inline error messages in text-sm text-red-600
- **CTA Buttons**: Full-width primary actions, secondary outlined buttons for cancel/back

### Financial Elements
- **Amount Displays**: Large, mono font, with USDT/ST token symbols
- **Wallet Addresses**: Truncated format (0x1234...5678) with copy button
- **Status Badges**: Rounded-full px-3 py-1 with semantic colors (green=active, yellow=pending, gray=inactive)

### Modals & Overlays
- **Investment Modal**: Centered, max-w-md, clear amount input with max button, fee breakdown, confirm action
- **Transaction Details**: Slide-over panel from right with full transaction info
- **Success States**: Confetti or checkmark animation for successful investments/activations

## Page Layouts

### Landing Page
- **Hero**: Full-width gradient background, centered content with headline, subheadline, dual CTAs (Register/Login)
- **Features**: 3-column grid showcasing investment pools, referral system, ROI tracking
- **How It Works**: Step-by-step timeline with numbered icons
- **Trust Section**: Stats (Total Invested, Active Users, Pools Completed) in 3-column layout
- **Footer**: Comprehensive with social links, quick navigation, disclaimer text

### Dashboard
- **Header Stats**: 4-stat grid showing Total Invested, ROI Balance, Referrals, Reward Points
- **Quick Actions**: 2-3 prominent cards for Invest Now, View Pools, Claim ROI
- **Recent Activity**: Transaction list (last 5-10) with "View All" link
- **Pool Status**: Current personal/global pool progress bars

### Investment Flow
- **Pool Selection**: Card-based selection of personal vs global pools
- **Amount Input**: Clear min/max indicators, level restrictions shown
- **Confirmation**: Summary card with fee breakdown before final submit
- **Success**: Full-screen success message with next steps

## Images
**Hero Image**: Yes - Abstract financial growth visual (charts, upward arrows, network connections)
- Placement: Landing page hero background with gradient overlay (opacity-90)
- Style: Modern, tech-forward illustration or abstract 3D render
- Buttons over hero: Use backdrop-blur-md bg-white/10 for glass-morphism effect

**Dashboard Icons**: Use Heroicons (outline for inactive, solid for active states)

**Trust Elements**: Consider abstract background patterns for stat sections (subtle geometric patterns at low opacity)

## Animation Guidelines
- **Minimal Approach**: Use sparingly - primarily for feedback and state changes
- **Micro-interactions**: Button hover states, input focus rings, checkbox checks
- **Loading States**: Skeleton screens for data tables, spinner for form submissions
- **Success Feedback**: Brief scale/fade animation on successful transactions

## Accessibility
- All interactive elements: min touch target 44x44px
- Form inputs: Associated labels, clear focus indicators (ring-2 ring-blue-500)
- Color contrast: Ensure 4.5:1 for text, 3:1 for interactive elements
- Table data: Headers properly scoped, responsive scroll with visible focus