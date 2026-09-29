import type { ComponentType } from 'react';

import HomeIcon from '@mui/icons-material/Home';
import PetsIcon from '@mui/icons-material/Pets';
import PeopleIcon from '@mui/icons-material/People';
import ReceiptLongIcon from '@mui/icons-material/ReceiptLong';
import ScienceIcon from '@mui/icons-material/Science';
import InventoryIcon from '@mui/icons-material/Inventory';
import LocalOfferIcon from '@mui/icons-material/LocalOffer';
import AccountBalanceIcon from '@mui/icons-material/AccountBalance';
import AssessmentIcon from '@mui/icons-material/Assessment';
import GroupIcon from '@mui/icons-material/Group';
import SettingsIcon from '@mui/icons-material/Settings';

export interface NavItem {
  label: string;
  path: string;
  Icon: ComponentType<{ fontSize?: 'small' | 'medium' | 'large' | 'inherit' }>;
}

/** Itens de navegação principal, usados na sidebar desktop e no menu mobile. */
export const mainNavItems: NavItem[] = [
  { label: 'Início', path: '/dashboard', Icon: HomeIcon },
  { label: 'Visitas', path: '/visits', Icon: PetsIcon },
  { label: 'Clientes', path: '/clients', Icon: PeopleIcon },
  { label: 'Animais', path: '/animals', Icon: PetsIcon },
  { label: 'Receitas', path: '/prescriptions', Icon: ReceiptLongIcon },
  { label: 'Exames de Compra', path: '/purchase-exams', Icon: ScienceIcon },
];

/** Itens exclusivos de administrador, usados na sidebar desktop e no menu mobile. */
export const adminNavItems: NavItem[] = [
  { label: 'Estoque', path: '/admin/inventory', Icon: InventoryIcon },
  { label: 'Serviços', path: '/admin/service-catalog', Icon: LocalOfferIcon },
  { label: 'Financeiro', path: '/admin/financial', Icon: AccountBalanceIcon },
  { label: 'Relatórios', path: '/admin/reports', Icon: AssessmentIcon },
  { label: 'Usuários', path: '/admin/users', Icon: GroupIcon },
  { label: 'Config. da clínica', path: '/admin/settings', Icon: SettingsIcon },
];

/**
 * Itens que ficam escondidos nas 4 abas fixas da navegação mobile e por
 * isso aparecem agrupados na aba "Mais" (src/pages/more/More.tsx).
 */
export const mobileMoreNavItems: NavItem[] = mainNavItems.filter(
  (item) => item.path !== '/dashboard' && item.path !== '/visits' && item.path !== '/clients',
);
