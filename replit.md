# AI Agent & Assistant SaaS Platform

## Overview

This is a multi-tenant SaaS platform that enables users to create, manage, and monetize AI agents and assistants. The platform provides visual flow builders for creating intelligent AI agents, conversational assistant builders with GPT-style configurations, and a marketplace for buying and selling AI creations. Users can build complex workflows using drag-and-drop interfaces, deploy their creations, and earn revenue through subscription or token-based sales.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture
- **Framework**: React 18 with TypeScript, using Vite for build tooling
- **UI Components**: Radix UI primitives with shadcn/ui component library
- **Styling**: Tailwind CSS with CSS custom properties for theming
- **Routing**: Wouter for client-side routing
- **State Management**: TanStack Query for server state and API caching
- **Forms**: React Hook Form with Zod validation via @hookform/resolvers

### Backend Architecture
- **Runtime**: Node.js with Express.js server
- **Language**: TypeScript with ESM modules
- **API Design**: RESTful APIs with structured route handlers
- **Authentication**: Replit Auth with OpenID Connect (OIDC) integration
- **Session Management**: Express sessions with PostgreSQL storage using connect-pg-simple
- **Middleware**: Express middleware for JSON parsing, request logging, and error handling

### Database Architecture
- **Database**: PostgreSQL with Neon serverless connection pooling
- **ORM**: Drizzle ORM with schema-first approach
- **Schema Design**: Multi-tenant architecture with workspace isolation
- **Key Entities**:
  - Users with role-based access (admin, creator, buyer)
  - Workspaces for tenant isolation
  - Agents with flow-based configurations
  - Assistants with prompt-based configurations
  - Marketplace items for monetization
  - Token transactions for billing

### AI Integration
- **AI Provider**: OpenAI GPT models for agent and assistant processing
- **Agent Types**: Flow-based agents with visual node builders and prompt-based agents
- **Assistant Types**: GPT-style conversational assistants with system prompts and intents
- **Processing**: Server-side AI execution with configurable workflows

### Authentication & Authorization
- **Provider**: Replit Auth with OIDC discovery
- **Session Storage**: PostgreSQL-backed sessions with configurable TTL
- **Multi-tenancy**: Workspace-based isolation with owner permissions
- **Role System**: Three-tier system (admin, creator, buyer) with appropriate access controls

### Monetization System
- **Token Economy**: Internal token system for purchases and usage
- **Payment Processing**: Stripe integration for token purchases and subscriptions
- **Marketplace**: User-generated content marketplace with revenue sharing
- **Subscription Tiers**: Free, Pro, and Enterprise plans with different feature access

### Development & Deployment
- **Build System**: Vite for frontend, esbuild for backend bundling
- **Development**: Hot module replacement with Vite dev server
- **Environment**: Replit-optimized with cartographer plugin for development
- **Database Migrations**: Drizzle Kit for schema management and migrations

### Key Design Decisions

**Multi-tenant Architecture**: Chose workspace-based isolation over database-per-tenant for scalability and cost efficiency. Workspaces provide logical separation while sharing infrastructure.

**Hybrid AI Approach**: Supporting both flow-based and prompt-based agent creation provides flexibility for different user preferences and use cases.

**Token-based Economy**: Implemented internal tokens instead of direct payments to simplify micropayments and provide better user experience for marketplace transactions.

**Schema-first ORM**: Drizzle ORM chosen for type safety and performance over traditional ORMs, with shared schema definitions between frontend and backend.

**Component-based UI**: Radix UI + shadcn/ui provides accessible, customizable components while maintaining design consistency across the platform.

## External Dependencies

### Core Infrastructure
- **Neon Database**: Serverless PostgreSQL for scalable data storage
- **Replit Auth**: Authentication and user management service
- **OpenAI API**: AI model access for agent and assistant processing

### Payment & Billing
- **Stripe**: Payment processing for token purchases and subscriptions
- **Stripe React Components**: Frontend payment form integration

### UI & Development
- **Vercel**: Potential deployment target (inferred from Replit setup)
- **Radix UI**: Headless UI component primitives
- **Tailwind CSS**: Utility-first CSS framework for styling

### Monitoring & Analytics
- **Built-in Analytics**: Custom analytics system for tracking usage and performance
- **Replit Development Tools**: Cartographer plugin for enhanced development experience

The platform is designed for horizontal scaling with clear separation of concerns between the visual builder interface, AI processing backend, and marketplace functionality.