# Deficit

## 📝 Project TODOs

- [X] Add real Plaid API integration (replace mock data)
- [X] Block deleted users from logging in
- [X] Store /l/t/c/ config in user profile table
- [ ] Add user-based billing support
- [ ] Implement webhook support for Plaid events
- [ ] Add user onboarding flow
- [ ] Improve accessibility (a11y) across all components
- [ ] Add end-to-end tests (Cypress or Playwright)
- [ ] Polish mobile UI and gestures
- [ ] Document API endpoints
- [ ] Add CI/CD pipeline for automated deployments
- [ ] Write user and developer documentation

### Test Users

- [X] Layer
- [ ] Multi-item Link
- [ ] Per-item and per-user billing accounts

A beautiful, modern personal finance management application inspired by Plaid's brand guidelines and paper currency aesthetics. Built with Next.js, Supabase, and Plaid API integration.

## ✨ Features

### Phase 1 (Current)
- 🎨 **Beautiful UI** - Inspired by Plaid's guilloche patterns and holographic design
- 🌙 **Dark/Light Mode** - Elegant theme switching with Royal Purple dark mode
- 🔐 **Secure Authentication** - Supabase-powered email/password authentication
- 👥 **Admin Panel** - Role-based access control for user management
- 📱 **Responsive Design** - Works beautifully on all device sizes
- 🎭 **SVG Patterns** - Performance-optimized guilloche patterns inspired by currency design

### Phase 2 (Coming Soon)
- 🏦 **Plaid Integration** - Real account linking and transaction data
- 📊 **Financial Analytics** - Interactive charts and spending insights
- 💰 **Budget Tracking** - Goal setting and progress monitoring

## 🎨 Design Philosophy

This application draws inspiration from Plaid's brand identity, which bridges the heritage of traditional finance with the future of digital banking:

- **Guilloche Patterns** - Intricate engravings inspired by paper currency
- **Holographic Elements** - Security strip aesthetics with dynamic colors
- **Typography** - Clean, sophisticated font choices reflecting financial trust
- **Color Palette** - Plaid's signature colors including Royal Purple, Sky Blue, Mint, and Gold Standard

## 🚀 Quick Start

### Prerequisites
- Node.js 18+ 
- npm or yarn
- Supabase account
- Plaid developer account (for Phase 2)

### Installation

1. **Clone and install dependencies**
   ```bash
   git clone <your-repo>
   cd deficit
   npm install
   ```

2. **Set up environment variables**
   ```bash
   cp .env.local.example .env.local
   ```
   
   Fill in your environment variables:
   ```env
   NEXT_PUBLIC_SUPABASE_URL=your_supabase_project_url
   NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=sb_publishable_key_here
   # Optional: Only needed for admin functions
   SUPABASE_SECRET_KEY=sb_secret_key_here
   # Phase 2: Plaid integration
   PLAID_CLIENT_ID=your_plaid_client_id
   PLAID_SECRET_SANDBOX=your_plaid_sandbox_secret
   PLAID_ENV=sandbox
   ```

3. **Set up Supabase database**
   
   Run the SQL migration in your Supabase dashboard:
   ```sql
   -- Copy the contents of supabase/migrations/001_initial_schema.sql
   ```

4. **Create your first admin user**
   
   In Supabase dashboard, go to Authentication > Users and create a user, then update their profile:
   ```sql
   UPDATE profiles SET role = 'admin' WHERE email = 'your-email@example.com';
   ```

5. **Start the development server**
   ```bash
   npm run dev
   ```

   Open [http://localhost:3000](http://localhost:3000) to see the application.

## 🏗️ Architecture

### Tech Stack
- **Frontend**: Next.js 15 with React 19
- **Styling**: Tailwind CSS with custom Plaid color palette
- **Authentication**: Supabase Auth with @supabase/ssr
- **Database**: Supabase (PostgreSQL)
- **Deployment**: Vercel
- **Future**: Plaid API for financial data

### Project Structure
```
├── app/
│   ├── api/                 # Next.js API routes
│   ├── globals.css          # Global styles and Plaid theme
│   ├── layout.tsx           # Root layout
│   └── page.tsx             # Main entry point
├── components/
│   ├── Layout.tsx           # Main app layout with navigation
│   ├── GuillochePatterns.tsx # SVG currency-inspired patterns
│   └── AuthSignIn.tsx       # Sign in component
├── utils/
│   └── supabase/            # Supabase client utilities
│       ├── client.ts        # Browser client
│       ├── server.ts        # Server client
│       ├── admin.ts         # Admin client
│       └── middleware.ts    # Auth middleware
├── pages/
│   ├── dashboard.tsx        # Main dashboard
│   └── admin.tsx            # Admin panel
├── supabase/
│   └── migrations/          # Database schema
├── middleware.ts            # Next.js middleware
└── tailwind.config.js       # Plaid color palette configuration
```

## 🎨 Design System

### Colors
The app uses Plaid's official color palette:
- **Royal Purple**: Primary brand color with 10 shades
- **Sky Blue**: Secondary color for accents and highlights  
- **Mint**: Success states and positive values
- **Gold Standard**: Premium features and important highlights
- **Piggy Bank**: Savings and investment features
- **Credit Lime**: Growth and positive trends

### Typography
- **Headlines**: Plaid Sans (Inter fallback)
- **Body**: Cern (System UI fallback) 
- **Numbers**: Bowery Street (Georgia fallback)

### Components
All components feature:
- Subtle guilloche pattern overlays
- Smooth dark/light mode transitions
- Performance-optimized SVG patterns
- Accessible focus states and interactions

## 🔧 Configuration

### Environment Variables

| Variable | Description | Required |
|----------|-------------|----------|
| `NEXT_PUBLIC_SUPABASE_URL` | Your Supabase project URL | ✅ |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Supabase publishable key (starts with `sb_publishable_`) | ✅ |
| `SUPABASE_SECRET_KEY` | Supabase secret key for admin functions (starts with `sb_secret_`) | Optional |
| `PLAID_CLIENT_ID` | Plaid client ID | Phase 2 |
| `PLAID_SECRET_SANDBOX` | Plaid sandbox secret | Phase 2 |
| `PLAID_SECRET_PRODUCTION` | Plaid production secret | Phase 2 |
| `PLAID_ENV` | `sandbox` or `production` | Phase 2 |

### Database Schema

The application uses four main tables:
- `profiles` - User accounts and roles
- `plaid_items` - Plaid connection metadata
- `plaid_accounts` - Bank account information
- `plaid_transactions` - Transaction history (Phase 2)

Row-level security ensures users can only access their own data, while admins have broader access.

## 🚀 Deployment

### Vercel Deployment

1. **Connect to Vercel**
   ```bash
   npm i -g vercel
   vercel
   ```

2. **Set environment variables in Vercel dashboard**
   - Go to your project settings
   - Add all required environment variables
   - Redeploy if needed

3. **Database setup**
   - Your Supabase database is already cloud-hosted
   - Make sure RLS policies are properly configured

### Alternative Deployment (Northflank)

The app is also compatible with Northflank or any Node.js hosting platform.

## 🔐 Security

- **Authentication**: Supabase handles secure authentication with @supabase/ssr
- **Authorization**: Row-level security policies
- **Admin Access**: Role-based permissions
- **Data Encryption**: All data encrypted in transit and at rest
- **Environment Variables**: Sensitive data stored securely
- **Middleware**: Automatic session refresh and cookie management

## 🧪 Development

### Supabase Integration
This project uses the latest Supabase integration with `@supabase/ssr`:
- **Browser client**: `utils/supabase/client.ts` for client-side operations
- **Server client**: `utils/supabase/server.ts` for server-side operations  
- **Admin client**: `utils/supabase/admin.ts` for admin operations (uses Secret API Key)
- **Middleware**: Automatic session refresh via `middleware.ts`

**Key Architecture:**
- **Publishable Key**: Used for all regular operations (both client and server)
- **Secret Key**: Only used for admin functions that require elevated privileges (creating/deleting users)
- **Row Level Security**: Protects data access based on user roles and policies
- **Session Management**: Handled entirely by Supabase Auth (no NextAuth.js needed)

### Adding New Features
1. Create components in `components/`
2. Add API routes in `app/api/`
3. Update database schema in `supabase/migrations/`
4. Use proper Supabase clients (`utils/supabase/client.ts` for browser, `utils/supabase/server.ts` for server)
5. Follow the established design patterns

### Plaid Integration (Phase 2)
- Replace mock Plaid responses with real API calls
- Implement proper error handling
- Add webhook support for real-time updates

## 📚 Resources

- [Plaid Brand Guidelines](https://plaid.com/blog/plaid-the-fabric-of-financial-progress/)
- [Supabase Documentation](https://supabase.com/docs)
- [Next.js Documentation](https://nextjs.org/docs)
- [Tailwind CSS](https://tailwindcss.com/docs)

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes following the established patterns
4. Test thoroughly
5. Submit a pull request

## 📄 License

This project is private and proprietary.

---

**Built with 🤞🏻 using Plaid's design inspiration**

*Deficit - Where beautiful design meets powerful financial management*