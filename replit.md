# Operators Store - Telco Credits Hub

## Overview
A React + TypeScript application built with Vite for Myanmar's telecommunications credits marketplace. Users can buy data, minutes, and packages for Atom, MPT, Mytel, and Ooredoo operators.

## Project Architecture
- **Frontend**: React 18 + TypeScript + Vite
- **UI Components**: Radix UI + Shadcn/ui + Tailwind CSS
- **Authentication**: Supabase Auth
- **Database**: Supabase PostgreSQL
- **State Management**: TanStack React Query
- **Routing**: React Router DOM
- **Forms**: React Hook Form + Zod validation

## Current State
- ✅ Project successfully configured for Replit environment
- ✅ Vite dev server running on port 5000 with proper host configuration
- ✅ Supabase integration configured with environment variables
- ✅ All dependencies installed and working
- ✅ Authentication flow implemented with complete password reset functionality
- ✅ Comprehensive Row Level Security (RLS) policies implemented
- ✅ Secure user profile creation with database-level admin assignment
- ✅ Responsive design with dark/light theme support

## Development Setup
- Port: 5000 (configured for Replit)
- Host: 0.0.0.0 (allows Replit proxy access)
- HMR client port: 443 (for Replit environment)

## Key Features
- User authentication (login/signup)
- Operator selection (Atom, MPT, Mytel, Ooredoo)
- Credit packages and data plans
- Mobile-responsive design
- Dark/light theme toggle
- Toast notifications
- Form validation

## Recent Changes (Sept 16, 2025)
- Configured Vite server for Replit environment (port 5000, host 0.0.0.0)
- Set up workflow for frontend development
- Verified Supabase integration is working
- All dependencies properly installed

### Security Enhancements Completed:
- ✅ **Complete Password Reset Flow**: Implemented PASSWORD_RECOVERY auth state handler and PasswordResetForm component
- ✅ **Row Level Security**: Database-level security policies ensure users can only access their own data
- ✅ **Secure Profile Creation**: Fixed user profile creation to only run on specific errors, removed client-side role assignment
- ✅ **Database Admin Assignment**: Created secure database trigger for automatic admin role assignment
- ✅ **Enhanced Error Handling**: Added proper error handling for all authentication operations

## User Preferences
- Development environment: Replit
- Package manager: npm (with bun lock converted)
- UI framework: Shadcn/ui components
- Styling: Tailwind CSS with custom theme