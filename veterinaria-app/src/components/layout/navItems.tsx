import type { ComponentType } from 'react';

import HomeIcon from '@mui/icons-material/HomeOutlined';
import EventNoteIcon from '@mui/icons-material/EventNoteOutlined';
import PetsIcon from '@mui/icons-material/PetsOutlined';
import PeopleIcon from '@mui/icons-material/PeopleOutlined';
import ReceiptLongIcon from '@mui/icons-material/ReceiptLongOutlined';
import ScienceIcon from '@mui/icons-material/ScienceOutlined';
import MonitorHeartIcon from '@mui/icons-material/MonitorHeartOutlined';
import InventoryIcon from '@mui/icons-material/InventoryOutlined';
import LocalOfferIcon from '@mui/icons-material/LocalOfferOutlined';
import AccountBalanceIcon from '@mui/icons-material/AccountBalanceOutlined';
import AssessmentIcon from '@mui/icons-material/AssessmentOutlined';
import GroupIcon from '@mui/icons-material/GroupOutlined';
import SettingsIcon from '@mui/icons-material/SettingsOutlined';

export interface NavItem {
  label: string;
  path: string;
  Icon: ComponentType<{ fontSize?: 'small' | 'medium' | 'large' | 'inherit' }>;
}

/** Itens de navegação principal, usados na sidebar desktop e no menu mobile. */
export const mainNavItems: NavItem[] = [
  { label: 'Início', path: '/dashboard', Icon: HomeIcon },
  { label: 'Visitas', path: '/visits', Icon: EventNoteIcon },
  { label: 'Clientes', path: '/clients', Icon: PeopleIcon },
  { label: 'Animais', path: '/animals', Icon: PetsIcon },
  { label: 'Receitas', path: '/prescriptions', Icon: ReceiptLongIcon },
  { label: 'Exames de compra', path: '/purchase-exams', Icon: ScienceIcon },
  { label: 'Avaliação clínica', path: '/clinical-evaluations', Icon: MonitorHeartIcon },
];

/** Itens exclusivos de administrador, usados na sidebar desktop e no menu mobile. */
export const adminNavItems: NavItem[] = [
  { label: 'Estoque', path: '/admin/inventory', Icon: InventoryIcon },
  { label: 'Serviços', path: '/admin/service-catalog', Icon: LocalOfferIcon },
  { label: 'Financeiro', path: '/admin/financial', Icon: AccountBalanceIcon },
  { label: 'Relatórios', path: '/admin/reports', Icon: AssessmentIcon },
  { label: 'Usuários', path: '/admin/users', Icon: GroupIcon },
  { label: 'Configurações', path: '/admin/settings', Icon: SettingsIcon },
];

/**
 * Itens que ficam escondidos nas 4 abas fixas da navegação mobile e por
 * isso aparecem agrupados na aba "Mais" (src/pages/more/More.tsx).
 */
export const mobileMoreNavItems: NavItem[] = mainNavItems.filter(
  (item) => item.path !== '/dashboard' && item.path !== '/visits' && item.path !== '/clients',
);

/** Largura do menu lateral do desktop (DesktopSidebar/AppLayout). */
export const SIDEBAR_WIDTH = 248;

/** Margem do menu lateral flutuante (desktop) ate as bordas da tela. */
export const SIDEBAR_INSET = 12;
