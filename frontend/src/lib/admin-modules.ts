import { Building2, LayoutDashboard, Mail, History, SlidersHorizontal, Wallet } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'

// The platform admin's dashboard sidebar, in place of the school modules

export type AdminModule = {
  slug: 'clients' | 'statistics' | 'owner-messages' | 'payments' | 'activity' | 'settings'
  icon: LucideIcon
  name: string
}

export const ADMIN_MODULES: AdminModule[] = [
  // The platform at a glance first, then the clients to act on
  { slug: 'statistics', icon: LayoutDashboard, name: 'Overview' },
  { slug: 'clients', icon: Building2, name: 'Clients' },
  // Writing to school owners, and what was sent
  { slug: 'owner-messages', icon: Mail, name: 'Messages' },
  { slug: 'payments', icon: Wallet, name: 'Payments' },
  { slug: 'activity', icon: History, name: 'Activity' },
  // Platform-wide configuration: name, logo, maintenance mode and new organization defaults
  { slug: 'settings', icon: SlidersHorizontal, name: 'Settings' },
]

export const adminModuleBySlug = (slug: string) => ADMIN_MODULES.find((module) => module.slug === slug)
