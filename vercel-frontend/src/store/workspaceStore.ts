import { create } from 'zustand'

export type TabType = 
  | 'dashboard' 
  | 'ledgers' 
  | 'vouchers' 
  | 'billing' 
  | 'inventory' 
  | 'ocr' 
  | 'ai_assistant' 
  | 'predictions' 
  | 'simulations' 
  | 'workflows' 
  | 'audit'
  | 'help'
  | 'reports'
  | 'glossary'

interface Tab {
  id: TabType
  title: string
}

interface WorkspaceState {
  activeTab: TabType
  previousTab: TabType | null
  openTabs: Tab[]
  activeCompanyId: number
  activeCompanyName: string
  isCommandPaletteOpen: boolean
  isCompanySelectorOpen: boolean
  isFinancialYearOpen: boolean
  isCompanyInfoOpen: boolean
  isCalculatorOpen: boolean
  isStockTransferOpen: boolean
  isMiscChargesOpen: boolean
  activeFinancialYear: string
  activeReport: string
  parkedCarts: any[]
  miscCharges: { discount: number; tax: number }
  selectedVoucherType: string
  
  setActiveTab: (tabId: TabType) => void
  openTab: (tabId: TabType, title: string) => void
  closeTab: (tabId: TabType) => void
  setCompany: (id: number, name: string) => void
  toggleCommandPalette: (open?: boolean) => void
  toggleCompanySelector: (open?: boolean) => void
  toggleFinancialYear: (open?: boolean) => void
  toggleCompanyInfo: (open?: boolean) => void
  toggleCalculator: (open?: boolean) => void
  toggleStockTransfer: (open?: boolean) => void
  toggleMiscCharges: (open?: boolean) => void
  setFinancialYear: (fy: string) => void
  setActiveReport: (report: string) => void
  parkCart: (cart: any[]) => void
  clearParkedCarts: () => void
  setMiscCharges: (charges: { discount: number; tax: number }) => void
  setSelectedVoucherType: (type: string) => void
}

export const useWorkspaceStore = create<WorkspaceState>((set) => ({
  activeTab: 'dashboard',
  previousTab: null,
  openTabs: [{ id: 'dashboard', title: 'Dashboard' }],
  activeCompanyId: 1,
  activeCompanyName: "SmartERP X Enterprise Solutions Ltd",
  isCommandPaletteOpen: false,
  isCompanySelectorOpen: false,
  isFinancialYearOpen: false,
  isCompanyInfoOpen: false,
  isCalculatorOpen: false,
  isStockTransferOpen: false,
  isMiscChargesOpen: false,
  activeFinancialYear: "FY 2026-27",
  activeReport: "balance_sheet",
  parkedCarts: [],
  miscCharges: { discount: 0, tax: 0 },
  selectedVoucherType: "Payment",

  setActiveTab: (tabId) => set((state) => ({ 
    previousTab: state.activeTab !== tabId ? state.activeTab : state.previousTab,
    activeTab: tabId 
  })),
  
  openTab: (tabId, title) => set((state) => {
    // If tab is already open, just focus it
    if (state.openTabs.some(t => t.id === tabId)) {
      return { 
        previousTab: state.activeTab !== tabId ? state.activeTab : state.previousTab,
        activeTab: tabId 
      }
    }
    return {
      openTabs: [...state.openTabs, { id: tabId, title }],
      previousTab: state.activeTab !== tabId ? state.activeTab : state.previousTab,
      activeTab: tabId
    }
  }),

  closeTab: (tabId) => set((state) => {
    // Never close dashboard
    if (tabId === 'dashboard') return {}
    
    const newTabs = state.openTabs.filter(t => t.id !== tabId)
    let newActive = state.activeTab
    
    if (state.activeTab === tabId) {
      newActive = newTabs[newTabs.length - 1]?.id || 'dashboard'
    }
    
    return {
      openTabs: newTabs,
      activeTab: newActive
    }
  }),

  setCompany: (id, name) => set({ activeCompanyId: id, activeCompanyName: name }),
  toggleCommandPalette: (open) => set((state) => ({ 
    isCommandPaletteOpen: open !== undefined ? open : !state.isCommandPaletteOpen 
  })),
  toggleCompanySelector: (open) => set((state) => ({ 
    isCompanySelectorOpen: open !== undefined ? open : !state.isCompanySelectorOpen 
  })),
  toggleFinancialYear: (open) => set((state) => ({ 
    isFinancialYearOpen: open !== undefined ? open : !state.isFinancialYearOpen 
  })),
  toggleCompanyInfo: (open) => set((state) => ({ 
    isCompanyInfoOpen: open !== undefined ? open : !state.isCompanyInfoOpen 
  })),
  toggleCalculator: (open) => set((state) => ({ 
    isCalculatorOpen: open !== undefined ? open : !state.isCalculatorOpen 
  })),
  toggleStockTransfer: (open) => set((state) => ({ 
    isStockTransferOpen: open !== undefined ? open : !state.isStockTransferOpen 
  })),
  toggleMiscCharges: (open) => set((state) => ({ 
    isMiscChargesOpen: open !== undefined ? open : !state.isMiscChargesOpen 
  })),
  setFinancialYear: (fy) => set({ activeFinancialYear: fy }),
  setActiveReport: (report) => set({ activeReport: report }),
  parkCart: (cart) => set((state) => ({ parkedCarts: [...state.parkedCarts, cart] })),
  clearParkedCarts: () => set({ parkedCarts: [] }),
  setMiscCharges: (charges) => set({ miscCharges: charges }),
  setSelectedVoucherType: (type) => set({ selectedVoucherType: type })
}))
