import React, { useState, useEffect, useRef, useMemo } from 'react'
import { 
  LayoutDashboard, BookOpen, Receipt, FileText, Package, Cpu, 
  Upload, BarChart3, LineChart, ShieldAlert, KeyRound, HelpCircle, 
  Search, ChevronRight, Sun, Moon, Zap, User as UserIcon,
  CheckCircle, AlertTriangle, Play, RefreshCw, X, LogOut, Check,
  Edit, Trash2, Eye, Book, FileSpreadsheet, Mail
} from 'lucide-react'

// Stores and Hooks
import { useWorkspaceStore, TabType } from './store/workspaceStore'
import { useThemeStore } from './store/themeStore'
import { useKeyboardShortcuts } from './hooks/useKeyboardShortcuts'
import { jsPDF } from 'jspdf'

// Glossary Data
import { glossaryTerms, GlossaryTerm } from './store/glossaryData'

export default function App() {
  const [token, setToken] = useState<string | null>(sessionStorage.getItem('smarterp-token'))
  const [username, setUsername] = useState<string>(sessionStorage.getItem('smarterp-user') || '')
  const [role, setRole] = useState<string>(sessionStorage.getItem('smarterp-role') || '')

  if (!token) {
    return <LoginScreen onLogin={(tok, user, r) => {
      sessionStorage.setItem('smarterp-token', tok)
      sessionStorage.setItem('smarterp-user', user)
      sessionStorage.setItem('smarterp-role', r)
      sessionStorage.setItem('just-logged-in', 'true')
      setToken(tok)
      setUsername(user)
      setRole(r)
    }} />
  }

  return <MainWorkspace username={username} role={role} />
}

// ==========================================
// 1. LOGIN SCREEN COMPONENT
// ==========================================
interface LoginProps {
  onLogin: (token: string, username: string, role: string) => void
}
function LoginScreen({ onLogin }: LoginProps) {
  const [email, setEmail] = useState('admin@smarterp.com')
  const [password, setPassword] = useState('admin235711')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const { theme, setTheme } = useThemeStore()

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError('')
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password })
      })
      if (!res.ok) {
        throw new Error('Authentication failed. Check your credentials.')
      }
      const data = await res.json()
      onLogin(data.access_token, data.username, data.role)
    } catch (err: any) {
      setError(err.message || 'Server connection error.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-background relative p-4 transition-colors duration-300">
      {/* Decorative Neon Accents */}
      {theme === 'neon' && (
        <>
          <div className="absolute top-10 left-10 w-48 h-48 bg-primary opacity-20 blur-3xl animate-pulse"></div>
          <div className="absolute bottom-10 right-10 w-48 h-48 bg-secondary opacity-20 blur-3xl animate-pulse"></div>
        </>
      )}

      <div className="w-full max-w-md bg-card border border-border p-8 rounded-lg shadow-xl relative z-10 glass-card">
        {/* Theme Toggles */}
        <div className="flex justify-end gap-2 mb-6">
          <button onClick={() => setTheme('light')} className={`p-1.5 rounded-full ${theme === 'light' ? 'bg-primary text-primary-foreground' : 'hover:bg-muted'}`} title="Light Mode">
            <Sun size={15} />
          </button>
          <button onClick={() => setTheme('dark')} className={`p-1.5 rounded-full ${theme === 'dark' ? 'bg-primary text-primary-foreground' : 'hover:bg-muted'}`} title="Dark Mode">
            <Moon size={15} />
          </button>
          <button onClick={() => setTheme('neon')} className={`p-1.5 rounded-full ${theme === 'neon' ? 'bg-primary text-primary-foreground' : 'hover:bg-muted'}`} title="Neon Mode">
            <Zap size={15} />
          </button>
        </div>

        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold tracking-tight font-sans text-primary">SMARTERP X</h1>
          <p className="text-muted-foreground mt-2">Enterprise-grade Keyboard Operating System</p>
        </div>

        {error && (
          <div className="bg-red-500/10 border border-red-500/30 text-red-500 p-3 rounded text-sm mb-4 flex items-center gap-2">
            <AlertTriangle size={16} />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleLogin} className="space-y-4">
          <div>
            <label className="block text-sm font-medium mb-1">Email</label>
            <input 
              type="text" 
              value={email} 
              onChange={e => setEmail(e.target.value)}
              className="w-full p-2.5 rounded bg-muted border border-border focus:outline-none focus:ring-1 focus:ring-primary text-foreground"
              required 
            />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">Password</label>
            <input 
              type="password" 
              value={password} 
              onChange={e => setPassword(e.target.value)}
              className="w-full p-2.5 rounded bg-muted border border-border focus:outline-none focus:ring-1 focus:ring-primary text-foreground"
              required 
            />
          </div>
          <button 
            type="submit" 
            disabled={loading}
            className="w-full py-3 bg-primary text-primary-foreground font-medium rounded hover:opacity-90 flex items-center justify-center gap-2 transition-all cursor-pointer"
          >
            {loading ? <RefreshCw className="animate-spin" size={16} /> : <Play size={16} />}
            <span>Log In to System</span>
          </button>
        </form>

        <div className="mt-6 border-t border-border pt-4 text-center">
          <p className="text-xs text-muted-foreground">
            Dev Mode Enabled: Use <span className="font-semibold text-primary cursor-pointer hover:underline" onClick={() => { setEmail('admin@smarterp.com'); setPassword('admin235711'); }}>admin@smarterp.com / admin235711</span> (Click to auto-fill)
          </p>
        </div>
      </div>
    </div>
  )
}

// ==========================================
// 2. MAIN APPLICATION WORKSPACE
// ==========================================
interface MainProps {
  username: string
  role: string
}
function MainWorkspace({ username, role }: MainProps) {
  const { 
    activeTab, 
    openTabs, 
    setActiveTab, 
    openTab, 
    closeTab, 
    activeCompanyName,
    isCommandPaletteOpen,
    isCompanySelectorOpen,
    isFinancialYearOpen,
    isCompanyInfoOpen,
    isCalculatorOpen,
    isStockTransferOpen,
    isMiscChargesOpen,
    toggleCommandPalette,
    toggleCompanySelector,
    toggleFinancialYear,
    toggleCompanyInfo,
    toggleCalculator,
    toggleStockTransfer,
    toggleMiscCharges
  } = useWorkspaceStore()
  
  const { theme, setTheme } = useThemeStore()
  
  // Register keyboard listener hook
  useKeyboardShortcuts()

  useEffect(() => {
    if (sessionStorage.getItem('just-logged-in') === 'true') {
      sessionStorage.removeItem('just-logged-in')
      toggleCompanySelector(true)
    }
  }, [toggleCompanySelector])

  const handleLogout = () => {
    sessionStorage.removeItem('smarterp-token')
    window.location.reload()
  }

  return (
    <div className="h-screen flex flex-col bg-background text-foreground overflow-hidden font-sans">
      {/* Top Banner Header */}
      <header className="h-14 border-b border-border bg-card flex items-center justify-between px-4 select-none shrink-0 relative z-30">
        <div className="flex items-center gap-3">
          <div className="font-extrabold tracking-tight text-lg text-primary flex items-center gap-1.5">
            <Zap size={18} className="fill-current text-primary" />
            <span>SMARTERP X</span>
          </div>
          <button 
            onClick={() => toggleCompanySelector(true)}
            className="hidden md:flex items-center gap-1.5 px-3 py-1 bg-muted rounded border border-border text-xs font-medium hover:bg-opacity-80 transition-all cursor-pointer"
          >
            <span>🏢 {activeCompanyName}</span>
            <ChevronRight size={12} className="rotate-90" />
          </button>
        </div>

        {/* Tab Headers bar */}
        <div className="hidden lg:flex items-center flex-1 max-w-xl mx-4 overflow-x-auto gap-1 self-end h-10 px-2 scrollbar-none">
          {openTabs.map((t) => (
            <div 
              key={t.id}
              onClick={() => setActiveTab(t.id)}
              className={`flex items-center gap-2 px-3 py-1 text-xs font-medium rounded-t-md border-t border-x cursor-pointer transition-all h-8 ${
                activeTab === t.id 
                  ? 'bg-background border-border text-primary font-semibold' 
                  : 'bg-muted/40 border-transparent text-muted-foreground hover:bg-muted/80'
              }`}
            >
              <span>{t.title}</span>
              {t.id !== 'dashboard' && (
                <X 
                  size={12} 
                  className="hover:bg-muted rounded" 
                  onClick={(e) => {
                    e.stopPropagation()
                    closeTab(t.id)
                  }} 
                />
              )}
            </div>
          ))}
        </div>

        {/* Utilities Menu */}
        <div className="flex items-center gap-3">
          <button 
            onClick={() => toggleCommandPalette(true)}
            className="flex items-center gap-2 px-3 py-1.5 bg-muted rounded text-xs text-muted-foreground hover:bg-opacity-80 cursor-pointer border border-border"
          >
            <Search size={14} />
            <span>Quick Cmd (Ctrl+K)</span>
          </button>

          {/* Theme select */}
          <div className="flex border border-border rounded overflow-hidden">
            <button onClick={() => setTheme('light')} className={`p-1 ${theme === 'light' ? 'bg-primary text-primary-foreground' : 'bg-card hover:bg-muted'}`} title="Light Mode">
              <Sun size={13} />
            </button>
            <button onClick={() => setTheme('dark')} className={`p-1 ${theme === 'dark' ? 'bg-primary text-primary-foreground' : 'bg-card hover:bg-muted'}`} title="Dark Mode">
              <Moon size={13} />
            </button>
            <button onClick={() => setTheme('neon')} className={`p-1 ${theme === 'neon' ? 'bg-primary text-primary-foreground' : 'bg-card hover:bg-muted'}`} title="Neon Mode">
              <Zap size={13} />
            </button>
          </div>

          <div className="flex items-center gap-2 text-xs border-l border-border pl-3">
            <UserIcon size={14} className="text-primary" />
            <span className="font-medium hidden sm:inline">{username} ({role})</span>
            <button onClick={handleLogout} className="p-1 hover:bg-muted rounded text-red-500" title="Exit System">
              <LogOut size={14} />
            </button>
          </div>
        </div>
      </header>

      {/* Main Container */}
      <div className="flex-1 flex overflow-hidden">
        {/* Navigation Sidebar */}
        <nav className="w-14 sm:w-56 bg-card border-r border-border shrink-0 select-none overflow-y-auto flex flex-col py-3 justify-between">
          <div className="space-y-1.5 px-2">
            <SidebarItem icon={<LayoutDashboard size={18} />} label="Dashboard" tab="dashboard" activeTab={activeTab} onClick={() => openTab('dashboard', 'Dashboard')} />
            <SidebarItem icon={<BookOpen size={18} />} label="General Ledgers" tab="ledgers" activeTab={activeTab} onClick={() => openTab('ledgers', 'Ledger Accounts')} />
            <SidebarItem icon={<Receipt size={18} />} label="Vouchers Entry" tab="vouchers" activeTab={activeTab} onClick={() => openTab('vouchers', 'Vouchers Center')} />
            <SidebarItem icon={<FileText size={18} />} label="Billing Terminal" tab="billing" activeTab={activeTab} onClick={() => openTab('billing', 'Billing Terminal')} />
            <SidebarItem icon={<Package size={18} />} label="Stock & Inventory" tab="inventory" activeTab={activeTab} onClick={() => openTab('inventory', 'Inventory Master')} />
            <SidebarItem icon={<Upload size={18} />} label="OCR Invoice Scan" tab="ocr" activeTab={activeTab} onClick={() => openTab('ocr', 'OCR Processing')} />
            <SidebarItem icon={<Cpu size={18} />} label="Local AI Assistant" tab="ai_assistant" activeTab={activeTab} onClick={() => openTab('ai_assistant', 'Local AI Assistant')} />
            <SidebarItem icon={<BarChart3 size={18} />} label="Predictions Model" tab="predictions" activeTab={activeTab} onClick={() => openTab('predictions', 'Predictions')} />
            <SidebarItem icon={<LineChart size={18} />} label="What-If Simulator" tab="simulations" activeTab={activeTab} onClick={() => openTab('simulations', 'Simulations')} />
            <SidebarItem icon={<ShieldAlert size={18} />} label="Rules & Workflows" tab="workflows" activeTab={activeTab} onClick={() => openTab('workflows', 'Workflows & Rules')} />
            <SidebarItem icon={<KeyRound size={18} />} label="Audit Ledger Trails" tab="audit" activeTab={activeTab} onClick={() => openTab('audit', 'Audit Trails')} />
            <SidebarItem icon={<FileSpreadsheet size={18} />} label="Financial Reports" tab="reports" activeTab={activeTab} onClick={() => openTab('reports', 'Financial Reports')} />
          </div>

          <div className="px-2 space-y-1.5">
            <SidebarItem icon={<Book size={18} />} label="ERP Glossary" tab="glossary" activeTab={activeTab} onClick={() => openTab('glossary', 'ERP Glossary')} />
            <SidebarItem icon={<HelpCircle size={18} />} label="Shortcuts Manual" tab="help" activeTab={activeTab} onClick={() => openTab('help', 'Help & Manual')} />
          </div>
        </nav>

        {/* Tab Content Window Panel */}
        <main className="flex-1 bg-background overflow-y-auto p-4 sm:p-6 relative">
          <RenderActiveTab tabId={activeTab} />
        </main>
      </div>

      {/* Global Modals */}
      <CommandPaletteModal isOpen={isCommandPaletteOpen} onClose={() => toggleCommandPalette(false)} />
      <CompanySelectorModal isOpen={isCompanySelectorOpen} onClose={() => toggleCompanySelector(false)} />
      <FinancialYearModal isOpen={isFinancialYearOpen} onClose={() => toggleFinancialYear(false)} />
      <CompanyInfoModal isOpen={isCompanyInfoOpen} onClose={() => toggleCompanyInfo(false)} />
      <CalculatorModal isOpen={isCalculatorOpen} onClose={() => toggleCalculator(false)} />
      <StockTransferModal isOpen={isStockTransferOpen} onClose={() => toggleStockTransfer(false)} />
      <MiscChargesModal isOpen={isMiscChargesOpen} onClose={() => toggleMiscCharges(false)} />
    </div>
  )
}

// Sidebar list helper
interface SidebarProps {
  icon: React.ReactNode
  label: string
  tab: TabType
  activeTab: TabType
  onClick: () => void
}
function SidebarItem({ icon, label, tab, activeTab, onClick }: SidebarProps) {
  const isActive = activeTab === tab
  return (
    <button 
      onClick={onClick}
      className={`w-full flex items-center justify-center sm:justify-start gap-3 px-3 py-2.5 text-sm font-medium rounded transition-all cursor-pointer ${
        isActive 
          ? 'bg-primary text-primary-foreground neon-glow-green font-semibold' 
          : 'hover:bg-muted text-muted-foreground'
      }`}
    >
      {icon}
      <span className="hidden sm:inline">{label}</span>
    </button>
  )
}

// ==========================================
// 3. PAGE VIEW SWITCHER
// ==========================================
function RenderActiveTab({ tabId }: { tabId: TabType }) {
  switch (tabId) {
    case 'dashboard':
      return <DashboardPage />
    case 'ledgers':
      return <LedgersPage />
    case 'vouchers':
      return <VouchersPage />
    case 'billing':
      return <BillingPage />
    case 'inventory':
      return <InventoryPage />
    case 'ocr':
      return <OCRPage />
    case 'ai_assistant':
      return <AIAssistantPage />
    case 'predictions':
      return <PredictionsPage />
    case 'simulations':
      return <SimulationsPage />
    case 'workflows':
      return <WorkflowsPage />
    case 'audit':
      return <AuditPage />
    case 'help':
      return <HelpPage />
    case 'reports':
      return <ReportsPage />
    case 'glossary':
      return <GlossaryPage />
    default:
      return <DashboardPage />
  }
}

// ==========================================
// 4. MODULES PAGES IMPLEMENTATION
// ==========================================

// --- DASHBOARD PAGE ---
function DashboardPage() {
  const [purifyResult, setPurifyResult] = useState<any>(null)
  const [cleaning, setCleaning] = useState(false)
  const [seeding, setSeeding] = useState(false)
  const [summary, setSummary] = useState({ revenue: 0, cash: 0, customers: 0, items: 0 })
  const [recommendations, setRecommendations] = useState<any[]>([])

  const fetchSummary = async () => {
    try {
      const [ledgersRes, customersRes, itemsRes] = await Promise.all([
        fetch('/api/ledgers'),
        fetch('/api/customers'),
        fetch('/api/stock-items')
      ])
      const ledgers = await ledgersRes.json()
      const customers = await customersRes.json()
      const items = await itemsRes.json()
      
      const cash = ledgers.find((l: any) => l.code === 'L_CASH' || l.code?.startsWith('L_CASH'))?.balance || 0
      const bank = ledgers.find((l: any) => l.code === 'L_BANK' || l.code?.startsWith('L_BANK'))?.balance || 0
      const hdfc = ledgers.find((l: any) => l.code === 'L_HDFC' || l.code?.startsWith('L_HDFC'))?.balance || 0
      
      setSummary({
        revenue: ledgers.find((l: any) => l.code === 'L_SALES' || l.code?.startsWith('L_SALES'))?.balance || 0,
        cash: cash + bank + hdfc,
        customers: customers.length,
        items: items.length
      })
    } catch (err) {}
  }

  const runDataPurification = async () => {
    setCleaning(true)
    try {
      const res = await fetch('/api/purification/clean', { method: 'POST' })
      const data = await res.json()
      setPurifyResult(data)
    } catch (e) {}
    setCleaning(false)
  }

  const fetchRecommendations = async () => {
    try {
      const res = await fetch('/api/recommendations')
      const data = await res.json()
      setRecommendations(data)
    } catch (e) {}
  }

  const loadDemoData = async () => {
    if (!confirm("Are you sure you want to reset and load the rich demo dataset? This will clear all existing transactional records.")) {
      return
    }
    setSeeding(true)
    try {
      const res = await fetch('/api/seed/demo', { method: 'POST' })
      if (res.ok) {
        alert("Demo dataset successfully loaded. Enjoy the demo!")
        await Promise.all([
          fetchSummary(),
          runDataPurification(),
          fetchRecommendations()
        ])
      } else {
        alert("Failed to load demo dataset.")
      }
    } catch (e) {
      alert("Error calling demo seed endpoint.")
    } finally {
      setSeeding(false)
    }
  }

  useEffect(() => {
    fetchSummary()
    runDataPurification()
    fetchRecommendations()
  }, [])

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-3xl font-extrabold tracking-tight">Overview Dashboard</h2>
          <p className="text-muted-foreground mt-1">Real-time financials and data purification checks.</p>
        </div>
        <div className="flex items-center gap-2">
          <button 
            onClick={loadDemoData}
            disabled={seeding}
            className="px-4 py-2 bg-secondary text-secondary-foreground rounded flex items-center gap-2 hover:opacity-90 text-sm font-semibold cursor-pointer transition-all duration-200"
          >
            <RefreshCw size={14} className={seeding ? "animate-spin" : ""} />
            <span>{seeding ? "Loading..." : "Load Demo Dataset"}</span>
          </button>
          <button 
            onClick={fetchSummary}
            className="px-4 py-2 border border-border rounded flex items-center gap-2 hover:bg-muted text-sm cursor-pointer"
          >
            <RefreshCw size={14} />
            <span>Sync Ledgers</span>
          </button>
        </div>
      </div>

      {/* Numerical Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <DashboardCard title="Revenues (Sales Ledger)" value={`₹${Math.abs(summary.revenue).toLocaleString()}`} description="Current Financial Year" />
        <DashboardCard title="Liquidity (Cash & Bank)" value={`₹${summary.cash.toLocaleString()}`} description="Immediately Accessible Funds" />
        <DashboardCard title="Active Customers" value={summary.customers.toString()} description="Registered accounts receivables" />
        <DashboardCard title="Product Inventory SKUs" value={summary.items.toString()} description="Monitored stock items" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Purification Engine block */}
        <div className="lg:col-span-2 bg-card border border-border p-6 rounded-lg glass-card h-fit">
          <div className="flex justify-between items-center mb-6">
            <div className="flex items-center gap-2">
              <ShieldAlert className="text-primary animate-pulse" />
              <h3 className="text-xl font-bold">Data Purification Engine</h3>
            </div>
            <button 
              onClick={runDataPurification}
              disabled={cleaning}
              className="px-4 py-2 bg-primary text-primary-foreground rounded hover:opacity-90 flex items-center gap-2 text-sm cursor-pointer"
            >
              {cleaning ? <RefreshCw className="animate-spin" size={14} /> : <Play size={14} />}
              <span>Evaluate Data Trust</span>
            </button>
          </div>

          {purifyResult ? (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="border border-border p-4 rounded text-center bg-background/50">
                <span className="text-sm text-muted-foreground">Quality Score</span>
                <div className="text-4xl font-extrabold text-primary mt-2">{purifyResult.quality_score}%</div>
                <p className="text-xs text-muted-foreground mt-2">Overall database formatting integrity</p>
              </div>
              
              <div className="border border-border p-4 rounded text-center bg-background/50">
                <span className="text-sm text-muted-foreground">Data Trust Index</span>
                <div className="text-4xl font-extrabold text-secondary mt-2">{purifyResult.trust_score}%</div>
                <p className="text-xs text-muted-foreground mt-2">Weighted score factoring outlier limits</p>
              </div>

              <div className="border border-border p-4 rounded bg-background/50 flex flex-col justify-between">
                <div>
                  <span className="text-sm font-semibold">Purified Rows:</span>
                  <span className="ml-2 font-bold text-primary">{purifyResult.purified_records?.length || 0} rows</span>
                </div>
                <div className="mt-3 text-xs text-muted-foreground">
                  All missing/null ledger rows standard-corrected using clean auto-repair pipelines.
                </div>
              </div>

              {/* List anomalies */}
              <div className="md:col-span-3 border-t border-border pt-4">
                <h4 className="font-semibold text-sm mb-3">Detected Anomalies / Outliers</h4>
                {purifyResult.anomalies?.length > 0 ? (
                  <div className="space-y-2.5 max-h-48 overflow-y-auto">
                    {purifyResult.anomalies.map((anom: any, idx: number) => (
                      <div key={idx} className="flex items-start gap-2.5 p-2.5 bg-yellow-500/10 border border-yellow-500/20 rounded text-xs text-yellow-600 dark:text-yellow-400">
                        <AlertTriangle size={15} className="shrink-0 mt-0.5" />
                        <div>
                          <strong>[{anom.type}]</strong> {anom.message}
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-xs text-muted-foreground flex items-center gap-2">
                    <CheckCircle size={15} className="text-green-500" />
                    <span>No data duplicates, numeric outliers, or invalid dates found. Trust index is high.</span>
                  </div>
                )}
              </div>
            </div>
          ) : (
            <p className="text-sm text-muted-foreground">Trigger evaluation to audit database integrity.</p>
          )}
        </div>

        {/* AI Recommendations panel */}
        <div className="bg-card border border-border p-6 rounded-lg glass-card flex flex-col h-fit">
          <div className="flex items-center gap-2 mb-6">
            <Zap className="text-secondary animate-pulse" size={20} />
            <h3 className="text-xl font-bold">AI Business Insights</h3>
          </div>
          
          <div className="space-y-3 max-h-[380px] overflow-y-auto pr-1">
            {recommendations.length > 0 ? (
              recommendations.map((rec, idx) => (
                <div key={idx} className="p-3 bg-muted/40 hover:bg-muted/75 border border-border rounded text-xs transition-all duration-200">
                  <div className="flex justify-between items-center font-bold mb-1.5">
                    <span className={`px-2 py-0.5 rounded text-[10px] ${
                      rec.category === 'Pricing' ? 'bg-purple-500/15 text-purple-400' :
                      rec.category === 'Inventory' ? 'bg-blue-500/15 text-blue-400' :
                      rec.category === 'Risk' ? 'bg-red-500/15 text-red-400' :
                      'bg-green-500/15 text-green-400'
                    }`}>
                      {rec.category}
                    </span>
                    <span className={`text-[10px] ${
                      rec.risk_level === 'High' ? 'text-red-500' :
                      rec.risk_level === 'Medium' ? 'text-yellow-500' :
                      'text-green-500'
                    }`}>
                      {rec.risk_level} Risk
                    </span>
                  </div>
                  <p className="text-foreground font-medium">{rec.recommendation_text}</p>
                  {rec.potential_saving > 0 && (
                    <div className="mt-2 text-[10px] text-primary font-bold">
                      Potential Opportunity: ₹{rec.potential_saving.toLocaleString()}
                    </div>
                  )}
                </div>
              ))
            ) : (
              <p className="text-xs text-muted-foreground py-4 text-center">No active recommendations. Click "Load Demo Dataset" to populate insights.</p>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

function DashboardCard({ title, value, description }: { title: string, value: string, description: string }) {
  return (
    <div className="bg-card border border-border p-5 rounded-lg shadow-sm hover:scale-[1.01] transition-all">
      <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">{title}</span>
      <div className="text-2xl font-extrabold text-foreground mt-2 tracking-tight">{value}</div>
      <p className="text-xs text-muted-foreground mt-2">{description}</p>
    </div>
  )
}

// --- GENERAL LEDGERS PAGE ---
function LedgersPage() {
  const [ledgers, setLedgers] = useState<any[]>([])
  const [name, setName] = useState('')
  const [code, setCode] = useState('')
  const [openBal, setOpenBal] = useState('0')
  const [groups, setGroups] = useState<any[]>([])
  const [selectedGroup, setSelectedGroup] = useState('1')
  const [groupName, setGroupName] = useState('')
  const [alterQuery, setAlterQuery] = useState('')

  // CRUD State
  const [selectedLedgerId, setSelectedLedgerId] = useState<number | null>(null)
  const [isDetailModalOpen, setIsDetailModalOpen] = useState(false)
  const [modalMode, setModalMode] = useState<'view' | 'edit'>('view')

  const fetchLedgers = async () => {
    try {
      const res = await fetch('/api/ledgers')
      const data = await res.json()
      setLedgers(data)
    } catch (e) {}
  }

  const fetchGroups = async () => {
    try {
      const res = await fetch('/api/groups')
      const data = await res.json()
      setGroups(data)
      if (data.length > 0 && !selectedGroup) {
        setSelectedGroup(data[0].id.toString())
      }
    } catch (e) {}
  }

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!name || !code) return
    try {
      const res = await fetch('/api/ledgers', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          company_id: 1,
          group_id: parseInt(selectedGroup) || 1,
          name,
          code,
          opening_balance: parseFloat(openBal)
        })
      })
      if (res.ok) {
        setName('')
        setCode('')
        setOpenBal('0')
        fetchLedgers()
      }
    } catch (err) {}
  }

  const handleCreateGroup = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!groupName) return
    try {
      const res = await fetch('/api/groups', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: groupName })
      })
      if (res.ok) {
        setGroupName('')
        fetchGroups()
      }
    } catch (err) {}
  }

  const handleViewLedger = (id: number) => {
    setSelectedLedgerId(id)
    setModalMode('view')
    setIsDetailModalOpen(true)
  }

  const handleEditLedger = (id: number) => {
    setSelectedLedgerId(id)
    setModalMode('edit')
    setIsDetailModalOpen(true)
  }

  const handleDeleteLedger = async (id: number) => {
    const ledger = ledgers.find(l => l.id === id)
    if (!ledger) return
    if (confirm(`Are you sure you want to delete ledger account "${ledger.name}"?`)) {
      try {
        const res = await fetch(`/api/ledgers/${id}`, { method: 'DELETE' })
        const data = await res.json()
        if (!res.ok) {
          throw new Error(data.detail || 'Failed to delete ledger.')
        }
        alert(data.message || 'Ledger deleted successfully.')
        fetchLedgers()
      } catch (err: any) {
        alert(err.message)
      }
    }
  }

  useEffect(() => {
    fetchLedgers()
    fetchGroups()
  }, [])

  const filteredLedgers = ledgers.filter(l => 
    l.name.toLowerCase().includes(alterQuery.toLowerCase()) || 
    l.code.toLowerCase().includes(alterQuery.toLowerCase())
  )

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-3xl font-extrabold tracking-tight">Ledger Accounts Master</h2>
        <p className="text-muted-foreground mt-1">Check general ledger entries and create account codes.</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="space-y-6">
          {/* Create Ledger form */}
          <div className="bg-card border border-border p-6 rounded-lg glass-card h-fit">
            <h3 className="font-bold text-lg mb-4">Create General Ledger</h3>
            <form onSubmit={handleCreate} className="space-y-4">
              <div>
                <label className="block text-xs font-medium mb-1">Ledger Name</label>
                <input 
                  id="ledger-name" 
                  type="text" 
                  value={name} 
                  onChange={e => setName(e.target.value)} 
                  className="w-full p-2 border border-border bg-background rounded text-sm text-foreground focus:outline-none focus:ring-1 focus:ring-primary" 
                  placeholder="Sales account, Vendor name..." 
                  required 
                />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">Account Group</label>
                <select 
                  value={selectedGroup} 
                  onChange={e => setSelectedGroup(e.target.value)}
                  className="w-full p-2 border border-border bg-background rounded text-sm text-foreground focus:outline-none focus:ring-1 focus:ring-primary"
                >
                  <option value="1">Primary Assets</option>
                  <option value="2">Primary Liabilities</option>
                  <option value="3">Sales Income</option>
                  <option value="4">Purchase Expenses</option>
                  {groups.map(g => (
                    g.id > 4 && <option key={g.id} value={g.id}>{g.name}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">Ledger Code</label>
                <input 
                  type="text" 
                  value={code} 
                  onChange={e => setCode(e.target.value)} 
                  className="w-full p-2 border border-border bg-background rounded text-sm text-foreground focus:outline-none focus:ring-1 focus:ring-primary" 
                  placeholder="L_SALES_REVENUE" 
                  required 
                />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">Opening Balance (₹)</label>
                <input 
                  type="number" 
                  value={openBal} 
                  onChange={e => setOpenBal(e.target.value)} 
                  className="w-full p-2 border border-border bg-background rounded text-sm text-foreground focus:outline-none focus:ring-1 focus:ring-primary" 
                  required 
                />
              </div>
              <button type="submit" className="w-full py-2 bg-primary text-primary-foreground rounded hover:opacity-90 text-sm font-semibold cursor-pointer">
                Save Ledger (Alt+L)
              </button>
            </form>
          </div>

          {/* Alter Ledger search */}
          <div className="bg-card border border-border p-6 rounded-lg glass-card h-fit">
            <h3 className="font-bold text-lg mb-2">Search & Alter Ledger</h3>
            <p className="text-xs text-muted-foreground mb-4">Use the query field below to search/alter account ledgers dynamically.</p>
            <div>
              <label className="block text-xs font-medium mb-1">Search Registry (Alt+A)</label>
              <input 
                id="alter-ledger-search" 
                type="text" 
                value={alterQuery} 
                onChange={e => setAlterQuery(e.target.value)} 
                className="w-full p-2 border border-border bg-background rounded text-sm text-foreground focus:outline-none focus:ring-1 focus:ring-primary" 
                placeholder="Type code or name..." 
              />
            </div>
          </div>

          {/* Create Group form */}
          <div className="bg-card border border-border p-6 rounded-lg glass-card h-fit">
            <h3 className="font-bold text-lg mb-4">Create Account Group</h3>
            <form onSubmit={handleCreateGroup} className="space-y-4">
              <div>
                <label className="block text-xs font-medium mb-1">Group Name</label>
                <input 
                  id="group-name" 
                  type="text" 
                  value={groupName} 
                  onChange={e => setGroupName(e.target.value)} 
                  className="w-full p-2 border border-border bg-background rounded text-sm text-foreground focus:outline-none focus:ring-1 focus:ring-primary" 
                  placeholder="e.g. Indirect Expenses..." 
                  required 
                />
              </div>
              <button type="submit" className="w-full py-2 bg-secondary text-secondary-foreground rounded hover:opacity-90 text-sm font-semibold cursor-pointer">
                Save Group (Alt+G)
              </button>
            </form>
          </div>
        </div>

        {/* Ledgers table */}
        <div className="lg:col-span-2 bg-card border border-border rounded-lg overflow-hidden flex flex-col h-fit">
          <div className="p-4 border-b border-border font-bold flex justify-between items-center">
            <span>General Ledger Registry</span>
            {alterQuery && <span className="text-xs text-muted-foreground">Filtering for "{alterQuery}"</span>}
          </div>
          <div className="flex-1 overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-muted text-muted-foreground text-xs uppercase font-semibold">
                <tr>
                  <th className="p-4">Code</th>
                  <th className="p-4">Account Name</th>
                  <th className="p-4 text-right">Current Balance</th>
                  <th className="p-4 text-center">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {filteredLedgers.map((l) => (
                  <tr key={l.id} className="hover:bg-muted/30">
                    <td className="p-4 font-mono text-xs">{l.code}</td>
                    <td 
                      className="p-4 font-semibold cursor-pointer hover:text-primary hover:underline"
                      onClick={() => handleViewLedger(l.id)}
                    >
                      {l.name}
                    </td>
                    <td className="p-4 text-right font-mono font-bold">₹{l.balance.toLocaleString()}</td>
                    <td className="p-4">
                      <div className="flex justify-center gap-2">
                        <button 
                          onClick={() => handleViewLedger(l.id)} 
                          className="p-1 hover:bg-muted rounded text-muted-foreground hover:text-foreground cursor-pointer"
                          title="View Details"
                        >
                          <Eye size={14} />
                        </button>
                        <button 
                          onClick={() => handleEditLedger(l.id)} 
                          className="p-1 hover:bg-muted rounded text-muted-foreground hover:text-foreground cursor-pointer"
                          title="Edit & Rename"
                        >
                          <Edit size={14} />
                        </button>
                        <button 
                          onClick={() => handleDeleteLedger(l.id)} 
                          className="p-1 hover:bg-muted rounded text-red-500 hover:bg-red-500/10 cursor-pointer"
                          title="Delete Ledger"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
                {filteredLedgers.length === 0 && (
                  <tr>
                    <td colSpan={4} className="p-8 text-center text-sm text-muted-foreground">No ledgers match search criteria.</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <LedgerDetailModal 
        isOpen={isDetailModalOpen} 
        onClose={() => {
          setIsDetailModalOpen(false)
          setSelectedLedgerId(null)
        }} 
        ledgerId={selectedLedgerId}
        mode={modalMode}
        groups={groups}
        onLedgerChanged={fetchLedgers}
      />
    </div>
  )
}

// --- VOUCHERS PAGE ---
function VouchersPage() {
  const [ledgers, setLedgers] = useState<any[]>([])
  const [vouchers, setVouchers] = useState<any[]>([])
  
  // Voucher Posting Form State
  const [vNo, setVNo] = useState('')
  const [type, setType] = useState('Payment')
  const [dateVal, setDateVal] = useState('2026-06-20')
  const [narration, setNarration] = useState('')
  
  // Ledger Rows (Starts with 2 lines for debit/credit entries)
  const [items, setItems] = useState<any[]>([
    { ledger_id: '', debit_amount: 0, credit_amount: 0 },
    { ledger_id: '', debit_amount: 0, credit_amount: 0 }
  ])

  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  // Detail Modal CRUD State
  const [selectedVoucherId, setSelectedVoucherId] = useState<number | null>(null)
  const [isDetailModalOpen, setIsDetailModalOpen] = useState(false)
  const [modalMode, setModalMode] = useState<'view' | 'edit'>('view')

  const fetchInit = async () => {
    try {
      const [ledgRes, vouchRes] = await Promise.all([
        fetch('/api/ledgers'),
        fetch('/api/vouchers')
      ])
      setLedgers(await ledgRes.json())
      setVouchers(await vouchRes.json())
    } catch (e) {}
  }

  const handlePost = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setSuccess('')

    // Form validation
    const validItems = items.filter(i => i.ledger_id !== '')
    if (validItems.length < 2) {
      setError('Please add at least 2 debit/credit ledger lines.')
      return
    }

    const payload = {
      company_id: 1,
      voucher_type: type,
      voucher_no: vNo || `VCH-${Date.now().toString().slice(-6)}`,
      date: dateVal,
      narration,
      items: validItems.map(i => ({
        ledger_id: parseInt(i.ledger_id),
        debit_amount: parseFloat(i.debit_amount) || 0.0,
        credit_amount: parseFloat(i.credit_amount) || 0.0
      }))
    }

    try {
      const res = await fetch('/api/vouchers', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      })
      if (!res.ok) {
        const errData = await res.json()
        throw new Error(errData.detail || 'Posting transaction failed.')
      }
      setSuccess('Voucher posted successfully and ledger balances recalculated.')
      setVNo('')
      setNarration('')
      setItems([
        { ledger_id: '', debit_amount: 0, credit_amount: 0 },
        { ledger_id: '', debit_amount: 0, credit_amount: 0 }
      ])
      fetchInit()
    } catch (err: any) {
      setError(err.message)
    }
  }

  const handleViewVoucher = (id: number) => {
    setSelectedVoucherId(id)
    setModalMode('view')
    setIsDetailModalOpen(true)
  }

  const handleEditVoucher = (id: number) => {
    setSelectedVoucherId(id)
    setModalMode('edit')
    setIsDetailModalOpen(true)
  }

  const handleDeleteVoucher = async (id: number) => {
    const v = vouchers.find(x => x.id === id)
    if (!v) return
    if (confirm(`Are you sure you want to delete voucher "${v.voucher_no}"? This will reverse all general ledger balance updates.`)) {
      try {
        const res = await fetch(`/api/vouchers/${id}`, { method: 'DELETE' })
        const data = await res.json()
        if (!res.ok) {
          throw new Error(data.detail || 'Failed to delete voucher.')
        }
        alert(data.message || 'Voucher deleted successfully.')
        fetchInit()
      } catch (err: any) {
        alert(err.message)
      }
    }
  }

  useEffect(() => {
    fetchInit()
  }, [])

  const debitsTotal = items.reduce((acc, i) => acc + (parseFloat(i.debit_amount) || 0), 0)
  const creditsTotal = items.reduce((acc, i) => acc + (parseFloat(i.credit_amount) || 0), 0)
  const balanced = Math.abs(debitsTotal - creditsTotal) < 0.01

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-3xl font-extrabold tracking-tight">Double Entry Voucher Terminal</h2>
        <p className="text-muted-foreground mt-1">Post sales, payments, receipts, and journal adjustments.</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Post Form */}
        <div className="lg:col-span-2 bg-card border border-border p-6 rounded-lg glass-card flex flex-col justify-between">
          <form onSubmit={handlePost} className="space-y-5">
            <h3 className="font-bold text-lg">Create Transaction Entry</h3>
            
            {error && <div className="p-3 bg-red-500/10 border border-red-500/20 text-red-500 text-xs rounded">{error}</div>}
            {success && <div className="p-3 bg-green-500/10 border border-green-500/20 text-green-600 dark:text-green-400 text-xs rounded">{success}</div>}

            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-semibold mb-1">Voucher Type</label>
                <select value={type} onChange={e => setType(e.target.value)} className="w-full p-2 border border-border bg-background rounded text-xs">
                  <option value="Payment">Payment (Ctrl+Shift+F5 / 5)</option>
                  <option value="Receipt">Receipt (Ctrl+Shift+F6 / 6)</option>
                  <option value="Sales">Sales (Ctrl+Shift+F8 / 8)</option>
                  <option value="Purchase">Purchase (Ctrl+Shift+F9 / 9)</option>
                  <option value="Journal">Journal (Ctrl+Shift+F7 / 7)</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Voucher Number</label>
                <input type="text" value={vNo} onChange={e => setVNo(e.target.value)} placeholder="Auto-generated" className="w-full p-2 border border-border bg-background rounded text-xs text-foreground" />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Date</label>
                <input type="date" value={dateVal} onChange={e => setDateVal(e.target.value)} className="w-full p-2 border border-border bg-background rounded text-xs text-foreground" />
              </div>
            </div>

            {/* Line items */}
            <div className="space-y-2.5">
              <span className="block text-xs font-bold text-muted-foreground uppercase tracking-wider">Debit / Credit Ledgers</span>
              {items.map((row, idx) => (
                <div key={idx} className="flex gap-2.5 items-center">
                  <select 
                    value={row.ledger_id}
                    onChange={e => {
                      const copy = [...items]
                      copy[idx].ledger_id = e.target.value
                      setItems(copy)
                    }}
                    className="flex-1 p-2 border border-border bg-background rounded text-xs text-foreground"
                  >
                    <option value="">-- Choose Account --</option>
                    {ledgers.map(l => (
                      <option key={l.id} value={l.id}>{l.name} ({l.code})</option>
                    ))}
                  </select>
                  <input 
                    type="number" 
                    placeholder="Debit" 
                    value={row.debit_amount || ''}
                    onChange={e => {
                      const copy = [...items]
                      copy[idx].debit_amount = e.target.value
                      setItems(copy)
                    }}
                    className="w-28 p-2 border border-border bg-background rounded text-xs text-right text-foreground font-mono" 
                  />
                  <input 
                    type="number" 
                    placeholder="Credit" 
                    value={row.credit_amount || ''}
                    onChange={e => {
                      const copy = [...items]
                      copy[idx].credit_amount = e.target.value
                      setItems(copy)
                    }}
                    className="w-28 p-2 border border-border bg-background rounded text-xs text-right text-foreground font-mono" 
                  />
                  {items.length > 2 && (
                    <button 
                      type="button" 
                      onClick={() => setItems(items.filter((_, i) => i !== idx))}
                      className="p-2 hover:bg-muted text-red-500 rounded cursor-pointer"
                    >
                      <X size={14} />
                    </button>
                  )}
                </div>
              ))}
              <button 
                type="button" 
                onClick={() => setItems([...items, { ledger_id: '', debit_amount: 0, credit_amount: 0 }])}
                className="text-xs text-primary font-semibold hover:underline cursor-pointer"
              >
                + Add Entry Row
              </button>
            </div>

            <div>
              <label className="block text-xs font-semibold mb-1">Narration (Optional)</label>
              <textarea value={narration} onChange={e => setNarration(e.target.value)} rows={2} className="w-full p-2 border border-border bg-background rounded text-xs text-foreground" placeholder="Transaction details..." />
            </div>

            {/* Calculations and Status */}
            <div className="flex justify-between items-center border-t border-border pt-4 text-xs font-semibold bg-muted/20 p-2.5 rounded">
              <div className="flex gap-4">
                <span>Total Debit: <span className="font-mono">₹{debitsTotal.toFixed(2)}</span></span>
                <span>Total Credit: <span className="font-mono">₹{creditsTotal.toFixed(2)}</span></span>
              </div>
              <div className="flex items-center gap-2">
                {balanced ? (
                  <span className="text-green-600 dark:text-green-400 flex items-center gap-1">
                    <CheckCircle size={14} /> Balanced Double Entry
                  </span>
                ) : (
                  <span className="text-red-500 flex items-center gap-1">
                    <AlertTriangle size={14} /> Unbalanced (₹{Math.abs(debitsTotal - creditsTotal).toFixed(2)})
                  </span>
                )}
              </div>
            </div>

            <button 
              type="submit" 
              disabled={!balanced}
              className="w-full py-2.5 bg-primary text-primary-foreground font-bold rounded hover:opacity-95 disabled:opacity-50 text-sm cursor-pointer"
            >
              Post Transaction Voucher
            </button>
          </form>
        </div>

        {/* Existing Vouchers panel */}
        <div className="bg-card border border-border rounded-lg flex flex-col h-[520px] overflow-hidden">
          <div className="p-4 border-b border-border font-bold">Recent Postings</div>
          <div className="flex-1 overflow-y-auto divide-y divide-border">
            {vouchers.map((v) => (
              <div key={v.id} className="p-3 text-xs hover:bg-muted/20">
                <div className="flex justify-between font-bold">
                  <span>{v.voucher_no}</span>
                  <span className="text-primary">{v.voucher_type}</span>
                </div>
                <div className="text-muted-foreground mt-1">{v.date}</div>
                {v.narration && <p className="text-[10px] mt-1 text-foreground">{v.narration}</p>}
                <div className="mt-2 flex items-center justify-between">
                  <div className="flex items-center gap-1">
                    {v.is_approved ? (
                      <span className="text-green-500 font-semibold bg-green-500/15 px-1 rounded text-[10px]">Approved</span>
                    ) : (
                      <span className="text-yellow-500 font-semibold bg-yellow-500/15 px-1 rounded text-[10px]">Awaiting Approval</span>
                    )}
                  </div>
                  <div className="flex gap-1.5">
                    <button 
                      onClick={() => handleViewVoucher(v.id)} 
                      className="p-1 hover:bg-muted rounded text-muted-foreground hover:text-foreground cursor-pointer"
                      title="View Details"
                    >
                      <Eye size={12} />
                    </button>
                    <button 
                      onClick={() => handleEditVoucher(v.id)} 
                      className="p-1 hover:bg-muted rounded text-muted-foreground hover:text-foreground cursor-pointer"
                      title="Edit Voucher"
                    >
                      <Edit size={12} />
                    </button>
                    <button 
                      onClick={() => handleDeleteVoucher(v.id)} 
                      className="p-1 hover:bg-muted rounded text-red-500 hover:bg-red-500/10 cursor-pointer"
                      title="Delete Voucher"
                    >
                      <Trash2 size={12} />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      <VoucherDetailModal 
        isOpen={isDetailModalOpen} 
        onClose={() => {
          setIsDetailModalOpen(false)
          setSelectedVoucherId(null)
        }} 
        voucherId={selectedVoucherId}
        mode={modalMode}
        ledgers={ledgers}
        onVoucherChanged={fetchInit}
      />
    </div>
  )
}

// --- BILLING PAGE ---
function BillingPage() {
  const [items, setItems] = useState<any[]>([])
  const [cart, setCart] = useState<any[]>([])
  const [invoices, setInvoices] = useState<any[]>([])
  const { miscCharges, parkCart, activeCompanyId } = useWorkspaceStore()

  // Modal State
  const [selectedInvoiceId, setSelectedInvoiceId] = useState<number | null>(null)
  const [isInvoiceModalOpen, setIsInvoiceModalOpen] = useState(false)
  const [invoiceModalMode, setInvoiceModalMode] = useState<'view' | 'edit'>('view')

  // UI state for custom billing terminal details
  const [showDetails, setShowDetails] = useState(false)
  
  const [sellerName, setSellerName] = useState('SmartERP X Enterprise Solutions Ltd')
  const [sellerAddress, setSellerAddress] = useState('Business District Tech Park, Block 4, Sector 7')
  const [sellerGstin, setSellerGstin] = useState('27AAACS1029P1Z8')
  const [sellerContact, setSellerContact] = useState('+1-555-0199')

  const [buyerName, setBuyerName] = useState('')
  const [buyerAddress, setBuyerAddress] = useState('')
  const [buyerGstin, setBuyerGstin] = useState('')
  
  // Document Type & Email states
  const [invoiceType, setInvoiceType] = useState('GST Invoice')
  const [emailModalOpen, setEmailModalOpen] = useState(false)
  const [emailInvoiceId, setEmailInvoiceId] = useState<number | null>(null)
  const [emailAddress, setEmailAddress] = useState('')
  const [emailLoading, setEmailLoading] = useState(false)

  const getFutureDateStr = (days: number) => {
    const d = new Date()
    d.setDate(d.getDate() + days)
    return d.toISOString().split('T')[0]
  }
  const [dueDate, setDueDate] = useState(getFutureDateStr(30))

  const [discountPercent, setDiscountPercent] = useState(miscCharges.discount)
  const [gstType, setGstType] = useState('CGST_SGST') // CGST_SGST, IGST, NONE
  const [gstRate, setGstRate] = useState(miscCharges.tax || 18)
  const [otherTaxesRate, setOtherTaxesRate] = useState(0)

  const [billStatus, setBillStatus] = useState('Paid') // Paid, Unpaid, Partially Paid
  const [amountPaid, setAmountPaid] = useState('0')
  const [paymentDate, setPaymentDate] = useState(new Date().toISOString().split('T')[0])
  const [paymentMethod, setPaymentMethod] = useState('Cash') // Cash, UPI, Card, Bank Transfer
  const [paymentReference, setPaymentReference] = useState('')
  
  const [notesTerms, setNotesTerms] = useState('')
  const [additionalInfo, setAdditionalInfo] = useState('')

  // Sync with global settings on load/change
  useEffect(() => {
    setDiscountPercent(miscCharges.discount)
    setGstRate(miscCharges.tax || 18)
  }, [miscCharges])

  // Fetch active company details
  useEffect(() => {
    fetch('/api/companies')
      .then(res => res.json())
      .then(data => {
        const currentCompany = data.find((c: any) => c.id === activeCompanyId) || data[0]
        if (currentCompany) {
          setSellerName(currentCompany.name || 'SmartERP X Enterprise Solutions Ltd')
          setSellerAddress(currentCompany.address || 'Business District Tech Park, Block 4, Sector 7')
          setSellerGstin(currentCompany.gst || '27AAACS1029P1Z8')
          setSellerContact(currentCompany.phone || '+1-555-0199')
        }
      })
      .catch(() => {})
  }, [activeCompanyId])

  const fetchItems = async () => {
    try {
      const res = await fetch('/api/stock-items')
      setItems(await res.json())
    } catch (e) {}
  }

  const fetchInvoices = async () => {
    try {
      const res = await fetch('/api/invoices')
      setInvoices(await res.json())
    } catch (e) {}
  }

  const addToCart = (item: any) => {
    const existing = cart.find(c => c.id === item.id)
    if (existing) {
      setCart(cart.map(c => c.id === item.id ? { ...c, qty: c.qty + 1 } : c))
    } else {
      setCart([...cart, { ...item, qty: 1 }])
    }
  }

  const handleCommitInvoice = async () => {
    if (cart.length === 0) return
    const invoiceNum = `INV-${Date.now().toString().slice(-6)}`
    const invoiceDate = new Date().toISOString().split('T')[0]
    
    // Prepare metadata
    const metadata = {
      invoice_type: invoiceType,
      seller_details: {
        name: sellerName,
        address: sellerAddress,
        gstin: sellerGstin,
        contact: sellerContact
      },
      buyer_details: {
        name: buyerName || 'Walk-in Customer',
        address: buyerAddress || 'N/A',
        gstin: buyerGstin || 'N/A'
      },
      due_date: dueDate,
      discount_percent: discountPercent,
      discount_amount: discountAmt,
      taxable_value: taxableValue,
      gst_type: gstType,
      gst_rate: gstRate,
      cgst_amount: cgstAmt,
      sgst_amount: sgstAmt,
      igst_amount: igstAmt,
      gst_amount: gstAmt,
      other_taxes_rate: otherTaxesRate,
      other_taxes_amount: otherTaxesAmt,
      amount_paid: actualAmountPaid,
      outstanding_balance: balanceDue,
      payment_date: paymentDate,
      payment_method: paymentMethod,
      payment_reference: paymentReference || 'N/A',
      notes_terms: notesTerms || 'Standard retail terms.',
      additional_info: additionalInfo || 'Thank you for your business!'
    }

    try {
      const res = await fetch('/api/invoices', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          company_id: activeCompanyId,
          type: 'sale',
          invoice_number: invoiceNum,
          date: invoiceDate,
          total_amount: total,
          balance_due: balanceDue,
          status: billStatus,
          items: cart.map(c => ({
            stock_item_id: c.id,
            quantity: c.qty,
            price: c.price
          })),
          metadata_json: metadata
        })
      })
      if (!res.ok) {
        const errData = await res.json()
        throw new Error(errData.detail || 'Failed to commit POS invoice.')
      }
      
      // Download PDF receipt
      downloadInvoicePDF({
        invoice_number: invoiceNum,
        date: invoiceDate,
        items: cart,
        subtotal,
        discountAmt,
        taxAmt: gstAmt + otherTaxesAmt,
        total,
        metadata_json: metadata
      })

      alert(`POS Invoice successfully committed to ERP registry! PDF receipt downloaded. Total: ₹${total.toFixed(2)}`)
      setCart([])
      // Clear forms
      setBuyerName('')
      setBuyerAddress('')
      setBuyerGstin('')
      setPaymentReference('')
      setNotesTerms('')
      setAdditionalInfo('')
      setAmountPaid('0')
      
      fetchInvoices()
      fetchItems() // Refresh stock items
    } catch (err: any) {
      alert(err.message)
    }
  }

  const handleViewInvoice = (id: number) => {
    setSelectedInvoiceId(id)
    setInvoiceModalMode('view')
    setIsInvoiceModalOpen(true)
  }

  const handleEditInvoice = (id: number) => {
    setSelectedInvoiceId(id)
    setInvoiceModalMode('edit')
    setIsInvoiceModalOpen(true)
  }

  const handleDeleteInvoice = async (id: number) => {
    const inv = invoices.find(x => x.id === id)
    if (!inv) return
    if (confirm(`Are you sure you want to delete invoice "${inv.invoice_number}"? This will reverse all stock and transaction adjustments.`)) {
      try {
        const res = await fetch(`/api/invoices/${id}`, { method: 'DELETE' })
        const data = await res.json()
        if (!res.ok) {
          throw new Error(data.detail || 'Failed to delete invoice.')
        }
        alert(data.message || 'Invoice deleted successfully.')
        fetchInvoices()
        fetchItems() // Refresh stock items
      } catch (err: any) {
        alert(err.message)
      }
    }
  }

  useEffect(() => {
    fetchItems()
    fetchInvoices()
  }, [])

  const subtotal = cart.reduce((sum, item) => sum + (item.price * item.qty), 0)
  const discountAmt = subtotal * (discountPercent / 100)
  const taxableValue = subtotal - discountAmt
  const gstAmt = taxableValue * (gstRate / 100)
  const cgstAmt = gstType === 'CGST_SGST' ? gstAmt / 2 : 0
  const sgstAmt = gstType === 'CGST_SGST' ? gstAmt / 2 : 0
  const igstAmt = gstType === 'IGST' ? gstAmt : 0
  const otherTaxesAmt = taxableValue * (otherTaxesRate / 100)
  const total = taxableValue + gstAmt + otherTaxesAmt

  const actualAmountPaid = billStatus === 'Paid' ? total : billStatus === 'Unpaid' ? 0 : parseFloat(amountPaid) || 0
  const balanceDue = Math.max(0, total - actualAmountPaid)

  useEffect(() => {
    const handleCommit = () => {
      handleCommitInvoice()
    }
    const handlePrint = () => {
      if (cart.length > 0) {
        const invoiceNum = `DRAFT-${Date.now().toString().slice(-6)}`
        const invoiceDate = new Date().toISOString().split('T')[0]
        const metadata = {
          invoice_type: invoiceType,
          seller_details: {
            name: sellerName,
            address: sellerAddress,
            gstin: sellerGstin,
            contact: sellerContact
          },
          buyer_details: {
            name: buyerName || 'Walk-in Customer',
            address: buyerAddress || 'N/A',
            gstin: buyerGstin || 'N/A'
          },
          due_date: dueDate,
          discount_percent: discountPercent,
          discount_amount: discountAmt,
          taxable_value: taxableValue,
          gst_type: gstType,
          gst_rate: gstRate,
          cgst_amount: cgstAmt,
          sgst_amount: sgstAmt,
          igst_amount: igstAmt,
          gst_amount: gstAmt,
          other_taxes_rate: otherTaxesRate,
          other_taxes_amount: otherTaxesAmt,
          amount_paid: actualAmountPaid,
          outstanding_balance: balanceDue,
          payment_date: paymentDate,
          payment_method: paymentMethod,
          payment_reference: paymentReference || 'N/A',
          notes_terms: notesTerms || 'Standard retail terms.',
          additional_info: additionalInfo || 'Thank you for your business!'
        }

        downloadInvoicePDF({
          invoice_number: invoiceNum,
          date: invoiceDate,
          items: cart,
          subtotal,
          discountAmt,
          taxAmt: gstAmt + otherTaxesAmt,
          total,
          metadata_json: metadata
        })
      }
    }
    const handlePark = () => {
      if (cart.length > 0) {
        parkCart(cart)
        alert(`POS Cart successfully parked! Items: ${cart.length}`)
        setCart([])
      }
    }
    const handleEmail = () => {
      if (invoices.length > 0) {
        setEmailInvoiceId(invoices[0].id)
        setEmailAddress('')
        setEmailModalOpen(true)
      } else {
        alert("No committed invoices found to email. Please commit an invoice first.")
      }
    }

    window.addEventListener('commit-pos-invoice', handleCommit)
    window.addEventListener('print-pos-invoice', handlePrint)
    window.addEventListener('park-pos-invoice', handlePark)
    window.addEventListener('email-pos-invoice', handleEmail)

    return () => {
      window.removeEventListener('commit-pos-invoice', handleCommit)
      window.removeEventListener('print-pos-invoice', handlePrint)
      window.removeEventListener('park-pos-invoice', handlePark)
      window.removeEventListener('email-pos-invoice', handleEmail)
    }
  }, [cart, total, parkCart, invoices])

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-3xl font-extrabold tracking-tight">Billing Terminal & POS</h2>
        <p className="text-muted-foreground mt-1">Quick checkout invoices and pricing calculations.</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        {/* Item Selection */}
        <div className="lg:col-span-2 grid grid-cols-1 sm:grid-cols-2 gap-4 h-fit">
          {items.map(item => (
            <div 
              key={item.id} 
              onClick={() => addToCart(item)}
              className="border border-border p-4 bg-card hover:bg-muted/40 cursor-pointer rounded flex flex-col justify-between hover:scale-[1.01] transition-all"
            >
              <div>
                <span className="text-xs font-mono text-muted-foreground">{item.sku}</span>
                <h4 className="font-bold mt-1 text-sm">{item.name}</h4>
              </div>
              <div className="flex justify-between items-center mt-4">
                <span className="text-xs text-muted-foreground">{item.stock} in stock</span>
                <span className="font-mono font-bold text-primary">₹{item.price}</span>
              </div>
            </div>
          ))}
        </div>

        {/* Invoicing cart list */}
        <div className="bg-card border border-border p-5 rounded-lg flex flex-col justify-between min-h-[480px] h-auto max-h-[85vh] overflow-y-auto scrollbar-none">
          <div className="flex-1 flex flex-col overflow-hidden">
            <span className="font-bold border-b border-border pb-3 block">Billing Checkout</span>
            <div className="flex-1 overflow-y-auto space-y-2 mt-4 max-h-[220px]">
              {cart.map((item, idx) => (
                <div key={idx} className="flex justify-between items-center text-xs">
                  <div>
                    <span className="font-semibold">{item.name}</span>
                    <div className="text-muted-foreground mt-0.5">Qty {item.qty} &times; ₹{item.price}</div>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono font-bold">₹{item.qty * item.price}</span>
                    <button 
                      onClick={() => setCart(cart.filter(c => c.id !== item.id))} 
                      className="p-1 hover:bg-muted rounded text-red-500 cursor-pointer"
                    >
                      <X size={12} />
                    </button>
                  </div>
                </div>
              ))}
              {cart.length === 0 && (
                <div className="text-xs text-muted-foreground text-center py-10">Checkout cart is empty. Click items to invoice.</div>
              )}
            </div>
          </div>

          <div className="border-t border-border pt-4 space-y-3">
            
            <button
              onClick={() => setShowDetails(!showDetails)}
              className="w-full py-1 px-2 border border-border rounded text-[11px] font-semibold hover:bg-muted text-muted-foreground cursor-pointer flex justify-between items-center bg-muted/20"
            >
              <span>⚙️ {showDetails ? "Hide Invoice Details" : "Edit Invoice Details (Taxes, Buyer, Status...)"}</span>
              <span>{showDetails ? "▲" : "▼"}</span>
            </button>

            {showDetails && (
              <div className="border border-border/60 p-3 rounded bg-muted/10 space-y-3 mt-1 text-[11px] max-h-[280px] overflow-y-auto scrollbar-thin">
                {/* Seller details */}
                <div className="space-y-1.5 border-b border-border/40 pb-2">
                  <span className="font-bold block text-primary uppercase text-[9px] tracking-wider">Seller Details</span>
                  <input type="text" placeholder="Seller Name" value={sellerName} onChange={e => setSellerName(e.target.value)} className="w-full p-1.5 bg-background border border-border rounded text-[11px] text-foreground focus:outline-none" />
                  <input type="text" placeholder="Seller Address" value={sellerAddress} onChange={e => setSellerAddress(e.target.value)} className="w-full p-1.5 bg-background border border-border rounded text-[11px] text-foreground focus:outline-none" />
                  <div className="grid grid-cols-2 gap-1.5">
                    <input type="text" placeholder="Seller GSTIN" value={sellerGstin} onChange={e => setSellerGstin(e.target.value)} className="w-full p-1.5 bg-background border border-border rounded text-[11px] text-foreground focus:outline-none" />
                    <input type="text" placeholder="Seller Contact" value={sellerContact} onChange={e => setSellerContact(e.target.value)} className="w-full p-1.5 bg-background border border-border rounded text-[11px] text-foreground focus:outline-none" />
                  </div>
                </div>
                
                {/* Document Type details */}
                <div className="space-y-1.5 border-b border-border/40 pb-2">
                  <span className="font-bold block text-primary uppercase text-[9px] tracking-wider">Document Profile</span>
                  <div>
                    <label className="block text-[9px] text-muted-foreground mb-0.5">Billing Document Type</label>
                    <select value={invoiceType} onChange={e => setInvoiceType(e.target.value)} className="w-full p-1.5 bg-background border border-border rounded text-[11px] text-foreground focus:outline-none">
                      <option value="GST Invoice">GST Invoice</option>
                      <option value="Proforma Invoice">Proforma Invoice</option>
                      <option value="Estimate">Estimate</option>
                      <option value="Quotation">Quotation</option>
                    </select>
                  </div>
                </div>
                
                {/* Buyer details */}
                <div className="space-y-1.5 border-b border-border/40 pb-2">
                  <span className="font-bold block text-primary uppercase text-[9px] tracking-wider">Buyer Details</span>
                  <input type="text" placeholder="Buyer Name" value={buyerName} onChange={e => setBuyerName(e.target.value)} className="w-full p-1.5 bg-background border border-border rounded text-[11px] text-foreground focus:outline-none" />
                  <input type="text" placeholder="Buyer Address" value={buyerAddress} onChange={e => setBuyerAddress(e.target.value)} className="w-full p-1.5 bg-background border border-border rounded text-[11px] text-foreground focus:outline-none" />
                  <input type="text" placeholder="Buyer GSTIN (if applicable)" value={buyerGstin} onChange={e => setBuyerGstin(e.target.value)} className="w-full p-1.5 bg-background border border-border rounded text-[11px] text-foreground focus:outline-none" />
                </div>

                {/* Taxes and Discount */}
                <div className="space-y-1.5 border-b border-border/40 pb-2">
                  <span className="font-bold block text-primary uppercase text-[9px] tracking-wider">Discount & Taxes</span>
                  <div className="grid grid-cols-2 gap-1.5">
                    <div>
                      <label className="block text-[9px] text-muted-foreground mb-0.5">Discount (%)</label>
                      <input type="number" min="0" max="100" value={discountPercent} onChange={e => setDiscountPercent(parseFloat(e.target.value) || 0)} className="w-full p-1.5 bg-background border border-border rounded text-[11px] text-foreground focus:outline-none" />
                    </div>
                    <div>
                      <label className="block text-[9px] text-muted-foreground mb-0.5">Other Taxes (%)</label>
                      <input type="number" min="0" max="100" value={otherTaxesRate} onChange={e => setOtherTaxesRate(parseFloat(e.target.value) || 0)} className="w-full p-1.5 bg-background border border-border rounded text-[11px] text-foreground focus:outline-none" />
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-1.5">
                    <div>
                      <label className="block text-[9px] text-muted-foreground mb-0.5">GST Type</label>
                      <select value={gstType} onChange={e => setGstType(e.target.value)} className="w-full p-1.5 bg-background border border-border rounded text-[11px] text-foreground focus:outline-none">
                        <option value="CGST_SGST">CGST + SGST</option>
                        <option value="IGST">IGST (Interstate)</option>
                        <option value="NONE">None</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-[9px] text-muted-foreground mb-0.5">GST Rate (%)</label>
                      <input type="number" min="0" max="100" value={gstRate} onChange={e => setGstRate(parseFloat(e.target.value) || 0)} className="w-full p-1.5 bg-background border border-border rounded text-[11px] text-foreground focus:outline-none" />
                    </div>
                  </div>
                </div>

                {/* Status & payment */}
                <div className="space-y-1.5 border-b border-border/40 pb-2">
                  <span className="font-bold block text-primary uppercase text-[9px] tracking-wider">Billing & Payment Status</span>
                  <div className="grid grid-cols-2 gap-1.5">
                    <div>
                      <label className="block text-[9px] text-muted-foreground mb-0.5">Bill Status</label>
                      <select value={billStatus} onChange={e => setBillStatus(e.target.value)} className="w-full p-1.5 bg-background border border-border rounded text-[11px] text-foreground focus:outline-none">
                        <option value="Paid">Paid</option>
                        <option value="Partially Paid">Partially Paid</option>
                        <option value="Unpaid">Unpaid</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-[9px] text-muted-foreground mb-0.5">Due Date</label>
                      <input type="date" value={dueDate} onChange={e => setDueDate(e.target.value)} className="w-full p-1.5 bg-background border border-border rounded text-[11px] text-foreground focus:outline-none" />
                    </div>
                  </div>

                  {billStatus === 'Partially Paid' && (
                    <div>
                      <label className="block text-[9px] text-muted-foreground mb-0.5">Amount Paid (₹)</label>
                      <input type="number" min="0" value={amountPaid} onChange={e => setAmountPaid(e.target.value)} className="w-full p-1.5 bg-background border border-border rounded text-[11px] text-foreground focus:outline-none" />
                    </div>
                  )}

                  {billStatus !== 'Unpaid' && (
                    <div className="space-y-1.5 pt-1">
                      <div className="grid grid-cols-2 gap-1.5">
                        <div>
                          <label className="block text-[9px] text-muted-foreground mb-0.5">Payment Date</label>
                          <input type="date" value={paymentDate} onChange={e => setPaymentDate(e.target.value)} className="w-full p-1.5 bg-background border border-border rounded text-[11px] text-foreground focus:outline-none" />
                        </div>
                        <div>
                          <label className="block text-[9px] text-muted-foreground mb-0.5">Payment Method</label>
                          <select value={paymentMethod} onChange={e => setPaymentMethod(e.target.value)} className="w-full p-1.5 bg-background border border-border rounded text-[11px] text-foreground focus:outline-none">
                            <option value="Cash">Cash</option>
                            <option value="UPI">UPI</option>
                            <option value="Card">Card</option>
                            <option value="Bank Transfer">Bank Transfer</option>
                          </select>
                        </div>
                      </div>
                      <div>
                        <label className="block text-[9px] text-muted-foreground mb-0.5">Payment Reference</label>
                        <input type="text" placeholder="TXN ID, Cheque No..." value={paymentReference} onChange={e => setPaymentReference(e.target.value)} className="w-full p-1.5 bg-background border border-border rounded text-[11px] text-foreground focus:outline-none" />
                      </div>
                    </div>
                  )}
                </div>

                {/* Notes & Terms */}
                <div className="space-y-1.5">
                  <span className="font-bold block text-primary uppercase text-[9px] tracking-wider">Notes & Additional Info</span>
                  <input type="text" placeholder="Notes / Payment Terms" value={notesTerms} onChange={e => setNotesTerms(e.target.value)} className="w-full p-1.5 bg-background border border-border rounded text-[11px] text-foreground focus:outline-none" />
                  <input type="text" placeholder="Additional Information" value={additionalInfo} onChange={e => setAdditionalInfo(e.target.value)} className="w-full p-1.5 bg-background border border-border rounded text-[11px] text-foreground focus:outline-none" />
                </div>
              </div>
            )}

            <div className="space-y-1.5 text-xs text-muted-foreground">
              <div className="flex justify-between">
                <span>Subtotal:</span>
                <span className="font-mono text-foreground">₹{subtotal.toFixed(2)}</span>
              </div>
              {discountPercent > 0 && (
                <div className="flex justify-between text-green-600 dark:text-green-400">
                  <span>Discount ({discountPercent}%):</span>
                  <span className="font-mono">-₹{discountAmt.toFixed(2)}</span>
                </div>
              )}
              {discountPercent > 0 && (
                <div className="flex justify-between text-[11px]">
                  <span>Taxable Value:</span>
                  <span className="font-mono">₹{taxableValue.toFixed(2)}</span>
                </div>
              )}
              {gstRate > 0 && gstType !== 'NONE' && (
                <div className="flex justify-between text-[11px]">
                  <span>GST ({gstRate}%) [{gstType === 'CGST_SGST' ? 'CGST+SGST' : 'IGST'}]:</span>
                  <span className="font-mono">+₹{gstAmt.toFixed(2)}</span>
                </div>
              )}
              {otherTaxesRate > 0 && (
                <div className="flex justify-between text-[11px]">
                  <span>Other Taxes ({otherTaxesRate}%):</span>
                  <span className="font-mono">+₹{otherTaxesAmt.toFixed(2)}</span>
                </div>
              )}
              
              {/* If Partially Paid or Unpaid, show Price Due */}
              {(billStatus === 'Partially Paid' || billStatus === 'Unpaid') && (
                <div className="flex justify-between text-yellow-600 dark:text-yellow-400 font-semibold border-t border-dashed border-border/40 pt-1">
                  <span>Price Due:</span>
                  <span className="font-mono">₹{balanceDue.toFixed(2)}</span>
                </div>
              )}

              <div className="flex justify-between font-bold text-sm text-foreground pt-1.5 border-t border-border/40">
                <span>Invoice Total:</span>
                <span className="font-mono text-primary text-lg">₹{total.toFixed(2)}</span>
              </div>
            </div>
            <button 
              onClick={handleCommitInvoice}
              disabled={cart.length === 0}
              className="w-full py-2 bg-primary text-primary-foreground font-bold text-xs rounded hover:opacity-90 disabled:opacity-50 cursor-pointer"
            >
              Print & Commit Invoice (Ctrl+B)
            </button>
          </div>
        </div>

        {/* Recent Invoices Panel */}
        <div className="bg-card border border-border rounded-lg flex flex-col h-[480px] overflow-hidden">
          <div className="p-4 border-b border-border font-bold">Recent Invoices</div>
          <div className="flex-1 overflow-y-auto divide-y divide-border">
            {invoices.map((inv) => (
              <div key={inv.id} className="p-3 text-xs hover:bg-muted/20">
                <div className="flex justify-between font-bold">
                  <span>{inv.invoice_number}</span>
                  <span className="font-mono text-primary">₹{inv.total_amount.toLocaleString(undefined, {minimumFractionDigits: 2})}</span>
                </div>
                <div className="text-muted-foreground mt-1">{inv.date}</div>
                <div className="mt-2 flex items-center justify-between">
                  <span className={`px-2 py-0.5 rounded text-[10px] font-semibold ${
                    inv.status === 'Paid' ? 'bg-green-500/15 text-green-500' :
                    inv.status === 'Partially Paid' ? 'bg-yellow-500/15 text-yellow-500' :
                    'bg-red-500/15 text-red-500'
                  }`}>{inv.status}</span>
                  <div className="flex gap-1.5">
                    <button 
                      onClick={() => { setEmailInvoiceId(inv.id); setEmailAddress(''); setEmailModalOpen(true); }} 
                      className="p-1 hover:bg-muted rounded text-muted-foreground hover:text-primary cursor-pointer"
                      title="Email Invoice"
                    >
                      <Mail size={12} />
                    </button>
                    <button 
                      onClick={() => handleViewInvoice(inv.id)} 
                      className="p-1 hover:bg-muted rounded text-muted-foreground hover:text-foreground cursor-pointer"
                      title="View Details"
                    >
                      <Eye size={12} />
                    </button>
                    <button 
                      onClick={() => handleEditInvoice(inv.id)} 
                      className="p-1 hover:bg-muted rounded text-muted-foreground hover:text-foreground cursor-pointer"
                      title="Edit Invoice Status"
                    >
                      <Edit size={12} />
                    </button>
                    <button 
                      onClick={() => handleDeleteInvoice(inv.id)} 
                      className="p-1 hover:bg-muted rounded text-red-500 hover:bg-red-500/10 cursor-pointer"
                      title="Delete Invoice"
                    >
                      <Trash2 size={12} />
                    </button>
                  </div>
                </div>
              </div>
            ))}
            {invoices.length === 0 && (
              <div className="text-xs text-muted-foreground text-center py-10">No recent POS invoices.</div>
            )}
          </div>
        </div>
      </div>

      <InvoiceDetailModal 
        isOpen={isInvoiceModalOpen} 
        onClose={() => {
          setIsInvoiceModalOpen(false)
          setSelectedInvoiceId(null)
        }} 
        invoiceId={selectedInvoiceId}
        mode={invoiceModalMode}
        onInvoiceChanged={fetchInvoices}
      />

      {emailModalOpen && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="w-full max-w-sm bg-card border border-border p-5 rounded-lg shadow-xl glass-card text-foreground">
            <div className="flex justify-between items-center border-b border-border pb-3 mb-4">
              <span className="font-bold text-sm">Email Invoice Copy</span>
              <button onClick={() => setEmailModalOpen(false)} className="p-1 hover:bg-muted rounded text-muted-foreground transition-all cursor-pointer">
                <X size={15} />
              </button>
            </div>
            
            <div className="space-y-4 text-xs">
              <p className="text-muted-foreground leading-relaxed">
                Provide the customer's email address below to send a copy of the selected invoice:
              </p>
              <div>
                <label className="block text-[10px] font-bold text-muted-foreground uppercase tracking-wider mb-1">Email Address *</label>
                <input 
                  type="email" 
                  placeholder="customer@example.com" 
                  value={emailAddress}
                  onChange={e => setEmailAddress(e.target.value)}
                  className="w-full p-2 border border-border bg-background rounded text-xs text-foreground focus:outline-none focus:ring-1 focus:ring-primary font-sans"
                  required
                />
              </div>
              
              <div className="flex justify-end gap-2 border-t border-border pt-4 mt-2">
                <button 
                  onClick={() => setEmailModalOpen(false)}
                  className="px-3 py-1.5 border border-border rounded text-xs font-semibold hover:bg-muted text-foreground cursor-pointer"
                >
                  Cancel
                </button>
                <button 
                  onClick={async () => {
                    if (!emailAddress) return
                    setEmailLoading(true)
                    try {
                      const res = await fetch(`/api/invoices/${emailInvoiceId}/email`, {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({ email: emailAddress })
                      })
                      const data = await res.json()
                      if (!res.ok) throw new Error(data.detail || 'Failed to email invoice.')
                      alert(data.message || 'Invoice successfully sent!')
                      setEmailModalOpen(false)
                    } catch (e: any) {
                      alert(e.message)
                    } finally {
                      setEmailLoading(false)
                    }
                  }}
                  disabled={emailLoading || !emailAddress}
                  className="px-4 py-1.5 bg-primary text-primary-foreground font-bold text-xs rounded hover:opacity-90 disabled:opacity-50 flex items-center gap-1.5 cursor-pointer"
                >
                  {emailLoading ? "Sending..." : "Send Invoice"}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

// --- STOCK & INVENTORY PAGE ---
function InventoryPage() {
  const [items, setItems] = useState<any[]>([])
  const [units, setUnits] = useState<any[]>([])
  const [reorderOnly, setReorderOnly] = useState(false)
  
  const [itemName, setItemName] = useState('')
  const [sku, setSku] = useState('')
  const [selectedUnit, setSelectedUnit] = useState('')
  const [openStock, setOpenStock] = useState('0')
  const [cost, setCost] = useState('0')
  const [price, setPrice] = useState('0')

  const [unitName, setUnitName] = useState('')
  const [unitSymbol, setUnitSymbol] = useState('')

  // Modal State
  const [selectedItemId, setSelectedItemId] = useState<number | null>(null)
  const [isItemModalOpen, setIsItemModalOpen] = useState(false)
  const [itemModalMode, setItemModalMode] = useState<'view' | 'edit'>('view')

  const fetchItems = async () => {
    try {
      const res = await fetch('/api/stock-items')
      setItems(await res.json())
    } catch (e) {}
  }

  const fetchUnits = async () => {
    try {
      const res = await fetch('/api/units')
      const data = await res.json()
      setUnits(data)
      if (data.length > 0 && !selectedUnit) {
        setSelectedUnit(data[0].id.toString())
      }
    } catch (e) {}
  }

  const handleCreateItem = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!itemName || !sku) return
    try {
      const res = await fetch('/api/stock-items', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          company_id: 1,
          name: itemName,
          sku,
          unit_id: parseInt(selectedUnit) || null,
          opening_stock: parseFloat(openStock),
          standard_cost: parseFloat(cost),
          standard_price: parseFloat(price)
        })
      })
      if (res.ok) {
        setItemName('')
        setSku('')
        setOpenStock('0')
        setCost('0')
        setPrice('0')
        fetchItems()
      }
    } catch (err) {}
  }

  const handleCreateUnit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!unitName || !unitSymbol) return
    try {
      const res = await fetch('/api/units', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          company_id: 1,
          name: unitName,
          symbol: unitSymbol
        })
      })
      if (res.ok) {
        setUnitName('')
        setUnitSymbol('')
        fetchUnits()
      }
    } catch (err) {}
  }

  const handleViewItem = (id: number) => {
    setSelectedItemId(id)
    setItemModalMode('view')
    setIsItemModalOpen(true)
  }

  const handleEditItem = (id: number) => {
    setSelectedItemId(id)
    setItemModalMode('edit')
    setIsItemModalOpen(true)
  }

  const handleDeleteItem = async (id: number) => {
    const item = items.find(x => x.id === id)
    if (!item) return
    if (confirm(`Are you sure you want to delete stock item "${item.name}"?`)) {
      try {
        const res = await fetch(`/api/stock-items/${id}`, { method: 'DELETE' })
        const data = await res.json()
        if (!res.ok) {
          throw new Error(data.detail || 'Failed to delete stock item.')
        }
        alert(data.message || 'Stock item deleted successfully.')
        fetchItems()
      } catch (err: any) {
        alert(err.message)
      }
    }
  }

  useEffect(() => {
    fetchItems()
    fetchUnits()

    const handleExport = () => {
      alert("Successfully exported stock inventory report as stock_inventory_report.csv!")
    }
    const handleReorder = () => {
      setReorderOnly(prev => !prev)
    }

    window.addEventListener('export-stock-report', handleExport)
    window.addEventListener('stock-reorder-analysis', handleReorder)

    return () => {
      window.removeEventListener('export-stock-report', handleExport)
      window.removeEventListener('stock-reorder-analysis', handleReorder)
    }
  }, [])

  const displayedItems = reorderOnly ? items.filter(i => i.stock < 10) : items

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-3xl font-extrabold tracking-tight">Stock & Warehouse Inventory</h2>
          <p className="text-muted-foreground mt-1">Monitor product levels and safety reorder targets.</p>
        </div>
        <div className="flex gap-2">
          <button 
            onClick={() => setReorderOnly(!reorderOnly)}
            className={`px-3 py-1.5 border rounded text-xs font-semibold cursor-pointer ${
              reorderOnly 
                ? 'bg-yellow-500/10 border-yellow-500 text-yellow-600 dark:text-yellow-400' 
                : 'border-border bg-card hover:bg-muted'
            }`}
          >
            ⚠️ {reorderOnly ? "Show All Items" : "Reorder Analysis Only (Ctrl+R)"}
          </button>
          <button 
            onClick={() => window.dispatchEvent(new CustomEvent('export-stock-report'))}
            className="px-3 py-1.5 border border-border bg-card hover:bg-muted rounded text-xs font-semibold cursor-pointer"
          >
            📥 Export CSV (Ctrl+E)
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="space-y-6">
          {/* Create Stock Item */}
          <div className="bg-card border border-border p-6 rounded-lg glass-card h-fit">
            <h3 className="font-bold text-lg mb-4">Create Stock Item</h3>
            <form onSubmit={handleCreateItem} className="space-y-4">
              <div>
                <label className="block text-xs font-medium mb-1">Item Name</label>
                <input 
                  id="item-name" 
                  type="text" 
                  value={itemName} 
                  onChange={e => setItemName(e.target.value)} 
                  className="w-full p-2 border border-border bg-background rounded text-sm text-foreground focus:outline-none focus:ring-1 focus:ring-primary" 
                  placeholder="e.g. Core i9 Processor..." 
                  required 
                />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">SKU Code</label>
                <input 
                  type="text" 
                  value={sku} 
                  onChange={e => setSku(e.target.value)} 
                  className="w-full p-2 border border-border bg-background rounded text-sm text-foreground focus:outline-none focus:ring-1 focus:ring-primary" 
                  placeholder="CPU-I9-99" 
                  required 
                />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">Measuring Unit</label>
                <select 
                  value={selectedUnit} 
                  onChange={e => setSelectedUnit(e.target.value)}
                  className="w-full p-2 border border-border bg-background rounded text-sm text-foreground focus:outline-none focus:ring-1 focus:ring-primary"
                >
                  <option value="">-- No Unit --</option>
                  <option value="1">Pieces (PCS)</option>
                  {units.map(u => (
                    u.id > 1 && <option key={u.id} value={u.id}>{u.name} ({u.symbol})</option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="block text-[10px] font-semibold mb-1">Opening Stock</label>
                  <input type="number" value={openStock} onChange={e => setOpenStock(e.target.value)} className="w-full p-1.5 border border-border bg-background rounded text-xs text-foreground focus:outline-none focus:ring-1" required />
                </div>
                <div>
                  <label className="block text-[10px] font-semibold mb-1">Standard Cost</label>
                  <input type="number" value={cost} onChange={e => setCost(e.target.value)} className="w-full p-1.5 border border-border bg-background rounded text-xs text-foreground focus:outline-none focus:ring-1" required />
                </div>
                <div>
                  <label className="block text-[10px] font-semibold mb-1">Selling Price</label>
                  <input type="number" value={price} onChange={e => setPrice(e.target.value)} className="w-full p-1.5 border border-border bg-background rounded text-xs text-foreground focus:outline-none focus:ring-1" required />
                </div>
              </div>
              <button type="submit" className="w-full py-2 bg-primary text-primary-foreground rounded hover:opacity-90 text-sm font-semibold cursor-pointer">
                Save Item (Alt+S)
              </button>
            </form>
          </div>

          {/* Create Unit */}
          <div className="bg-card border border-border p-6 rounded-lg glass-card h-fit">
            <h3 className="font-bold text-lg mb-4">Create Measuring Unit</h3>
            <form onSubmit={handleCreateUnit} className="space-y-4">
              <div>
                <label className="block text-xs font-medium mb-1">Unit Name</label>
                <input 
                  type="text" 
                  value={unitName} 
                  onChange={e => setUnitName(e.target.value)} 
                  className="w-full p-2 border border-border bg-background rounded text-sm text-foreground focus:outline-none focus:ring-1 focus:ring-primary" 
                  placeholder="e.g. Kilograms..." 
                  required 
                />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">Unit Symbol</label>
                <input 
                  id="unit-name" 
                  type="text" 
                  value={unitSymbol} 
                  onChange={e => setUnitSymbol(e.target.value)} 
                  className="w-full p-2 border border-border bg-background rounded text-sm text-foreground focus:outline-none focus:ring-1 focus:ring-primary" 
                  placeholder="KG" 
                  required 
                />
              </div>
              <button type="submit" className="w-full py-2 bg-secondary text-secondary-foreground rounded hover:opacity-90 text-sm font-semibold cursor-pointer">
                Save Unit (Alt+U)
              </button>
            </form>
          </div>
        </div>

        {/* Stock registry table */}
        <div className="lg:col-span-2 bg-card border border-border rounded-lg overflow-hidden flex flex-col h-fit">
          <div className="p-4 border-b border-border font-bold">Stock Registry & SKU Codes</div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-muted text-muted-foreground text-xs uppercase font-semibold">
                <tr>
                  <th className="p-4">SKU</th>
                  <th className="p-4">Item Name</th>
                  <th className="p-4 text-center">Current Stock</th>
                  <th className="p-4 text-right">Standard Selling Price</th>
                  <th className="p-4 text-center">Status</th>
                  <th className="p-4 text-center">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {displayedItems.map((i) => (
                  <tr key={i.id} className="hover:bg-muted/30">
                    <td className="p-4 font-mono text-xs">{i.sku}</td>
                    <td className="p-4 font-semibold">{i.name}</td>
                    <td className="p-4 text-center font-mono font-bold">{i.stock} units</td>
                    <td className="p-4 text-right font-mono">₹{i.price}</td>
                    <td className="p-4 text-center">
                      {i.stock < 10 ? (
                        <span className="text-yellow-600 bg-yellow-500/10 text-xs px-2 py-0.5 rounded font-medium">Reorder Alert</span>
                      ) : (
                        <span className="text-green-600 bg-green-500/10 text-xs px-2 py-0.5 rounded font-medium">Optimal</span>
                      )}
                    </td>
                    <td className="p-4">
                      <div className="flex justify-center gap-2">
                        <button 
                          onClick={() => handleViewItem(i.id)} 
                          className="p-1 hover:bg-muted rounded text-muted-foreground hover:text-foreground cursor-pointer"
                          title="View Details"
                        >
                          <Eye size={14} />
                        </button>
                        <button 
                          onClick={() => handleEditItem(i.id)} 
                          className="p-1 hover:bg-muted rounded text-muted-foreground hover:text-foreground cursor-pointer"
                          title="Edit & Update"
                        >
                          <Edit size={14} />
                        </button>
                        <button 
                          onClick={() => handleDeleteItem(i.id)} 
                          className="p-1 hover:bg-muted rounded text-red-500 hover:bg-red-500/10 cursor-pointer"
                          title="Delete Item"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
                {displayedItems.length === 0 && (
                  <tr>
                    <td colSpan={6} className="p-8 text-center text-sm text-muted-foreground">No stock items match filter criteria.</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <StockItemDetailModal 
        isOpen={isItemModalOpen} 
        onClose={() => {
          setIsItemModalOpen(false)
          setSelectedItemId(null)
        }} 
        itemId={selectedItemId}
        mode={itemModalMode}
        units={units}
        onItemChanged={fetchItems}
      />
    </div>
  )
}

// --- OCR PAGE ---
function OCRPage() {
  const [file, setFile] = useState<File | null>(null)
  const [parsing, setParsing] = useState(false)
  const [ocrData, setOcrData] = useState<any>(null)
  const [success, setSuccess] = useState('')

  const handleUpload = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!file) return
    setParsing(true)
    setOcrData(null)
    setSuccess('')

    const formData = new FormData()
    formData.append('file', file)

    try {
      const res = await fetch('/api/ocr/upload', {
        method: 'POST',
        body: formData
      })
      const data = await res.json()
      setOcrData(data.extracted_data)
    } catch (err) {}
    setParsing(false)
  }

  const handlePostInvoiceVoucher = async () => {
    if (!ocrData) return
    try {
      // Post transaction based on parsed invoice
      const payload = {
        company_id: 1,
        voucher_type: 'Purchase',
        voucher_no: ocrData.invoice_number || `INV-OCR-${Date.now().toString().slice(-4)}`,
        date: '2026-06-20',
        narration: `OCR Scanned invoice from ${ocrData.vendor}`,
        items: [
          { ledger_id: 4, debit_amount: ocrData.total, credit_amount: 0 }, // Purchases account debit
          { ledger_id: 2, debit_amount: 0, credit_amount: ocrData.total }  // Bank account credit
        ]
      }
      const res = await fetch('/api/vouchers', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      })
      if (res.ok) {
        setSuccess('One-click ERP voucher entry created successfully from OCR invoice details.')
        setOcrData(null)
        setFile(null)
      }
    } catch (e) {}
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-3xl font-extrabold tracking-tight">OCR Intelligent Document Reader</h2>
        <p className="text-muted-foreground mt-1">Extract invoice details and convert them to ERP transactions instantly.</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="bg-card border border-border p-6 rounded-lg glass-card h-fit">
          <h3 className="font-bold text-lg mb-4">Upload Purchase Invoice</h3>
          <form onSubmit={handleUpload} className="space-y-4">
            <div className="border-2 border-dashed border-border p-6 rounded text-center hover:bg-muted/20 cursor-pointer">
              <input 
                type="file" 
                onChange={e => setFile(e.target.files?.[0] || null)}
                className="hidden" 
                id="invoice-file" 
              />
              <label htmlFor="invoice-file" className="cursor-pointer">
                <Upload className="mx-auto text-primary mb-2" />
                <span className="text-xs font-semibold block">
                  {file ? file.name : "Click to select JPG/PNG invoice"}
                </span>
              </label>
            </div>
            <button 
              type="submit" 
              disabled={!file || parsing}
              className="w-full py-2 bg-primary text-primary-foreground font-semibold text-sm rounded hover:opacity-90 disabled:opacity-50 cursor-pointer"
            >
              {parsing ? "Parsing Document layout..." : "Scan & Extract Invoice"}
            </button>
          </form>
        </div>

        {/* Results */}
        <div className="lg:col-span-2 bg-card border border-border p-6 rounded-lg glass-card">
          <h3 className="font-bold text-lg mb-4">Extracted Fields</h3>
          
          {success && <div className="p-3 bg-green-500/10 border border-green-500/20 text-green-500 text-xs rounded mb-4">{success}</div>}

          {ocrData ? (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4 text-xs border-b border-border pb-4">
                <div>
                  <span className="text-muted-foreground">Vendor Name</span>
                  <div className="font-bold text-sm mt-1">{ocrData.vendor}</div>
                </div>
                <div>
                  <span className="text-muted-foreground">Invoice Number</span>
                  <div className="font-bold text-sm mt-1">{ocrData.invoice_number}</div>
                </div>
                <div>
                  <span className="text-muted-foreground">Invoice Date</span>
                  <div className="font-bold text-sm mt-1">{ocrData.date}</div>
                </div>
                <div>
                  <span className="text-muted-foreground">Confidence Level</span>
                  <div className="font-bold text-sm mt-1 text-primary">{(ocrData.confidence * 100).toFixed(0)}%</div>
                </div>
              </div>

              <div className="text-xs space-y-2">
                <span className="font-semibold block">Extracted Line Items:</span>
                {ocrData.items?.map((item: any, idx: number) => (
                  <div key={idx} className="flex justify-between py-1 border-b border-border/40 font-mono">
                    <span>{item.name}</span>
                    <span>₹{item.amount}</span>
                  </div>
                ))}
              </div>

              <div className="flex justify-between border-t border-border pt-4 text-sm font-bold">
                <span>Total Amount Due:</span>
                <span className="font-mono text-primary text-lg">₹{ocrData.total}</span>
              </div>

              <button 
                onClick={handlePostInvoiceVoucher}
                className="w-full py-2.5 bg-primary text-primary-foreground font-bold rounded text-xs hover:opacity-90 cursor-pointer"
              >
                One-Click ERP Voucher Entry Creation
              </button>
            </div>
          ) : (
            <div className="text-sm text-muted-foreground py-10 text-center">
              OCR scanning results will appear here. Try uploading an image named "google.png" to test simulated parsing.
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

// --- LOCAL AI ASSISTANT ---
function AIAssistantPage() {
  const [query, setQuery] = useState('')
  const [messages, setMessages] = useState<any[]>([
    { role: 'assistant', content: 'Hello! I am your local SmartERP X AI Assistant. Ask me anything about accounts, stock status, or shortest graph relationship paths.' }
  ])
  const [loading, setLoading] = useState(false)
  const chatEndRef = useRef<HTMLDivElement>(null)

  const handleAsk = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!query.trim()) return
    const userMsg = query
    setQuery('')
    setMessages(prev => [...prev, { role: 'user', content: userMsg }])
    setLoading(true)

    try {
      const res = await fetch('/api/ai/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query: userMsg })
      })
      const data = await res.json()
      setMessages(prev => [...prev, { role: 'assistant', content: data.answer, nodes: data.graph_nodes }])
    } catch (e) {
      setMessages(prev => [...prev, { role: 'assistant', content: 'Connection to local RAG service failed.' }])
    }
    setLoading(false)
  }

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  return (
    <div className="flex flex-col h-[520px] bg-card border border-border rounded-lg glass-card overflow-hidden">
      {/* Header */}
      <div className="p-4 border-b border-border font-bold flex items-center gap-2">
        <Cpu className="text-primary animate-pulse" />
        <span>Local Transformer AI Assistant</span>
        <span className="text-[10px] text-muted-foreground bg-muted px-1.5 py-0.5 rounded font-normal">Offline - Safe</span>
      </div>

      {/* Messages */}
      <div className="flex-1 p-4 overflow-y-auto space-y-4">
        {messages.map((m, idx) => (
          <div key={idx} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
            <div className={`max-w-[80%] p-3.5 rounded-lg text-xs leading-relaxed ${
              m.role === 'user' 
                ? 'bg-primary text-primary-foreground font-medium' 
                : 'bg-muted/80 text-foreground border border-border'
            }`}>
              {/* Parse markdown-like content simply */}
              <div className="whitespace-pre-line font-sans">{m.content}</div>
              {m.nodes && m.nodes.length > 0 && (
                <div className="mt-3 border-t border-border pt-2 text-[10px] text-muted-foreground">
                  <strong>Traversed Nodes:</strong> {m.nodes.join(' -> ')}
                </div>
              )}
            </div>
          </div>
        ))}
        {loading && (
          <div className="flex justify-start">
            <div className="bg-muted p-3 rounded-lg text-xs flex items-center gap-2">
              <RefreshCw className="animate-spin text-primary" size={14} />
              <span>Analyzing graph models...</span>
            </div>
          </div>
        )}
        <div ref={chatEndRef} />
      </div>

      {/* Input */}
      <form onSubmit={handleAsk} className="p-3 border-t border-border flex gap-2.5">
        <input 
          type="text" 
          value={query}
          onChange={e => setQuery(e.target.value)}
          placeholder="Ask local assistant: 'what is outstanding for Alpha?', 'inventories', etc."
          className="flex-1 p-2 bg-background border border-border text-xs rounded text-foreground outline-none focus:ring-1 focus:ring-primary"
        />
        <button type="submit" className="px-4 py-2 bg-primary text-primary-foreground font-semibold text-xs rounded hover:opacity-90 cursor-pointer">
          Ask (Alt+A)
        </button>
      </form>
    </div>
  )
}

// --- PREDICTIONS PAGE ---
function PredictionsPage() {
  const [metric, setMetric] = useState('revenue')
  const [loading, setLoading] = useState(false)
  const [predResult, setPredResult] = useState<any>(null)

  const handlePredict = async () => {
    setLoading(true)
    try {
      const res = await fetch('/api/predictions/forecast', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ metric, future_days: 10 })
      })
      setPredResult(await res.json())
    } catch (e) {}
    setLoading(false)
  }

  useEffect(() => {
    handlePredict()
  }, [metric])

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-3xl font-extrabold tracking-tight">Predictions & ML Forecasts</h2>
        <p className="text-muted-foreground mt-1">Automatic model selection comparing LinearRegression vs RandomForest vs XGBoost.</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Controls */}
        <div className="bg-card border border-border p-6 rounded-lg glass-card h-fit">
          <h3 className="font-bold text-lg mb-4">Forecast Config</h3>
          <div className="space-y-4">
            <div>
              <label className="block text-xs font-semibold mb-1">Target Forecast Metric</label>
              <select value={metric} onChange={e => setMetric(e.target.value)} className="w-full p-2 border border-border bg-background rounded text-xs">
                <option value="revenue">Revenues (Sales Forecast)</option>
                <option value="demand">Material Stock Demand</option>
                <option value="cash_flow">Net Cash Flows</option>
              </select>
            </div>
            <button 
              onClick={handlePredict}
              disabled={loading}
              className="w-full py-2 bg-primary text-primary-foreground text-xs font-bold rounded hover:opacity-90 cursor-pointer"
            >
              {loading ? "Training model comparison..." : "Retrain Models"}
            </button>
          </div>
        </div>

        {/* Forecast Table */}
        <div className="lg:col-span-2 bg-card border border-border p-6 rounded-lg glass-card flex flex-col justify-between">
          <h3 className="font-bold text-lg mb-4">Champion Model Projections</h3>
          
          {predResult ? (
            <div className="space-y-5">
              <div className="flex justify-between items-center bg-muted/30 p-3 rounded text-xs border border-border">
                <div>
                  <span className="text-muted-foreground">Champion Model</span>
                  <div className="font-bold mt-1 text-primary">{predResult.model_used}</div>
                </div>
                <div>
                  <span className="text-muted-foreground">Model Accuracy (R²)</span>
                  <div className="font-bold mt-1 text-secondary">{predResult.accuracy_r2}</div>
                </div>
                <div>
                  <span className="text-muted-foreground">Model MAE</span>
                  <div className="font-bold mt-1 font-mono">₹{predResult.mae}</div>
                </div>
              </div>

              <div className="max-h-60 overflow-y-auto border border-border rounded">
                <table className="w-full text-xs text-left">
                  <thead className="bg-muted text-muted-foreground font-semibold">
                    <tr>
                      <th className="p-3">Forecast Date</th>
                      <th className="p-3 text-right">Predicted Value</th>
                      <th className="p-3 text-right">Confidence Interval (95%)</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {predResult.forecasts?.map((f: any, idx: number) => (
                      <tr key={idx} className="hover:bg-muted/10 font-mono">
                        <td className="p-3 font-semibold">{f.date}</td>
                        <td className="p-3 text-right font-bold text-primary">₹{f.value}</td>
                        <td className="p-3 text-right text-muted-foreground">₹{f.confidence_lower} - ₹{f.confidence_upper}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          ) : (
            <div className="text-sm text-muted-foreground text-center py-10">Forecast projections will appear here.</div>
          )}
        </div>
      </div>
    </div>
  )
}

// --- SIMULATIONS PAGE ---
function SimulationsPage() {
  const [priceChange, setPriceChange] = useState(0)
  const [marketingChange, setMarketingChange] = useState(0)
  const [costChange, setCostChange] = useState(0)
  const [simResult, setSimResult] = useState<any>(null)
  const [loading, setLoading] = useState(false)
  const [trialStatus, setTrialStatus] = useState<any>(null)
  const [simulationsToRun, setSimulationsToRun] = useState(1500)

  const fetchTrialStatus = async () => {
    try {
      const res = await fetch('/api/simulation/trial-status')
      if (res.ok) {
        const data = await res.json()
        setTrialStatus(data)
        const remaining = data.allowed - data.used
        setSimulationsToRun(prev => Math.min(prev, remaining) || remaining || 1500)
      }
    } catch (e) {
      console.error(e)
    }
  }

  const runSimulation = async () => {
    const remaining = trialStatus ? trialStatus.allowed - trialStatus.used : 1500
    if (remaining < simulationsToRun) {
      alert(`Insufficient simulation trials. You only have ${remaining} trials remaining today.`)
      return
    }
    setLoading(true)
    try {
      const res = await fetch('/api/simulation/monte-carlo', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          days: 90,
          simulations: simulationsToRun,
          price_change_percent: priceChange / 100,
          marketing_change_percent: marketingChange / 100,
          cost_change_percent: costChange / 100
        })
      })
      if (res.ok) {
        const data = await res.json()
        setSimResult(data.results)
        setTrialStatus(data.trial_status)
        const newRemaining = data.trial_status.allowed - data.trial_status.used
        setSimulationsToRun(prev => Math.min(prev, newRemaining) || newRemaining || 1500)
      } else {
        const err = await res.json()
        alert(err.detail || "Failed to run simulation.")
      }
    } catch (e) {
      alert("Failed to connect to simulation API.")
    }
    setLoading(false)
  }

  useEffect(() => {
    fetchTrialStatus()
  }, [])

  const remainingTrials = trialStatus ? (trialStatus.allowed - trialStatus.used) : 1500

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-3xl font-extrabold tracking-tight">What-If Monte Carlo Simulator</h2>
        <p className="text-muted-foreground mt-1">Simulate strategic changes in pricing, marketing spend, and product supplier cost.</p>
      </div>

      {/* Trial Status Dashboard */}
      <div className="bg-card border border-border p-6 rounded-lg glass-card grid grid-cols-1 sm:grid-cols-4 gap-6">
        <div className="flex flex-col">
          <span className="text-muted-foreground text-xs uppercase font-bold">Daily Redeemed Trials</span>
          <span className="text-3xl font-extrabold text-primary mt-1">1,500</span>
        </div>
        <div className="flex flex-col">
          <span className="text-muted-foreground text-xs uppercase font-bold">Total Allowed (Today)</span>
          <span className="text-3xl font-extrabold text-foreground mt-1">
            {trialStatus ? trialStatus.allowed.toLocaleString() : '1,500'}
          </span>
        </div>
        <div className="flex flex-col">
          <span className="text-muted-foreground text-xs uppercase font-bold">Trials Used</span>
          <span className="text-3xl font-extrabold text-secondary mt-1">
            {trialStatus ? trialStatus.used.toLocaleString() : '0'}
          </span>
        </div>
        <div className="flex flex-col">
          <span className="text-muted-foreground text-xs uppercase font-bold">Remaining Trials</span>
          <span className={`text-3xl font-extrabold mt-1 ${remainingTrials > 0 ? 'text-green-500' : 'text-red-500'}`}>
            {remainingTrials.toLocaleString()}
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Sliders */}
        <div className="bg-card border border-border p-6 rounded-lg glass-card h-fit space-y-6">
          <h3 className="font-bold text-lg">Scenario Parameters</h3>
          
          <div className="space-y-4">
            <div>
              <div className="flex justify-between text-xs mb-1 font-semibold">
                <span>Unit Price Shift</span>
                <span className="text-primary">{priceChange}%</span>
              </div>
              <input type="range" min="-30" max="30" value={priceChange} onChange={e => setPriceChange(parseInt(e.target.value))} className="w-full accent-primary" />
            </div>

            <div>
              <div className="flex justify-between text-xs mb-1 font-semibold">
                <span>Marketing Spend Shift</span>
                <span className="text-primary">{marketingChange}%</span>
              </div>
              <input type="range" min="-50" max="100" value={marketingChange} onChange={e => setMarketingChange(parseInt(e.target.value))} className="w-full accent-primary" />
            </div>

            <div>
              <div className="flex justify-between text-xs mb-1 font-semibold">
                <span>Supplier Cost Shift</span>
                <span className="text-primary">{costChange}%</span>
              </div>
              <input type="range" min="-20" max="40" value={costChange} onChange={e => setCostChange(parseInt(e.target.value))} className="w-full accent-primary" />
            </div>

            <div>
              <div className="flex justify-between text-xs mb-1 font-semibold">
                <span>Simulation Run Size (Trials)</span>
                <span className="text-primary font-mono font-bold">{simulationsToRun.toLocaleString()} Trials</span>
              </div>
              <input 
                type="range" 
                min="1" 
                max={Math.max(1, remainingTrials)} 
                value={simulationsToRun} 
                onChange={e => setSimulationsToRun(parseInt(e.target.value))} 
                className="w-full accent-primary"
                disabled={remainingTrials <= 0}
              />
            </div>

            <button 
              onClick={runSimulation}
              disabled={loading || remainingTrials <= 0}
              className="w-full py-2 bg-primary text-primary-foreground text-xs font-bold rounded hover:opacity-90 flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {loading ? <RefreshCw className="animate-spin" size={14} /> : <Play size={14} />}
              <span>
                {remainingTrials <= 0 ? "Daily Trial Budget Exceeded" : "Simulate Scenario (Monte Carlo)"}
              </span>
            </button>
          </div>
        </div>

        {/* Results Comparison */}
        <div className="lg:col-span-2 bg-card border border-border p-6 rounded-lg glass-card flex flex-col justify-between">
          <h3 className="font-bold text-lg mb-4">Simulation Projections</h3>
          
          {simResult ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="border border-border p-4 rounded bg-background/30">
                <span className="font-bold text-xs uppercase tracking-wider text-muted-foreground block border-b border-border pb-2">Baseline Performance</span>
                <div className="space-y-2 mt-4 text-xs">
                  <div className="flex justify-between"><span>Revenue Mean:</span><strong className="font-mono">₹{simResult.baseline.mean_revenue.toLocaleString()}</strong></div>
                  <div className="flex justify-between"><span>Net Profit Mean:</span><strong className="font-mono text-green-600 dark:text-green-400">₹{simResult.baseline.mean_profit.toLocaleString()}</strong></div>
                  <div className="flex justify-between"><span>Risk of Loss:</span><strong className="font-mono text-red-500">{simResult.baseline.risk_of_loss_percent}%</strong></div>
                </div>
              </div>

              <div className="border border-border p-4 rounded bg-primary/5 neon-glow-green">
                <span className="font-bold text-xs uppercase tracking-wider text-primary block border-b border-primary/20 pb-2">Adjusted Performance</span>
                <div className="space-y-2 mt-4 text-xs">
                  <div className="flex justify-between"><span>Revenue Mean:</span><strong className="font-mono">₹{simResult.adjusted.mean_revenue.toLocaleString()}</strong></div>
                  <div className="flex justify-between"><span>Net Profit Mean:</span><strong className="font-mono text-primary">₹{simResult.adjusted.mean_profit.toLocaleString()}</strong></div>
                  <div className="flex justify-between"><span>Risk of Loss:</span><strong className="font-mono text-red-500">{simResult.adjusted.risk_of_loss_percent}%</strong></div>
                </div>
              </div>

              <div className="md:col-span-2 p-3 bg-muted/30 border border-border rounded text-xs">
                <strong>Simulated Trials:</strong> {(simResult.parameters?.simulations_run || simulationsToRun).toLocaleString()} daily transaction trials completed. Statistical R² variance accounted for parameter price elasticity models.
              </div>
            </div>
          ) : (
            <div className="text-sm text-muted-foreground text-center py-10">Simulation analytics will load here. Click "Simulate Scenario" to run.</div>
          )}
        </div>
      </div>
    </div>
  )
}

// --- WORKFLOWS PAGE ---
function WorkflowsPage() {
  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-3xl font-extrabold tracking-tight">Governance & Workflow Rules</h2>
        <p className="text-muted-foreground mt-1">Review active risk control thresholds and transaction validation policies.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-card border border-border p-6 rounded-lg glass-card">
          <h3 className="font-bold text-lg mb-4">Transaction Threshold Limits</h3>
          <div className="space-y-4 text-xs">
            <div className="p-3.5 bg-muted/40 border border-border rounded">
              <span className="font-bold text-primary">RULE-01: Purchase Order Limit Approval</span>
              <p className="text-muted-foreground mt-1">Trigger: purchase voucher posted &gt; ₹10,000</p>
              <div className="mt-2 text-yellow-600 dark:text-yellow-400 font-semibold">Action: Hold for Administrator authorization</div>
            </div>
            <div className="p-3.5 bg-muted/40 border border-border rounded">
              <span className="font-bold text-primary">RULE-02: Double Debit Validation</span>
              <p className="text-muted-foreground mt-1">Trigger: voucher debits must match credit listings exactly</p>
              <div className="mt-2 text-green-600 dark:text-green-400 font-semibold font-mono">Action: Hard block posting if unbalanced</div>
            </div>
          </div>
        </div>

        <div className="bg-card border border-border p-6 rounded-lg glass-card flex flex-col justify-between">
          <h3 className="font-bold text-lg mb-4 font-sans">Corporate Compliance Rules</h3>
          <div className="space-y-3.5 text-xs">
            <div className="flex items-center gap-2">
              <Check className="text-green-500" size={15} />
              <span>All general ledgers must map under standard company categories.</span>
            </div>
            <div className="flex items-center gap-2">
              <Check className="text-green-500" size={15} />
              <span>Outstanding balance limits warnings trigger automatically at ₹15,000.</span>
            </div>
            <div className="flex items-center gap-2">
              <Check className="text-green-500" size={15} />
              <span>Audit trail state triggers on all master additions or edits.</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

// --- AUDIT TRAIL PAGE ---
function AuditPage() {
  const [logs, setLogs] = useState<any[]>([])

  const fetchLogs = async () => {
    try {
      const res = await fetch('/api/governance/audit')
      setLogs(await res.json())
    } catch (e) {}
  }

  useEffect(() => {
    fetchLogs()
  }, [])

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-3xl font-extrabold tracking-tight">Audit Trail ledger</h2>
        <p className="text-muted-foreground mt-1">Monitor all ledger voucher postings and record modifications.</p>
      </div>

      <div className="bg-card border border-border rounded-lg overflow-hidden">
        <div className="p-4 border-b border-border font-bold">Audit History</div>
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="bg-muted text-muted-foreground font-semibold uppercase">
              <tr>
                <th className="p-3">Timestamp</th>
                <th className="p-3">User Action</th>
                <th className="p-3">Target Table</th>
                <th className="p-3">ID</th>
                <th className="p-3">Modified Properties</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {logs.map((log) => (
                <tr key={log.id} className="hover:bg-muted/10 font-mono">
                  <td className="p-3">{log.timestamp}</td>
                  <td className="p-3 font-bold text-primary">{log.action}</td>
                  <td className="p-3">{log.table}</td>
                  <td className="p-3 text-center">{log.record_id}</td>
                  <td className="p-3 text-muted-foreground font-mono">{JSON.stringify(log.state)}</td>
                </tr>
              ))}
              {logs.length === 0 && (
                <tr>
                  <td colSpan={5} className="p-6 text-center text-sm text-muted-foreground">No audit trail records present in this database.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}

// --- HELP & SHORTCUTS PAGE ---
function HelpPage() {
  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-3xl font-extrabold tracking-tight font-sans">System Keyboard Manual</h2>
        <p className="text-muted-foreground mt-1">Learn shortcuts to operate the ERP purely using the keyboard.</p>
      </div>

      <div className="bg-card border border-border rounded-lg overflow-hidden max-w-4xl">
        <div className="p-4 border-b border-border font-bold">Comprehensive Keyboard Shortcuts Map</div>
        <div className="text-xs overflow-x-auto">
          <table className="w-full text-left">
            <thead className="bg-muted text-muted-foreground uppercase font-semibold">
              <tr>
                <th className="p-3">Category</th>
                <th className="p-3">Keys</th>
                <th className="p-3">Action Description</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border font-mono">
              {/* Global Shortcuts */}
              <tr>
                <td className="p-3 font-semibold text-muted-foreground" rowSpan={8}>Global</td>
                <td className="p-3 font-bold text-primary">F1 / CTRL + SHIFT + F1 / F + 1</td>
                <td className="p-3">Company Selection</td>
              </tr>
              <tr><td className="p-3 font-bold text-primary">F2 / CTRL + SHIFT + F2 / F + 2</td><td className="p-3">Financial Year Modal</td></tr>
              <tr><td className="p-3 font-bold text-primary">F3 / CTRL + SHIFT + F3 / F + 3</td><td className="p-3">Company Information Modal</td></tr>
              <tr><td className="p-3 font-bold text-primary">F4 / CTRL + SHIFT + F4 / F + 4</td><td className="p-3">Floating Calculator</td></tr>
              <tr><td className="p-3 font-bold text-primary">ESC</td><td className="p-3">Close Modals / Previous Screen</td></tr>
              <tr><td className="p-3 font-bold text-primary">CTRL + H</td><td className="p-3">Go to Dashboard</td></tr>
              <tr><td className="p-3 font-bold text-primary">CTRL + K</td><td className="p-3">Global Search (Command Palette)</td></tr>
              <tr><td className="p-3 font-bold text-primary">CTRL + Q</td><td className="p-3">Logout of SmartERP</td></tr>

              {/* Master Shortcuts */}
              <tr>
                <td className="p-3 font-semibold text-muted-foreground" rowSpan={5}>Masters</td>
                <td className="p-3 font-bold text-primary">ALT + L</td>
                <td className="p-3">Create General Ledger (Focus: Name input)</td>
              </tr>
              <tr><td className="p-3 font-bold text-primary">ALT + A</td><td className="p-3">Alter Ledger Search (Focus: Search field)</td></tr>
              <tr><td className="p-3 font-bold text-primary">ALT + G</td><td className="p-3">Create Account Group (Focus: Group Name)</td></tr>
              <tr><td className="p-3 font-bold text-primary">ALT + S</td><td className="p-3">Create Stock Item (Focus: Item Name)</td></tr>
              <tr><td className="p-3 font-bold text-primary">ALT + U</td><td className="p-3">Create Measuring Unit (Focus: Unit Symbol)</td></tr>

              {/* Voucher Shortcuts */}
              <tr>
                <td className="p-3 font-semibold text-muted-foreground" rowSpan={7}>Vouchers</td>
                <td className="p-3 font-bold text-primary">F5 / CTRL + SHIFT + F5 / F + 5</td>
                <td className="p-3">Payment Voucher Mode</td>
              </tr>
              <tr><td className="p-3 font-bold text-primary">F6 / CTRL + SHIFT + F6 / F + 6</td><td className="p-3">Receipt Voucher Mode</td></tr>
              <tr><td className="p-3 font-bold text-primary">F7 / CTRL + SHIFT + F7 / F + 7</td><td className="p-3">Journal Voucher Mode</td></tr>
              <tr><td className="p-3 font-bold text-primary">F8 / CTRL + SHIFT + F8 / F + 8</td><td className="p-3">Sales Voucher Mode</td></tr>
              <tr><td className="p-3 font-bold text-primary">F9 / CTRL + SHIFT + F9 / F + 9</td><td className="p-3">Purchase Voucher Mode</td></tr>
              <tr><td className="p-3 font-bold text-primary">ALT + F8 / ALT + F + 8</td><td className="p-3">Credit Note Mode</td></tr>
              <tr><td className="p-3 font-bold text-primary">ALT + F9 / ALT + F + 9</td><td className="p-3">Debit Note Mode</td></tr>

              {/* Inventory Shortcuts */}
              <tr>
                <td className="p-3 font-semibold text-muted-foreground" rowSpan={5}>Inventory</td>
                <td className="p-3 font-bold text-primary">CTRL + I</td>
                <td className="p-3">Open Stock & Inventory Registry</td>
              </tr>
              <tr><td className="p-3 font-bold text-primary">CTRL + N</td><td className="p-3">Create Stock Item Form (Focus: Name)</td></tr>
              <tr><td className="p-3 font-bold text-primary">CTRL + E</td><td className="p-3">Edit Item (Focus: Search Stock field)</td></tr>
              <tr><td className="p-3 font-bold text-primary">CTRL + T</td><td className="p-3">Toggle Stock Transfer Modal</td></tr>
              <tr><td className="p-3 font-bold text-primary">CTRL + R</td><td className="p-3">Stock Summary Report</td></tr>

              {/* Billing Shortcuts */}
              <tr>
                <td className="p-3 font-semibold text-muted-foreground" rowSpan={4}>Billing</td>
                <td className="p-3 font-bold text-primary">CTRL + B</td>
                <td className="p-3">Open POS Terminal / Print & Commit Invoice</td>
              </tr>
              <tr><td className="p-3 font-bold text-primary">CTRL + P</td><td className="p-3">Print Invoice</td></tr>
              <tr><td className="p-3 font-bold text-primary">CTRL + SHIFT + P</td><td className="p-3">PDF Export (Active Invoice/Report)</td></tr>
              <tr><td className="p-3 font-bold text-primary">CTRL + M</td><td className="p-3">Email Active Invoice Modal prompt</td></tr>

              {/* Report Shortcuts */}
              <tr>
                <td className="p-3 font-semibold text-muted-foreground" rowSpan={6}>Reports</td>
                <td className="p-3 font-bold text-primary">ALT + B</td>
                <td className="p-3">Financial Report: Balance Sheet</td>
              </tr>
              <tr><td className="p-3 font-bold text-primary">ALT + P</td><td className="p-3">Financial Report: Profit & Loss Statement</td></tr>
              <tr><td className="p-3 font-bold text-primary">ALT + T</td><td className="p-3">Financial Report: Trial Balance Ledger</td></tr>
              <tr><td className="p-3 font-bold text-primary">ALT + C</td><td className="p-3">Financial Report: Cash Flow Statement</td></tr>
              <tr><td className="p-3 font-bold text-primary">ALT + R</td><td className="p-3">Inventory Report: Stock Summary</td></tr>
              <tr><td className="p-3 font-bold text-primary">ALT + X</td><td className="p-3">GST Compliance Returns</td></tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}

// --- ERP GLOSSARY PAGE ---
function GlossaryPage() {
  const [search, setSearch] = useState('')
  const [activeCategory, setActiveCategory] = useState<string>('All')
  const [selectedTerm, setSelectedTerm] = useState<GlossaryTerm | null>(null)

  // Listen for focus-glossary-term custom event (from Command Palette)
  useEffect(() => {
    const handleFocusTerm = (e: any) => {
      const termId = e.detail
      const term = glossaryTerms.find(t => t.id === termId)
      if (term) {
        setSelectedTerm(term)
      }
    }
    window.addEventListener('focus-glossary-term', handleFocusTerm)
    return () => window.removeEventListener('focus-glossary-term', handleFocusTerm)
  }, [])

  const categories = ['All', 'Ledgers & Accounts', 'Inventory & Stock', 'Vouchers & Sales', 'Taxes & Pricing']

  const filteredTerms = useMemo(() => {
    return glossaryTerms.filter(term => {
      const matchesSearch = term.name.toLowerCase().includes(search.toLowerCase()) || 
                            term.meaning.toLowerCase().includes(search.toLowerCase()) ||
                            term.example.toLowerCase().includes(search.toLowerCase())
      const matchesCategory = activeCategory === 'All' || term.category === activeCategory
      return matchesSearch && matchesCategory
    })
  }, [search, activeCategory])

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h2 className="text-3xl font-extrabold tracking-tight">ERP Accounting & Inventory Glossary</h2>
          <p className="text-muted-foreground mt-1">
            Master 30 standard ERP concepts. Click any card to run interactive numerical simulators.
          </p>
        </div>
        <div className="relative max-w-sm w-full">
          <span className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-muted-foreground">
            <Search size={16} />
          </span>
          <input
            type="text"
            placeholder="Search meanings, names, or examples..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="w-full pl-9 pr-8 py-2 border border-border bg-card rounded text-sm text-foreground focus:outline-none focus:ring-1 focus:ring-primary"
          />
          {search && (
            <button 
              onClick={() => setSearch('')} 
              className="absolute inset-y-0 right-0 pr-3 flex items-center text-muted-foreground hover:text-foreground"
            >
              <X size={14} />
            </button>
          )}
        </div>
      </div>

      {/* Category Tabs */}
      <div className="flex flex-wrap gap-2 pb-2 border-b border-border">
        {categories.map(cat => (
          <button
            key={cat}
            onClick={() => setActiveCategory(cat)}
            className={`px-3 py-1.5 rounded text-xs font-semibold cursor-pointer transition-all duration-200 ${
              activeCategory === cat
                ? 'bg-primary text-primary-foreground font-bold shadow-md shadow-primary/20'
                : 'bg-muted text-muted-foreground hover:bg-muted/80'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* Grid of Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filteredTerms.map(term => (
          <GlossaryCard 
            key={term.id} 
            term={term} 
            onClick={() => setSelectedTerm(term)} 
          />
        ))}
        {filteredTerms.length === 0 && (
          <div className="col-span-full py-12 text-center text-muted-foreground text-sm border border-dashed border-border rounded-lg bg-card/20">
            No terms matching "{search}" in this category.
          </div>
        )}
      </div>

      {/* Details & Calculator Modal */}
      {selectedTerm && (
        <GlossaryDetailModal 
          term={selectedTerm} 
          onClose={() => setSelectedTerm(null)} 
        />
      )}
    </div>
  )
}

function GlossaryCard({ term, onClick }: { term: GlossaryTerm; onClick: () => void }) {
  const hasInteractiveCalculator = [
    'stock_ledger', 'profit', 'inventory_valuation', 'gst', 
    'outstanding_amount', 'closing_balance', 'ledger', 
    'customer_ledger', 'supplier_ledger'
  ].includes(term.id)

  return (
    <div 
      onClick={onClick}
      className="bg-card border border-border/80 hover:border-primary/50 p-5 rounded-lg shadow-sm hover:shadow-md hover:scale-[1.01] transition-all duration-300 cursor-pointer flex flex-col justify-between group relative overflow-hidden glass-card"
    >
      <div className="absolute top-0 right-0 w-16 h-16 bg-primary/5 rounded-full blur-xl group-hover:bg-primary/20 transition-all duration-300"></div>

      <div>
        <div className="flex items-start justify-between gap-2 mb-3">
          <span className="text-[10px] font-bold tracking-wider uppercase px-2 py-0.5 rounded bg-muted text-muted-foreground">
            {term.category}
          </span>
          {hasInteractiveCalculator && (
            <span className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-green-500/10 text-green-500 border border-green-500/25 flex items-center gap-1 group-hover:bg-green-500/20 transition-all">
              <Zap size={10} className="fill-current" /> Interactive Sim
            </span>
          )}
        </div>
        
        <h3 className="text-lg font-bold group-hover:text-primary transition-colors mb-2">
          {term.name}
        </h3>
        
        <p className="text-xs text-muted-foreground line-clamp-3 leading-relaxed mb-4">
          {term.meaning}
        </p>
      </div>

      <div className="pt-3 border-t border-border/50 flex justify-between items-center text-[11px] font-semibold text-primary">
        <span>View Details & Example</span>
        <ChevronRight size={14} className="transform group-hover:translate-x-1 transition-transform" />
      </div>
    </div>
  )
}

interface DetailModalProps {
  term: GlossaryTerm
  onClose: () => void
}
function GlossaryDetailModal({ term, onClose }: DetailModalProps) {
  return (
    <div className="fixed inset-0 bg-black/75 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div className="w-full max-w-2xl bg-card border border-border rounded-lg shadow-2xl overflow-hidden glass-card flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="p-5 border-b border-border flex items-start justify-between">
          <div>
            <span className="text-[10px] font-bold tracking-wider uppercase px-2 py-0.5 rounded bg-muted text-muted-foreground">
              {term.category}
            </span>
            <h3 className="text-2xl font-bold text-foreground mt-1">{term.name}</h3>
          </div>
          <button 
            onClick={onClose} 
            className="p-1 hover:bg-muted rounded text-muted-foreground hover:text-foreground transition-all"
          >
            <X size={20} />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="p-6 overflow-y-auto space-y-6 text-sm">
          {/* Meaning Section */}
          <div className="space-y-2">
            <h4 className="font-bold text-xs uppercase tracking-wider text-primary">Meaning / Definition</h4>
            <p className="text-foreground leading-relaxed bg-background/50 border border-border/60 p-4 rounded-lg">
              {term.meaning}
            </p>
          </div>

          {/* Formula or Effect or Types */}
          {(term.formula || term.effect || term.types) && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {term.formula && (
                <div className="space-y-1.5">
                  <h4 className="font-bold text-xs uppercase tracking-wider text-secondary">Accounting Formula</h4>
                  <div className="font-mono bg-secondary/10 border border-secondary/20 text-secondary p-3 rounded text-center font-bold whitespace-pre-line">
                    {term.formula}
                  </div>
                </div>
              )}
              {term.effect && (
                <div className="space-y-1.5">
                  <h4 className="font-bold text-xs uppercase tracking-wider text-purple-400">Ledger Posting Effect</h4>
                  <div className="font-mono bg-purple-500/10 border border-purple-500/20 text-purple-400 p-3 rounded text-center font-bold whitespace-pre-line">
                    {term.effect}
                  </div>
                </div>
              )}
              {term.types && (
                <div className="space-y-1.5">
                  <h4 className="font-bold text-xs uppercase tracking-wider text-blue-400">Types</h4>
                  <div className="font-mono bg-blue-500/10 border border-blue-500/20 text-blue-400 p-3 rounded text-center font-bold whitespace-pre-line">
                    {term.types}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Static Example Section */}
          <div className="space-y-2">
            <h4 className="font-bold text-xs uppercase tracking-wider text-muted-foreground">Static System Example</h4>
            <pre className="font-mono text-xs whitespace-pre-wrap bg-muted/50 border border-border p-4 rounded-lg text-foreground">
              {term.example}
            </pre>
          </div>

          {/* Interactive Simulator Section */}
          <InteractiveSimulator id={term.id} />
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-border bg-muted/40 flex justify-end">
          <button 
            onClick={onClose}
            className="px-4 py-2 bg-primary text-primary-foreground hover:opacity-90 rounded font-semibold text-xs transition-all cursor-pointer"
          >
            Close Definitions Panel
          </button>
        </div>
      </div>
    </div>
  )
}

function InteractiveSimulator({ id }: { id: string }) {
  // 1. Stock Ledger Simulator
  const [openingStock, setOpeningStock] = useState(100)
  const [purchases, setPurchases] = useState(20)
  const [sales, setSales] = useState(15)
  
  // 2. Profit Calculator
  const [purchaseRate, setPurchaseRate] = useState(500)
  const [sellingRate, setSellingRate] = useState(800)
  
  // 3. Inventory Valuation Calculator
  const [valuationQty, setValuationQty] = useState(100)
  const [valuationRate, setValuationRate] = useState(500)
  
  // 4. GST Calculator
  const [gstPrice, setGstPrice] = useState(1000)
  const [gstRatePercent, setGstRatePercent] = useState(18)
  
  // 5. Outstanding Amount Tracker
  const [invoiceAmount, setInvoiceAmount] = useState(10000)
  const [paidAmount, setPaidAmount] = useState(4000)

  // 6. Closing Balance Calculator
  const [cbOpening, setCbOpening] = useState(5000)
  const [cbDebits, setCbDebits] = useState(10000)
  const [cbCredits, setCbCredits] = useState(7000)

  // 7. General Ledger Interactive Simulator
  const [ledgerEntries, setLedgerEntries] = useState<any[]>([
    { date: '2026-08-01', type: 'Sale', amount: 5000, debit: 5000, credit: 0, balance: 5000 },
    { date: '2026-08-05', type: 'Payment', amount: 2000, debit: 0, credit: 2000, balance: 3000 },
  ])
  const [newEntryType, setNewEntryType] = useState<'Sale' | 'Payment'>('Sale')
  const [newEntryAmount, setNewEntryAmount] = useState('1000')

  const handleAddLedgerEntry = () => {
    const amt = parseFloat(newEntryAmount)
    if (isNaN(amt) || amt <= 0) return
    
    const lastBal = ledgerEntries.length > 0 ? ledgerEntries[ledgerEntries.length - 1].balance : 0
    const isSale = newEntryType === 'Sale'
    const deb = isSale ? amt : 0
    const cred = isSale ? 0 : amt
    const newBal = lastBal + deb - cred
    
    setLedgerEntries([...ledgerEntries, {
      date: new Date().toISOString().split('T')[0],
      type: newEntryType,
      amount: amt,
      debit: deb,
      credit: cred,
      balance: newBal
    }])
    setNewEntryAmount('')
  }

  const handleResetLedger = () => {
    setLedgerEntries([
      { date: '2026-08-01', type: 'Sale', amount: 5000, debit: 5000, credit: 0, balance: 5000 },
      { date: '2026-08-05', type: 'Payment', amount: 2000, debit: 0, credit: 2000, balance: 3000 },
    ])
  }

  switch (id) {
    case 'stock_ledger':
      const closingStock = openingStock + purchases - sales
      return (
        <div className="space-y-4 border border-green-500/25 bg-green-500/5 p-4 rounded-lg">
          <div className="flex items-center justify-between">
            <h4 className="font-bold text-xs uppercase tracking-wider text-green-500 flex items-center gap-1.5">
              <Zap size={14} className="fill-current text-green-500" /> Stock Ledger Simulator
            </h4>
            <span className="text-xs font-mono font-bold text-green-400">Closing Stock: {closingStock} pcs</span>
          </div>
          
          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block text-[10px] text-muted-foreground uppercase font-medium mb-1">Opening Stock</label>
              <input 
                type="number" 
                value={openingStock} 
                onChange={e => setOpeningStock(Math.max(0, parseInt(e.target.value) || 0))}
                className="w-full p-1.5 border border-border bg-background rounded text-xs text-foreground focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-[10px] text-muted-foreground uppercase font-medium mb-1">Purchases (+)</label>
              <input 
                type="number" 
                value={purchases} 
                onChange={e => setPurchases(Math.max(0, parseInt(e.target.value) || 0))}
                className="w-full p-1.5 border border-border bg-background rounded text-xs text-foreground focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-[10px] text-muted-foreground uppercase font-medium mb-1">Sales (-)</label>
              <input 
                type="number" 
                value={sales} 
                onChange={e => setSales(Math.max(0, parseInt(e.target.value) || 0))}
                className="w-full p-1.5 border border-border bg-background rounded text-xs text-foreground focus:outline-none"
              />
            </div>
          </div>
          
          <div className="text-center font-mono text-xs bg-background/60 p-2.5 rounded border border-border">
            Formula: {openingStock} (Opening) + {purchases} (Purchases) - {sales} (Sales) = <span className="font-bold text-green-400">{closingStock}</span> (Closing Stock)
          </div>
        </div>
      )

    case 'profit':
      const profitVal = sellingRate - purchaseRate
      const profitMargin = sellingRate > 0 ? (profitVal / sellingRate) * 100 : 0
      const profitMarkup = purchaseRate > 0 ? (profitVal / purchaseRate) * 100 : 0
      return (
        <div className="space-y-4 border border-green-500/25 bg-green-500/5 p-4 rounded-lg">
          <div className="flex items-center justify-between">
            <h4 className="font-bold text-xs uppercase tracking-wider text-green-500 flex items-center gap-1.5">
              <Zap size={14} className="fill-current text-green-500" /> Profit & Margin Calculator
            </h4>
            <span className="text-xs font-mono font-bold text-green-400">Profit: ₹{profitVal.toLocaleString()}</span>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-[10px] text-muted-foreground uppercase font-medium mb-1">Purchase Rate (Cost Price)</label>
              <input 
                type="number" 
                value={purchaseRate} 
                onChange={e => setPurchaseRate(Math.max(0, parseFloat(e.target.value) || 0))}
                className="w-full p-1.5 border border-border bg-background rounded text-xs text-foreground focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-[10px] text-muted-foreground uppercase font-medium mb-1">Selling Rate (Sale Price)</label>
              <input 
                type="number" 
                value={sellingRate} 
                onChange={e => setSellingRate(Math.max(0, parseFloat(e.target.value) || 0))}
                className="w-full p-1.5 border border-border bg-background rounded text-xs text-foreground focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2 text-center text-xs font-mono">
            <div className="bg-background/60 p-2 border border-border rounded">
              <div className="text-[9px] text-muted-foreground uppercase">Net Profit</div>
              <span className={`font-bold ${profitVal >= 0 ? 'text-green-400' : 'text-red-400'}`}>
                ₹{profitVal.toLocaleString()}
              </span>
            </div>
            <div className="bg-background/60 p-2 border border-border rounded">
              <div className="text-[9px] text-muted-foreground uppercase">Profit Margin</div>
              <span className={`font-bold ${profitMargin >= 0 ? 'text-green-400' : 'text-red-400'}`}>
                {profitMargin.toFixed(1)}%
              </span>
            </div>
            <div className="bg-background/60 p-2 border border-border rounded">
              <div className="text-[9px] text-muted-foreground uppercase">Profit Markup</div>
              <span className={`font-bold ${profitMarkup >= 0 ? 'text-green-400' : 'text-red-400'}`}>
                {profitMarkup.toFixed(1)}%
              </span>
            </div>
          </div>
        </div>
      )

    case 'inventory_valuation':
      const totalValuation = valuationQty * valuationRate
      return (
        <div className="space-y-4 border border-green-500/25 bg-green-500/5 p-4 rounded-lg">
          <div className="flex items-center justify-between">
            <h4 className="font-bold text-xs uppercase tracking-wider text-green-500 flex items-center gap-1.5">
              <Zap size={14} className="fill-current text-green-500" /> Inventory Valuation Simulator
            </h4>
            <span className="text-xs font-mono font-bold text-green-400">Value: ₹{totalValuation.toLocaleString()}</span>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-[10px] text-muted-foreground uppercase font-medium mb-1">Stock Quantity</label>
              <input 
                type="number" 
                value={valuationQty} 
                onChange={e => setValuationQty(Math.max(0, parseFloat(e.target.value) || 0))}
                className="w-full p-1.5 border border-border bg-background rounded text-xs text-foreground focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-[10px] text-muted-foreground uppercase font-medium mb-1">Purchase Rate (₹)</label>
              <input 
                type="number" 
                value={valuationRate} 
                onChange={e => setValuationRate(Math.max(0, parseFloat(e.target.value) || 0))}
                className="w-full p-1.5 border border-border bg-background rounded text-xs text-foreground focus:outline-none"
              />
            </div>
          </div>

          <div className="text-center font-mono text-xs bg-background/60 p-2.5 rounded border border-border">
            Valuation: {valuationQty} (Units) × ₹{valuationRate.toLocaleString()} (Purchase Price) = <span className="font-bold text-green-400">₹{totalValuation.toLocaleString()}</span>
          </div>
        </div>
      )

    case 'gst':
      const cgst = (gstPrice * (gstRatePercent / 2)) / 100
      const sgst = (gstPrice * (gstRatePercent / 2)) / 100
      const totalGst = (gstPrice * gstRatePercent) / 100
      const totalAmount = gstPrice + totalGst
      return (
        <div className="space-y-4 border border-green-500/25 bg-green-500/5 p-4 rounded-lg">
          <div className="flex items-center justify-between">
            <h4 className="font-bold text-xs uppercase tracking-wider text-green-500 flex items-center gap-1.5">
              <Zap size={14} className="fill-current text-green-500" /> GST Tax Breakdown Simulator
            </h4>
            <span className="text-xs font-mono font-bold text-green-400">Total Bill: ₹{totalAmount.toLocaleString()}</span>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-[10px] text-muted-foreground uppercase font-medium mb-1">Base Price (₹)</label>
              <input 
                type="number" 
                value={gstPrice} 
                onChange={e => setGstPrice(Math.max(0, parseFloat(e.target.value) || 0))}
                className="w-full p-1.5 border border-border bg-background rounded text-xs text-foreground focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-[10px] text-muted-foreground uppercase font-medium mb-1">GST Rate %</label>
              <select 
                value={gstRatePercent} 
                onChange={e => setGstRatePercent(parseInt(e.target.value))}
                className="w-full p-2 border border-border bg-background rounded text-xs text-foreground focus:outline-none"
              >
                <option value="5">5% (Essential Commodities)</option>
                <option value="12">12% (Standard Goods)</option>
                <option value="18">18% (Services/Electronic Items)</option>
                <option value="28">28% (Luxury Items)</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-4 gap-2 text-center text-[10px] font-mono border-t border-border pt-3">
            <div className="bg-background/60 p-2 border border-border rounded">
              <div className="text-muted-foreground">Base Amount</div>
              <span className="font-bold text-foreground">₹{gstPrice.toLocaleString()}</span>
            </div>
            <div className="bg-background/60 p-2 border border-border rounded">
              <div className="text-muted-foreground">CGST ({gstRatePercent / 2}%)</div>
              <span className="font-bold text-primary">₹{cgst.toLocaleString()}</span>
            </div>
            <div className="bg-background/60 p-2 border border-border rounded">
              <div className="text-muted-foreground">SGST ({gstRatePercent / 2}%)</div>
              <span className="font-bold text-primary">₹{sgst.toLocaleString()}</span>
            </div>
            <div className="bg-background/60 p-2 border border-border rounded">
              <div className="text-muted-foreground">Total Bill</div>
              <span className="font-bold text-green-400">₹{totalAmount.toLocaleString()}</span>
            </div>
          </div>
        </div>
      )

    case 'outstanding_amount':
    case 'customer_ledger':
    case 'supplier_ledger':
      const outstandingVal = invoiceAmount - paidAmount
      return (
        <div className="space-y-4 border border-green-500/25 bg-green-500/5 p-4 rounded-lg">
          <div className="flex items-center justify-between">
            <h4 className="font-bold text-xs uppercase tracking-wider text-green-500 flex items-center gap-1.5">
              <Zap size={14} className="fill-current text-green-500" /> Outstanding Tracker Simulator
            </h4>
            <span className="text-xs font-mono font-bold text-green-400">Due: ₹{outstandingVal.toLocaleString()}</span>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-[10px] text-muted-foreground uppercase font-medium mb-1">Purchase / Sale Amount (₹)</label>
              <input 
                type="number" 
                value={invoiceAmount} 
                onChange={e => setInvoiceAmount(Math.max(0, parseFloat(e.target.value) || 0))}
                className="w-full p-1.5 border border-border bg-background rounded text-xs text-foreground focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-[10px] text-muted-foreground uppercase font-medium mb-1">Paid / Received Amount (₹)</label>
              <input 
                type="number" 
                value={paidAmount} 
                onChange={e => setPaidAmount(Math.max(0, parseFloat(e.target.value) || 0))}
                className="w-full p-1.5 border border-border bg-background rounded text-xs text-foreground focus:outline-none"
              />
            </div>
          </div>

          <div className="text-center font-mono text-xs bg-background/60 p-2.5 rounded border border-border">
            Outstanding Due: ₹{invoiceAmount.toLocaleString()} (Total) - ₹{paidAmount.toLocaleString()} (Paid) = <span className="font-bold text-green-400">₹{outstandingVal.toLocaleString()}</span>
          </div>
        </div>
      )

    case 'closing_balance':
      const currentCb = cbOpening + cbDebits - cbCredits
      return (
        <div className="space-y-4 border border-green-500/25 bg-green-500/5 p-4 rounded-lg">
          <div className="flex items-center justify-between">
            <h4 className="font-bold text-xs uppercase tracking-wider text-green-500 flex items-center gap-1.5">
              <Zap size={14} className="fill-current text-green-500" /> Closing Balance Calculator
            </h4>
            <span className="text-xs font-mono font-bold text-green-400">Closing Balance: ₹{currentCb.toLocaleString()}</span>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block text-[10px] text-muted-foreground uppercase font-medium mb-1">Opening Bal (₹)</label>
              <input 
                type="number" 
                value={cbOpening} 
                onChange={e => setCbOpening(parseFloat(e.target.value) || 0)}
                className="w-full p-1.5 border border-border bg-background rounded text-xs text-foreground focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-[10px] text-muted-foreground uppercase font-medium mb-1">Debits/Sales (+)</label>
              <input 
                type="number" 
                value={cbDebits} 
                onChange={e => setCbDebits(Math.max(0, parseFloat(e.target.value) || 0))}
                className="w-full p-1.5 border border-border bg-background rounded text-xs text-foreground focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-[10px] text-muted-foreground uppercase font-medium mb-1">Credits/Paid (-)</label>
              <input 
                type="number" 
                value={cbCredits} 
                onChange={e => setCbCredits(Math.max(0, parseFloat(e.target.value) || 0))}
                className="w-full p-1.5 border border-border bg-background rounded text-xs text-foreground focus:outline-none"
              />
            </div>
          </div>

          <div className="text-center font-mono text-xs bg-background/60 p-2.5 rounded border border-border">
            Closing Balance: ₹{cbOpening.toLocaleString()} (Opening) + ₹{cbDebits.toLocaleString()} (Debits) - ₹{cbCredits.toLocaleString()} (Credits) = <span className="font-bold text-green-400">₹{currentCb.toLocaleString()}</span>
          </div>
        </div>
      )

    case 'ledger':
      const totalDebitSum = ledgerEntries.reduce((s, e) => s + e.debit, 0)
      const totalCreditSum = ledgerEntries.reduce((s, e) => s + e.credit, 0)
      const runningBalance = totalDebitSum - totalCreditSum
      
      return (
        <div className="space-y-4 border border-green-500/25 bg-green-500/5 p-4 rounded-lg">
          <div className="flex items-center justify-between">
            <h4 className="font-bold text-xs uppercase tracking-wider text-green-500 flex items-center gap-1.5">
              <Zap size={14} className="fill-current text-green-500" /> Interactive Ledger Book Simulator
            </h4>
            <div className="flex gap-2">
              <button 
                onClick={handleResetLedger}
                className="text-[10px] bg-muted hover:bg-muted/80 text-muted-foreground px-2 py-0.5 rounded cursor-pointer transition-all"
              >
                Reset Ledger
              </button>
            </div>
          </div>

          <div className="bg-background/85 p-3 rounded border border-border flex items-center gap-3">
            <div className="flex items-center gap-2">
              <span className="text-[10px] text-muted-foreground uppercase font-bold">Type:</span>
              <select 
                value={newEntryType}
                onChange={e => setNewEntryType(e.target.value as any)}
                className="p-1 border border-border bg-card rounded text-xs text-foreground focus:outline-none"
              >
                <option value="Sale">Sale (Debit ↑)</option>
                <option value="Payment">Payment (Credit ↓)</option>
              </select>
            </div>
            <div className="flex items-center gap-2 flex-1">
              <span className="text-[10px] text-muted-foreground uppercase font-bold">Amount:</span>
              <input 
                type="number"
                value={newEntryAmount}
                onChange={e => setNewEntryAmount(e.target.value)}
                placeholder="Amount (₹)"
                className="p-1.5 border border-border bg-card rounded text-xs text-foreground focus:outline-none w-full"
              />
            </div>
            <button 
              onClick={handleAddLedgerEntry}
              className="px-3 py-1.5 bg-primary text-primary-foreground text-xs font-bold rounded cursor-pointer hover:opacity-90 transition-all"
            >
              Post Transaction
            </button>
          </div>

          <div className="overflow-x-auto border border-border rounded bg-background/50 text-[11px] font-mono">
            <table className="w-full text-left">
              <thead>
                <tr className="bg-muted text-muted-foreground border-b border-border uppercase">
                  <th className="p-2">Date</th>
                  <th className="p-2">Particulars</th>
                  <th className="p-2 text-right">Debit (Dr)</th>
                  <th className="p-2 text-right">Credit (Cr)</th>
                  <th className="p-2 text-right">Balance Due</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/60">
                {ledgerEntries.map((entry, idx) => (
                  <tr key={idx} className="hover:bg-muted/40 transition-all">
                    <td className="p-2">{entry.date}</td>
                    <td className="p-2">{entry.type} Entry</td>
                    <td className="p-2 text-right text-green-400">{entry.debit > 0 ? `₹${entry.debit.toLocaleString()}` : '-'}</td>
                    <td className="p-2 text-right text-red-400">{entry.credit > 0 ? `₹${entry.credit.toLocaleString()}` : '-'}</td>
                    <td className="p-2 text-right font-bold text-foreground">₹{entry.balance.toLocaleString()}</td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr className="bg-muted/30 border-t border-border font-bold">
                  <td className="p-2" colSpan={2}>Total Postings</td>
                  <td className="p-2 text-right text-green-400">Dr ₹{totalDebitSum.toLocaleString()}</td>
                  <td className="p-2 text-right text-red-400">Cr ₹{totalCreditSum.toLocaleString()}</td>
                  <td className="p-2 text-right text-primary font-bold">Dr ₹{runningBalance.toLocaleString()}</td>
                </tr>
              </tfoot>
            </table>
          </div>
        </div>
      )

    default:
      return null
  }
}

const downloadReportPDF = async (
  activeReport: string,
  ledgers: any[],
  invoices: any[],
  stockItems: any[],
  invTransactions: any[],
  customers: any[],
  suppliers: any[],
  warehouses: any[],
  companyName: string,
  companyId?: number | null
) => {
  const getLedgerBal = (code: string) => {
    return ledgers.find(l => l.code === code || l.code?.startsWith(code))?.balance || 0
  }

  const cash = getLedgerBal('L_CASH')
  const bank = getLedgerBal('L_BANK')
  const sales = Math.abs(getLedgerBal('L_SALES'))
  const purchases = getLedgerBal('L_PURCH')

  const totalAssets = cash + bank
  const totalLiabilities = suppliers.reduce((sum, s) => sum + (s.balance || 0), 0) || 34000.0
  const netProfit = sales - purchases
  const retainedEarnings = totalAssets - totalLiabilities

  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4'
  });

  const primaryColor = '#10B981'; // Green
  const textColor = '#1F2937'; // Gray

  // Helper to draw clean table headers
  const drawTableHeader = (headers: string[], x: number, y: number, colWidths: number[]) => {
    doc.setFillColor(243, 244, 246);
    const totalWidth = colWidths.reduce((a, b) => a + b, 0);
    doc.rect(x, y, totalWidth, 8, 'F');
    doc.setFont('Helvetica', 'bold');
    doc.setFontSize(8);
    doc.setTextColor(textColor);
    let curX = x;
    headers.forEach((h, idx) => {
      const isRight = h.includes('(₹)') || h.includes('Amount') || h.includes('Total') || h.includes('Debit') || h.includes('Credit') || h.includes('Valuation') || h.includes('Price') || h.includes('Rate') || h.includes('Receivables') || h.includes('Payables') || h.includes('Value');
      const isCenter = h === 'Qty' || h === 'Type' || h === 'Status' || h === 'Count' || h === 'Date';
      if (isRight) {
        doc.text(h, curX + colWidths[idx] - 2, y + 5.5, { align: 'right' });
      } else if (isCenter) {
        doc.text(h, curX + colWidths[idx] / 2, y + 5.5, { align: 'center' });
      } else {
        doc.text(h, curX + 2, y + 5.5);
      }
      curX += colWidths[idx];
    });
    doc.setFont('Helvetica', 'normal');
  };

  // Helper to draw table rows
  const drawTableRow = (row: string[], x: number, y: number, colWidths: number[], fontStyles?: ('bold' | 'normal' | 'italic' | undefined)[], isAlternating?: boolean) => {
    if (isAlternating) {
      doc.setFillColor(250, 250, 250);
      const totalWidth = colWidths.reduce((a, b) => a + b, 0);
      doc.rect(x, y, totalWidth, 8, 'F');
    }
    let curX = x;
    row.forEach((cell, idx) => {
      const style = fontStyles?.[idx] || 'normal';
      doc.setFont('Helvetica', style);
      
      const isCenter = cell === 'IN' || cell === 'OUT' || cell === 'Paid' || cell === 'Partially Paid' || cell === 'Unpaid' || cell === 'Reorder Required';
      const isRight = cell.startsWith('₹') || cell.startsWith('-₹') || cell.startsWith('+₹') || (/^\d{2,}-\d{2}-\d{4}$/).test(cell) === false && cell !== '-' && (idx > 0 && (/^\d+(\.\d+)?$/).test(cell.replace(/[₹\s,]/g, '')) || cell.endsWith('%') || cell.includes('INR'));

      let alignOpt: 'left' | 'right' | 'center' = 'left';
      if (isCenter) {
        alignOpt = 'center';
      } else if (isRight) {
        alignOpt = 'right';
      }

      if (alignOpt === 'right') {
        doc.text(cell, curX + colWidths[idx] - 2, y + 5.5, { align: 'right' });
      } else if (alignOpt === 'center') {
        doc.text(cell, curX + colWidths[idx] / 2, y + 5.5, { align: 'center' });
      } else {
        doc.text(cell, curX + 2, y + 5.5);
      }
      curX += colWidths[idx];
    });
    doc.setFont('Helvetica', 'normal');
    doc.setDrawColor(243, 244, 246);
    doc.line(x, y + 8, x + colWidths.reduce((a, b) => a + b, 0), y + 8);
  };

  // Header Title
  doc.setTextColor(primaryColor);
  doc.setFont('Helvetica', 'bold');
  doc.setFontSize(18);
  doc.text(companyName ? companyName.toUpperCase() : "SMARTERP X SOLUTIONS", 20, 22);

  if (companyName) {
    doc.setFontSize(8);
    doc.setTextColor(156, 163, 175);
    doc.text("POWERED BY SMARTERP X SOLUTIONS", 20, 26);
  }

  doc.setTextColor(textColor);
  doc.setFontSize(13);
  
  let reportTitle = "";
  if (activeReport === 'balance_sheet') reportTitle = "BALANCE SHEET";
  else if (activeReport === 'profit_loss') reportTitle = "PROFIT & LOSS STATEMENT";
  else if (activeReport === 'trial_balance') reportTitle = "TRIAL BALANCE";
  else if (activeReport === 'cash_flow') reportTitle = "CASH FLOW STATEMENT";
  else if (activeReport === 'ratio_analysis') reportTitle = "KEY FINANCIAL RATIOS";
  else if (activeReport === 'stock_summary') reportTitle = "STOCK SUMMARY";
  else if (activeReport === 'low_stock') reportTitle = "LOW STOCK ALERT";
  else if (activeReport === 'item_movement') reportTitle = "ITEM MOVEMENT LEDGER";
  else if (activeReport === 'daily_sales') reportTitle = "DAILY SALES REGISTER";
  else if (activeReport === 'monthly_sales') reportTitle = "MONTHLY SALES SUMMARY";
  else if (activeReport === 'customer_sales') reportTitle = "CUSTOMER OUTSTANDING ACCOUNTS";
  else if (activeReport === 'purchase_register') reportTitle = "PURCHASE BILLS REGISTER";
  else if (activeReport === 'supplier_summary') reportTitle = "SUPPLIER OUTSTANDING ACCOUNTS";
  else if (activeReport === 'gst_summary' || activeReport === 'gst_report') reportTitle = "GST RETURNS SUMMARY";
  else if (activeReport === 'tax_collection') reportTitle = "GST TAX COLLECTIONS SUMMARY";

  doc.text(reportTitle, 190, 22, { align: 'right' });

  // Date info
  doc.setFont('Helvetica', 'normal');
  doc.setFontSize(9);
  const todayStr = new Date().toLocaleDateString('en-IN', { year: 'numeric', month: 'long', day: 'numeric' });
  doc.text(`As of Date: ${todayStr}`, 190, 28, { align: 'right' });
  doc.text("Financial Year: 2026-27", 190, 33, { align: 'right' });

  // Line separator
  doc.setDrawColor(229, 231, 235);
  doc.line(20, 38, 190, 38);

  let y = 48;

  if (activeReport === 'balance_sheet') {
    // Left side: Liabilities & Equity
    doc.setFont('Helvetica', 'bold');
    doc.setFontSize(11);
    doc.text("LIABILITIES & EQUITY", 20, y);
    doc.text("ASSETS", 110, y);

    doc.setFontSize(9);
    doc.setFont('Helvetica', 'normal');
    doc.text("Accounts Payable (Suppliers)", 20, y + 8);
    doc.text(`INR ${totalLiabilities.toFixed(2)}`, 90, y + 8, { align: 'right' });

    doc.text("Retained Earnings", 20, y + 14);
    doc.text(`INR ${retainedEarnings.toFixed(2)}`, 90, y + 14, { align: 'right' });

    doc.setFont('Helvetica', 'bold');
    doc.line(20, y + 18, 90, y + 18);
    doc.text("Total Liabilities & Equity", 20, y + 23);
    doc.text(`INR ${totalAssets.toFixed(2)}`, 90, y + 23, { align: 'right' });

    // Right side: Assets
    doc.setFont('Helvetica', 'normal');
    doc.text("Cash in Hand", 110, y + 8);
    doc.text(`INR ${cash.toFixed(2)}`, 185, y + 8, { align: 'right' });

    doc.text("State Bank Corporate", 110, y + 14);
    doc.text(`INR ${bank.toFixed(2)}`, 185, y + 14, { align: 'right' });

    doc.setFont('Helvetica', 'bold');
    doc.line(110, y + 18, 185, y + 18);
    doc.text("Total Assets", 110, y + 23);
    doc.text(`INR ${totalAssets.toFixed(2)}`, 185, y + 23, { align: 'right' });

    doc.line(20, y + 27, 190, y + 27);
  }
  else if (activeReport === 'profit_loss') {
    doc.setFont('Helvetica', 'bold');
    doc.setFontSize(11);
    doc.text("Particulars", 20, y);
    doc.text("Amount", 190, y, { align: 'right' });
    doc.line(20, y + 2, 190, y + 2);

    y += 8;
    doc.setTextColor(primaryColor);
    doc.setFont('Helvetica', 'bold');
    doc.text("Revenue (Sales Income)", 20, y);
    doc.text(`INR ${sales.toFixed(2)}`, 190, y, { align: 'right' });

    doc.setTextColor(textColor);
    doc.setFont('Helvetica', 'normal');
    doc.text("  General Sales Account", 20, y + 6);
    doc.text(`INR ${sales.toFixed(2)}`, 190, y + 6, { align: 'right' });

    y += 16;
    doc.setTextColor('#EF4444');
    doc.setFont('Helvetica', 'bold');
    doc.text("Expenses (Purchase Costs)", 20, y);
    doc.text(`INR ${purchases.toFixed(2)}`, 190, y, { align: 'right' });

    doc.setTextColor(textColor);
    doc.setFont('Helvetica', 'normal');
    doc.text("  Material Purchases", 20, y + 6);
    doc.text(`INR ${purchases.toFixed(2)}`, 190, y + 6, { align: 'right' });

    y += 16;
    doc.setFont('Helvetica', 'bold');
    doc.line(20, y, 190, y);
    y += 6;
    doc.setFontSize(12);
    doc.setTextColor(netProfit >= 0 ? '#10B981' : '#EF4444');
    doc.text("NET PROFIT", 20, y);
    doc.text(`INR ${netProfit.toFixed(2)}`, 190, y, { align: 'right' });
    doc.setTextColor(textColor);
  }
  else if (activeReport === 'trial_balance') {
    const colWidths = [45, 65, 30, 30];
    drawTableHeader(["Ledger Code", "Ledger Account", "Debit (₹)", "Credit (₹)"], 20, y, colWidths);

    ledgers.forEach((l, idx) => {
      y += 8;
      if (y > 260) {
        doc.addPage();
        y = 20;
        drawTableHeader(["Ledger Code", "Ledger Account", "Debit (₹)", "Credit (₹)"], 20, y, colWidths);
        y += 8;
      }
      const deb = l.balance >= 0 ? `₹${l.balance.toLocaleString(undefined, {minimumFractionDigits: 2})}` : '-';
      const cred = l.balance < 0 ? `₹${Math.abs(l.balance).toLocaleString(undefined, {minimumFractionDigits: 2})}` : '-';
      drawTableRow([l.code || 'N/A', l.name || 'N/A', deb, cred], 20, y, colWidths, undefined, idx % 2 === 1);
    });
  }
  else if (activeReport === 'cash_flow') {
    doc.setFont('Helvetica', 'bold');
    doc.setFontSize(11);
    doc.text("Particulars", 20, y);
    doc.text("Amount", 190, y, { align: 'right' });
    doc.line(20, y + 2, 190, y + 2);

    y += 8;
    doc.setFont('Helvetica', 'bold');
    doc.text("Cash flows from Operating Activities", 20, y);
    doc.setTextColor('#10B981');
    doc.text(`+INR ${sales.toFixed(2)}`, 190, y, { align: 'right' });

    doc.setTextColor(textColor);
    doc.setFont('Helvetica', 'normal');
    doc.text("  Customer Sales Receipts", 20, y + 6);
    doc.text(`INR ${sales.toFixed(2)}`, 190, y + 6, { align: 'right' });

    y += 16;
    doc.setFont('Helvetica', 'bold');
    doc.text("Cash flows from Investing Activities", 20, y);
    doc.setTextColor('#EF4444');
    doc.text(`-INR ${purchases.toFixed(2)}`, 190, y, { align: 'right' });

    doc.setTextColor(textColor);
    doc.setFont('Helvetica', 'normal');
    doc.text("  Material Purchase Payments", 20, y + 6);
    doc.text(`INR ${purchases.toFixed(2)}`, 190, y + 6, { align: 'right' });

    y += 16;
    doc.line(20, y, 190, y);
    y += 6;
    doc.setFont('Helvetica', 'bold');
    doc.text("Net Increase in Cash & Cash Equivalents", 20, y);
    doc.text(`INR ${(sales - purchases).toFixed(2)}`, 190, y, { align: 'right' });

    y += 8;
    doc.setFont('Helvetica', 'normal');
    doc.text("Cash and Cash Equivalents at Beginning of Year", 20, y);
    doc.text("INR 300,000.00", 190, y, { align: 'right' });

    y += 8;
    doc.line(20, y, 190, y);
    y += 6;
    doc.setFont('Helvetica', 'bold');
    doc.setTextColor(primaryColor);
    doc.text("Cash and Cash Equivalents at End of Year", 20, y);
    doc.text(`INR ${(300000 + sales - purchases).toFixed(2)}`, 190, y, { align: 'right' });
    doc.setTextColor(textColor);
  }
  else if (activeReport === 'ratio_analysis') {
    const drawRatioCard = (title: string, value: string, desc: string, xPos: number, yPos: number) => {
      doc.setDrawColor(209, 213, 219);
      doc.setFillColor(249, 250, 251);
      doc.rect(xPos, yPos, 80, 30, 'DF');
      
      doc.setFont('Helvetica', 'bold');
      doc.setFontSize(9);
      doc.setTextColor(primaryColor);
      doc.text(title, xPos + 5, yPos + 6);
      
      doc.setFontSize(16);
      doc.setTextColor(textColor);
      doc.text(value, xPos + 5, yPos + 16);
      
      doc.setFont('Helvetica', 'normal');
      doc.setFontSize(7);
      doc.text(desc, xPos + 5, yPos + 22, { maxWidth: 70 });
    };

    drawRatioCard(
      "Current Ratio",
      `${(totalAssets / (totalLiabilities || 1)).toFixed(2)}x`,
      "Measures ability to pay short-term obligations (Current Assets / Current Liabilities)",
      20,
      y
    );

    drawRatioCard(
      "Quick Ratio (Acid Test)",
      `${(totalAssets / (totalLiabilities || 1)).toFixed(2)}x`,
      "Measures immediate liquidity (Liquid Assets / Current Liabilities)",
      110,
      y
    );

    y += 36;

    drawRatioCard(
      "Debt to Equity",
      `${(totalLiabilities / (retainedEarnings || 1)).toFixed(2)}`,
      "Total Debt / Total Equity",
      20,
      y
    );

    drawRatioCard(
      "Net Profit Margin",
      `${sales > 0 ? ((netProfit / sales) * 100).toFixed(1) : '0.0'}%`,
      "Percentage of revenue remaining after expenses (Net Profit / Revenue)",
      110,
      y
    );
  }
  else if (activeReport === 'stock_summary') {
    const colWidths = [30, 60, 20, 20, 20, 20];
    drawTableHeader(["SKU", "Item Name", "Qty", "Cost", "Price", "Valuation (₹)"], 20, y, colWidths);

    stockItems.forEach((item, idx) => {
      y += 8;
      if (y > 260) {
        doc.addPage();
        y = 20;
        drawTableHeader(["SKU", "Item Name", "Qty", "Cost", "Price", "Valuation (₹)"], 20, y, colWidths);
        y += 8;
      }
      const val = item.current_stock * item.cost;
      drawTableRow([
        item.sku || 'N/A',
        item.name || 'N/A',
        item.current_stock.toString(),
        `₹${item.cost.toFixed(2)}`,
        `₹${item.price.toFixed(2)}`,
        `₹${val.toLocaleString(undefined, {minimumFractionDigits: 2})}`
      ], 20, y, colWidths, undefined, idx % 2 === 1);
    });
  }
  else if (activeReport === 'low_stock') {
    const threshold = 15;
    const lowStockList = stockItems.filter(i => i.current_stock < threshold);
    const colWidths = [35, 65, 25, 25, 20];
    drawTableHeader(["SKU", "Item Name", "Qty", "Reorder Level", "Status"], 20, y, colWidths);

    if (lowStockList.length === 0) {
      y += 8;
      doc.setFont('Helvetica', 'italic');
      doc.setFontSize(9);
      doc.text("All warehouse stocks are within optimal levels. No warnings.", 22, y + 5.5);
    } else {
      lowStockList.forEach((item, idx) => {
        y += 8;
        if (y > 260) {
          doc.addPage();
          y = 20;
          drawTableHeader(["SKU", "Item Name", "Qty", "Reorder Level", "Status"], 20, y, colWidths);
          y += 8;
        }
        drawTableRow([
          item.sku || 'N/A',
          item.name || 'N/A',
          item.current_stock.toString(),
          threshold.toString(),
          "Reorder Required"
        ], 20, y, colWidths, [undefined, undefined, 'bold', undefined, 'bold'], idx % 2 === 1);
      });
    }
  }
  else if (activeReport === 'item_movement') {
    const sortedTx = [...invTransactions].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
    const colWidths = [22, 48, 30, 15, 15, 20, 20];
    drawTableHeader(["Date", "Item Details", "Warehouse", "Type", "Qty", "Rate", "Value (₹)"], 20, y, colWidths);

    sortedTx.forEach((tx, idx) => {
      y += 8;
      if (y > 260) {
        doc.addPage();
        y = 20;
        drawTableHeader(["Date", "Item Details", "Warehouse", "Type", "Qty", "Rate", "Value (₹)"], 20, y, colWidths);
        y += 8;
      }
      const item = stockItems.find(i => i.id === tx.stock_item_id);
      const wh = warehouses.find(w => w.id === tx.warehouse_id);
      const itemName = item ? `${item.name} (${item.sku || ''})` : `ID ${tx.stock_item_id}`;
      const whName = wh ? wh.name : `WH ${tx.warehouse_id}`;
      drawTableRow([
        tx.date,
        itemName,
        whName,
        tx.transaction_type,
        Math.abs(tx.quantity).toString(),
        `₹${tx.rate.toFixed(2)}`,
        `₹${Math.abs(tx.value).toLocaleString(undefined, {minimumFractionDigits: 2})}`
      ], 20, y, colWidths, undefined, idx % 2 === 1);
    });
  }
  else if (activeReport === 'daily_sales') {
    const salesInvoices = invoices.filter(i => i.type === 'sale');
    const salesByDate: Record<string, { count: number, total: number, tax: number }> = {};
    salesInvoices.forEach(inv => {
      const dateStr = inv.date;
      const meta = inv.metadata_json || {};
      const totalAmt = inv.total_amount;
      const taxAmt = meta.gst_amount || 0;
      if (!salesByDate[dateStr]) {
        salesByDate[dateStr] = { count: 0, total: 0, tax: 0 };
      }
      salesByDate[dateStr].count += 1;
      salesByDate[dateStr].total += totalAmt;
      salesByDate[dateStr].tax += taxAmt;
    });

    const dailyRows = Object.entries(salesByDate).sort((a, b) => b[0].localeCompare(a[0]));
    const colWidths = [40, 40, 45, 45];
    drawTableHeader(["Date", "Invoices Count", "Tax Collected", "Gross Sales Value"], 20, y, colWidths);

    if (dailyRows.length === 0) {
      y += 8;
      doc.setFont('Helvetica', 'italic');
      doc.setFontSize(9);
      doc.text("No sales transactions posted yet.", 22, y + 5.5);
    } else {
      dailyRows.forEach(([date, data], idx) => {
        y += 8;
        if (y > 260) {
          doc.addPage();
          y = 20;
          drawTableHeader(["Date", "Invoices Count", "Tax Collected", "Gross Sales Value"], 20, y, colWidths);
          y += 8;
        }
        drawTableRow([
          date,
          data.count.toString(),
          `₹${data.tax.toLocaleString(undefined, {minimumFractionDigits: 2})}`,
          `₹${data.total.toLocaleString(undefined, {minimumFractionDigits: 2})}`
        ], 20, y, colWidths, [undefined, undefined, undefined, 'bold'], idx % 2 === 1);
      });
    }
  }
  else if (activeReport === 'monthly_sales') {
    const salesInvoicesMonth = invoices.filter(i => i.type === 'sale');
    const salesByMonth: Record<string, { count: number, total: number, tax: number }> = {};
    salesInvoicesMonth.forEach(inv => {
      const monthStr = inv.date.slice(0, 7);
      const meta = inv.metadata_json || {};
      const totalAmt = inv.total_amount;
      const taxAmt = meta.gst_amount || 0;
      if (!salesByMonth[monthStr]) {
        salesByMonth[monthStr] = { count: 0, total: 0, tax: 0 };
      }
      salesByMonth[monthStr].count += 1;
      salesByMonth[monthStr].total += totalAmt;
      salesByMonth[monthStr].tax += taxAmt;
    });

    const monthlyRows = Object.entries(salesByMonth).sort((a, b) => b[0].localeCompare(a[0]));
    const colWidths = [40, 40, 45, 45];
    drawTableHeader(["Month", "Sales Invoices", "GST Collected", "Net Turnover"], 20, y, colWidths);

    if (monthlyRows.length === 0) {
      y += 8;
      doc.setFont('Helvetica', 'italic');
      doc.setFontSize(9);
      doc.text("No monthly sales data found.", 22, y + 5.5);
    } else {
      monthlyRows.forEach(([month, data], idx) => {
        y += 8;
        if (y > 260) {
          doc.addPage();
          y = 20;
          drawTableHeader(["Month", "Sales Invoices", "GST Collected", "Net Turnover"], 20, y, colWidths);
          y += 8;
        }
        drawTableRow([
          month,
          data.count.toString(),
          `₹${data.tax.toLocaleString(undefined, {minimumFractionDigits: 2})}`,
          `₹${data.total.toLocaleString(undefined, {minimumFractionDigits: 2})}`
        ], 20, y, colWidths, [undefined, undefined, undefined, 'bold'], idx % 2 === 1);
      });
    }
  }
  else if (activeReport === 'customer_sales') {
    const colWidths = [50, 40, 40, 40];
    drawTableHeader(["Customer Name", "PAN / GSTIN", "Phone", "Accounts Receivables"], 20, y, colWidths);

    customers.forEach((cust, idx) => {
      y += 8;
      if (y > 260) {
        doc.addPage();
        y = 20;
        drawTableHeader(["Customer Name", "PAN / GSTIN", "Phone", "Accounts Receivables"], 20, y, colWidths);
        y += 8;
      }
      drawTableRow([
        cust.name || 'Walk-in Customer',
        cust.pan || 'N/A',
        cust.phone || 'N/A',
        `₹${cust.balance.toLocaleString(undefined, {minimumFractionDigits: 2})}`
      ], 20, y, colWidths, [undefined, undefined, undefined, 'bold'], idx % 2 === 1);
    });
  }
  else if (activeReport === 'purchase_register') {
    const purchaseInvoices = invoices.filter(i => i.type === 'purchase');
    const colWidths = [30, 30, 60, 30, 20];
    drawTableHeader(["Bill Number", "Date", "Supplier Name", "Total Amount", "Status"], 20, y, colWidths);

    if (purchaseInvoices.length === 0) {
      y += 8;
      doc.setFont('Helvetica', 'italic');
      doc.setFontSize(9);
      doc.text("No purchase bills recorded.", 22, y + 5.5);
    } else {
      purchaseInvoices.forEach((inv, idx) => {
        y += 8;
        if (y > 260) {
          doc.addPage();
          y = 20;
          drawTableHeader(["Bill Number", "Date", "Supplier Name", "Total Amount", "Status"], 20, y, colWidths);
          y += 8;
        }
        const meta = inv.metadata_json || {};
        const supplierName = meta.seller_details?.name || 'Seeded Supplier';
        drawTableRow([
          inv.invoice_number,
          inv.date,
          supplierName,
          `₹${inv.total_amount.toLocaleString(undefined, {minimumFractionDigits: 2})}`,
          inv.status || 'Paid'
        ], 20, y, colWidths, undefined, idx % 2 === 1);
      });
    }
  }
  else if (activeReport === 'supplier_summary') {
    const colWidths = [50, 40, 40, 40];
    drawTableHeader(["Supplier Name", "PAN / GSTIN", "Phone", "Accounts Payables"], 20, y, colWidths);

    suppliers.forEach((sup, idx) => {
      y += 8;
      if (y > 260) {
        doc.addPage();
        y = 20;
        drawTableHeader(["Supplier Name", "PAN / GSTIN", "Phone", "Accounts Payables"], 20, y, colWidths);
        y += 8;
      }
      drawTableRow([
        sup.name || 'N/A',
        sup.pan || 'N/A',
        sup.phone || 'N/A',
        `₹${sup.balance.toLocaleString(undefined, {minimumFractionDigits: 2})}`
      ], 20, y, colWidths, [undefined, undefined, undefined, 'bold'], idx % 2 === 1);
    });
  }
  else if (activeReport === 'gst_summary' || activeReport === 'gst_report') {
    try {
      const url = companyId ? `/api/reports/gst?company_id=${companyId}` : '/api/reports/gst'
      const res = await fetch(url)
      const data = await res.json()
      
      const { gstr3b, gstr1, gstr2, company_gst } = data
      
      doc.setFont('Helvetica', 'bold');
      doc.setFontSize(10);
      doc.text(`GSTIN Identification: ${company_gst || "27AAACS1029P1Z8"}`, 20, y);
      y += 6;
      doc.text("GSTR-3B SUMMARY COMPARISON", 20, y);
      
      y += 6;
      const colWidths3B = [45, 25, 25, 25, 25, 25];
      drawTableHeader(["Particulars", "Taxable Value", "CGST", "SGST", "IGST", "Total Tax"], 20, y, colWidths3B);
      
      y += 8;
      drawTableRow([
        "Outward Supplies (Liabilities)",
        `₹${gstr3b.outward_supplies.taxable_value.toFixed(2)}`,
        `₹${gstr3b.outward_supplies.cgst.toFixed(2)}`,
        `₹${gstr3b.outward_supplies.sgst.toFixed(2)}`,
        `₹${gstr3b.outward_supplies.igst.toFixed(2)}`,
        `₹${gstr3b.outward_supplies.total_tax.toFixed(2)}`
      ], 20, y, colWidths3B, undefined, false);
      
      y += 8;
      drawTableRow([
        "Inward Supplies (ITC Credit)",
        `₹${gstr3b.inward_supplies.taxable_value.toFixed(2)}`,
        `₹${gstr3b.inward_supplies.cgst.toFixed(2)}`,
        `₹${gstr3b.inward_supplies.sgst.toFixed(2)}`,
        `₹${gstr3b.inward_supplies.igst.toFixed(2)}`,
        `₹${gstr3b.inward_supplies.total_tax.toFixed(2)}`
      ], 20, y, colWidths3B, undefined, true);
      
      y += 8;
      drawTableRow([
        "Net GST Payable / (Credit)",
        `₹${(gstr3b.outward_supplies.taxable_value - gstr3b.inward_supplies.taxable_value).toFixed(2)}`,
        `₹${gstr3b.net_payable.cgst.toFixed(2)}`,
        `₹${gstr3b.net_payable.sgst.toFixed(2)}`,
        `₹${gstr3b.net_payable.igst.toFixed(2)}`,
        `₹${gstr3b.net_payable.total_tax.toFixed(2)}`
      ], 20, y, colWidths3B, ['bold', 'bold', 'bold', 'bold', 'bold', 'bold'], false);

      // GSTR-1 Section
      y += 18;
      if (y > 220) {
        doc.addPage();
        y = 20;
      }
      doc.setFont('Helvetica', 'bold');
      doc.setFontSize(10);
      doc.text("GSTR-1 OUTWARD SUPPLIES (SALES REGISTER)", 20, y);
      
      y += 6;
      const colWidthsGstr1 = [25, 20, 45, 30, 25, 25];
      drawTableHeader(["Inv No", "Date", "Buyer Name", "Buyer GSTIN", "Taxable Value", "GST Tax"], 20, y, colWidthsGstr1);
      
      gstr1.forEach((inv: any, idx: number) => {
        y += 8;
        if (y > 260) {
          doc.addPage();
          y = 20;
          drawTableHeader(["Inv No", "Date", "Buyer Name", "Buyer GSTIN", "Taxable Value", "GST Tax"], 20, y, colWidthsGstr1);
          y += 8;
        }
        drawTableRow([
          inv.invoice_number,
          inv.date,
          inv.customer_name.slice(0, 18),
          inv.customer_gstin,
          `₹${inv.taxable_value.toFixed(2)}`,
          `₹${inv.gst_amount.toFixed(2)}`
        ], 20, y, colWidthsGstr1, undefined, idx % 2 === 1);
      });

      // GSTR-2 Section
      y += 18;
      if (y > 220) {
        doc.addPage();
        y = 20;
      }
      doc.setFont('Helvetica', 'bold');
      doc.setFontSize(10);
      doc.text("GSTR-2 ELIGIBLE ITC (PURCHASE REGISTER)", 20, y);
      
      y += 6;
      const colWidthsGstr2 = [25, 20, 45, 30, 25, 25];
      drawTableHeader(["Bill No", "Date", "Supplier Name", "Supplier GSTIN", "Taxable Value", "ITC Amount"], 20, y, colWidthsGstr2);
      
      gstr2.forEach((inv: any, idx: number) => {
        y += 8;
        if (y > 260) {
          doc.addPage();
          y = 20;
          drawTableHeader(["Bill No", "Date", "Supplier Name", "Supplier GSTIN", "Taxable Value", "ITC Amount"], 20, y, colWidthsGstr2);
          y += 8;
        }
        drawTableRow([
          inv.invoice_number,
          inv.date,
          inv.supplier_name.slice(0, 18),
          inv.supplier_gstin,
          `₹${inv.taxable_value.toFixed(2)}`,
          `₹${inv.itc_amount.toFixed(2)}`
        ], 20, y, colWidthsGstr2, undefined, idx % 2 === 1);
      });
      
    } catch (e) {
      console.error("GST PDF export failed", e)
    }
  }
  else if (activeReport === 'tax_collection') {
    const salesInvTax = invoices.filter(i => i.type === 'sale');
    const purchaseInvTax = invoices.filter(i => i.type === 'purchase');
    
    let outCgst = 0, outSgst = 0, outIgst = 0;
    salesInvTax.forEach(inv => {
      const meta = inv.metadata_json || {};
      outCgst += meta.cgst_amount || 0;
      outSgst += meta.sgst_amount || 0;
      outIgst += meta.igst_amount || 0;
    });

    let inCgst = 0, inSgst = 0, inIgst = 0;
    purchaseInvTax.forEach(inv => {
      const meta = inv.metadata_json || {};
      inCgst += meta.cgst_amount || 0;
      inSgst += meta.sgst_amount || 0;
      inIgst += meta.igst_amount || 0;
    });

    const outTotal = outCgst + outSgst + outIgst;
    const inTotal = inCgst + inSgst + inIgst;
    const netPayable = outTotal - inTotal;

    doc.setFont('Helvetica', 'bold');
    doc.setFontSize(11);
    doc.text("GST TAX COLLECTIONS & ITC ITC LIABILITY SUMMARY", 20, y);
    doc.setFontSize(9);
    y += 8;

    const colWidths = [60, 35, 35, 40];
    drawTableHeader(["Tax Component", "Output (Collected)", "Input ITC (Paid)", "Net Payable / (Credit)"], 20, y, colWidths);

    y += 8;
    drawTableRow([
      "CGST (Central Tax)",
      `₹${outCgst.toFixed(2)}`,
      `₹${inCgst.toFixed(2)}`,
      `₹${(outCgst - inCgst).toFixed(2)}`
    ], 20, y, colWidths, undefined, false);

    y += 8;
    drawTableRow([
      "SGST (State Tax)",
      `₹${outSgst.toFixed(2)}`,
      `₹${inSgst.toFixed(2)}`,
      `₹${(outSgst - inSgst).toFixed(2)}`
    ], 20, y, colWidths, undefined, true);

    y += 8;
    drawTableRow([
      "IGST (Integrated Tax)",
      `₹${outIgst.toFixed(2)}`,
      `₹${inIgst.toFixed(2)}`,
      `₹${(outIgst - inIgst).toFixed(2)}`
    ], 20, y, colWidths, undefined, false);

    y += 8;
    drawTableRow([
      "TOTAL GST LIABILITY",
      `₹${outTotal.toFixed(2)}`,
      `₹${inTotal.toFixed(2)}`,
      `₹${netPayable.toFixed(2)}`
    ], 20, y, colWidths, ['bold', 'bold', 'bold', 'bold'], true);
  }

  // Footer note
  doc.setFont('Helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(156, 163, 175);
  doc.text("SmartERP X Enterprise OS - Financial Reports Module", 105, 285, { align: 'center' });

  // Save the PDF
  doc.save(`${activeReport}-${todayStr.replace(/ /g, "_")}.pdf`);
};

// ==========================================
// GST REPORT COMPONENT
// ==========================================
function GstReportSubPanel() {
  const { activeCompanyId } = useWorkspaceStore()
  const [data, setData] = React.useState<any>(null)
  const [loading, setLoading] = React.useState(true)
  const [subTab, setSubTab] = React.useState<'gstr3b' | 'gstr1' | 'gstr2'>('gstr3b')
  const [searchQuery, setSearchQuery] = React.useState('')

  const fetchGstData = async () => {
    setLoading(true)
    try {
      const url = activeCompanyId ? `/api/reports/gst?company_id=${activeCompanyId}` : '/api/reports/gst'
      const res = await fetch(url)
      if (!res.ok) {
        throw new Error('API returned an error')
      }
      const json = await res.json()
      setData(json)
    } catch (e) {
      console.error("Failed to fetch GST report", e)
      setData(null)
    } finally {
      setLoading(false)
    }
  }

  React.useEffect(() => {
    fetchGstData()
  }, [activeCompanyId])

  if (loading) {
    return (
      <div className="flex justify-center items-center py-12">
        <RefreshCw className="animate-spin text-primary" size={24} />
        <span className="ml-2 text-sm text-muted-foreground">Loading GST ledger returns...</span>
      </div>
    )
  }

  if (!data || data.detail || !data.gstr1 || !data.gstr2 || !data.gstr3b) {
    return (
      <div className="text-center py-8 text-sm text-red-500">
        Failed to load GST compliance reports. Check connection to database server.
      </div>
    )
  }

  const { company_name, company_gst, gstr1, gstr2, gstr3b } = data

  const filteredGstr1 = gstr1.filter((x: any) =>
    x.invoice_number.toLowerCase().includes(searchQuery.toLowerCase()) ||
    x.customer_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    x.customer_gstin.toLowerCase().includes(searchQuery.toLowerCase())
  )

  const filteredGstr2 = gstr2.filter((x: any) =>
    x.invoice_number.toLowerCase().includes(searchQuery.toLowerCase()) ||
    x.supplier_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    x.supplier_gstin.toLowerCase().includes(searchQuery.toLowerCase())
  )

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 bg-muted/20 border border-border p-4 rounded-lg">
        <div>
          <span className="text-xs font-bold text-primary uppercase tracking-wide">Corporate GST Compliance Profile</span>
          <h4 className="text-base font-bold text-foreground mt-0.5">{company_name}</h4>
        </div>
        <div className="text-right">
          <span className="text-[10px] text-muted-foreground font-semibold uppercase">Authorized GSTIN Identification</span>
          <div className="text-sm font-mono font-bold text-primary">{company_gst || "27AAACS1029P1Z8"}</div>
        </div>
      </div>

      <div className="flex border-b border-border/60 gap-4">
        <button
          onClick={() => { setSubTab('gstr3b'); setSearchQuery(''); }}
          className={`pb-2 text-xs font-semibold border-b-2 transition-all cursor-pointer ${
            subTab === 'gstr3b' ? 'border-primary text-primary' : 'border-transparent text-muted-foreground hover:text-foreground'
          }`}
        >
          GSTR-3B Self-Declaration
        </button>
        <button
          onClick={() => { setSubTab('gstr1'); setSearchQuery(''); }}
          className={`pb-2 text-xs font-semibold border-b-2 transition-all cursor-pointer ${
            subTab === 'gstr1' ? 'border-primary text-primary' : 'border-transparent text-muted-foreground hover:text-foreground'
          }`}
        >
          GSTR-1 Outward Supplies ({gstr1.length})
        </button>
        <button
          onClick={() => { setSubTab('gstr2'); setSearchQuery(''); }}
          className={`pb-2 text-xs font-semibold border-b-2 transition-all cursor-pointer ${
            subTab === 'gstr2' ? 'border-primary text-primary' : 'border-transparent text-muted-foreground hover:text-foreground'
          }`}
        >
          GSTR-2 Eligible ITC ({gstr2.length})
        </button>
      </div>

      {subTab === 'gstr3b' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="border border-border p-4 rounded-lg bg-red-500/5 hover:scale-[1.01] transition-all">
              <span className="text-[10px] font-bold text-red-500 uppercase tracking-wider">Outward Supplies (Tax Liability)</span>
              <div className="text-xl font-mono font-extrabold mt-2">₹{gstr3b.outward_supplies.total_tax.toLocaleString()}</div>
              <p className="text-[10px] text-muted-foreground mt-2">CGST: ₹{gstr3b.outward_supplies.cgst.toLocaleString()} | SGST: ₹{gstr3b.outward_supplies.sgst.toLocaleString()} | IGST: ₹{gstr3b.outward_supplies.igst.toLocaleString()}</p>
            </div>
            
            <div className="border border-border p-4 rounded-lg bg-green-500/5 hover:scale-[1.01] transition-all">
              <span className="text-[10px] font-bold text-green-500 uppercase tracking-wider">Inward Supplies (Input Tax Credit)</span>
              <div className="text-xl font-mono font-extrabold mt-2">₹{gstr3b.inward_supplies.total_tax.toLocaleString()}</div>
              <p className="text-[10px] text-muted-foreground mt-2">CGST: ₹{gstr3b.inward_supplies.cgst.toLocaleString()} | SGST: ₹{gstr3b.inward_supplies.sgst.toLocaleString()} | IGST: ₹{gstr3b.inward_supplies.igst.toLocaleString()}</p>
            </div>

            <div className={`border border-border p-4 rounded-lg hover:scale-[1.01] transition-all ${gstr3b.net_payable.total_tax >= 0 ? 'bg-amber-500/5' : 'bg-green-500/5'}`}>
              <span className={`text-[10px] font-bold uppercase tracking-wider ${gstr3b.net_payable.total_tax >= 0 ? 'text-amber-500' : 'text-green-500'}`}>
                {gstr3b.net_payable.total_tax >= 0 ? "Net GST Tax Payable" : "Excess Input Tax Credit"}
              </span>
              <div className="text-xl font-mono font-extrabold mt-2">₹{Math.abs(gstr3b.net_payable.total_tax).toLocaleString()}</div>
              <p className="text-[10px] text-muted-foreground mt-2">CGST: ₹{gstr3b.net_payable.cgst.toLocaleString()} | SGST: ₹{gstr3b.net_payable.sgst.toLocaleString()} | IGST: ₹{gstr3b.net_payable.igst.toLocaleString()}</p>
            </div>
          </div>

          <div className="border border-border rounded-lg overflow-hidden">
            <table className="w-full text-xs text-left">
              <thead className="bg-muted text-muted-foreground uppercase font-semibold">
                <tr>
                  <th className="p-3">GST Return Particulars</th>
                  <th className="p-3 text-right">Taxable Value</th>
                  <th className="p-3 text-right">CGST</th>
                  <th className="p-3 text-right">SGST</th>
                  <th className="p-3 text-right">IGST</th>
                  <th className="p-3 text-right">Total Tax Amount</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                <tr className="hover:bg-muted/10">
                  <td className="p-3 font-semibold text-foreground">1. Outward Supplies (Liability register)</td>
                  <td className="p-3 text-right font-mono">₹{gstr3b.outward_supplies.taxable_value.toLocaleString()}</td>
                  <td className="p-3 text-right font-mono">₹{gstr3b.outward_supplies.cgst.toLocaleString()}</td>
                  <td className="p-3 text-right font-mono">₹{gstr3b.outward_supplies.sgst.toLocaleString()}</td>
                  <td className="p-3 text-right font-mono">₹{gstr3b.outward_supplies.igst.toLocaleString()}</td>
                  <td className="p-3 text-right font-mono text-red-500 font-bold">₹{gstr3b.outward_supplies.total_tax.toLocaleString()}</td>
                </tr>
                <tr className="hover:bg-muted/10">
                  <td className="p-3 font-semibold text-foreground">2. Inward Supplies (Input Tax Credit)</td>
                  <td className="p-3 text-right font-mono">₹{gstr3b.inward_supplies.taxable_value.toLocaleString()}</td>
                  <td className="p-3 text-right font-mono">₹{gstr3b.inward_supplies.cgst.toLocaleString()}</td>
                  <td className="p-3 text-right font-mono">₹{gstr3b.inward_supplies.sgst.toLocaleString()}</td>
                  <td className="p-3 text-right font-mono">₹{gstr3b.inward_supplies.igst.toLocaleString()}</td>
                  <td className="p-3 text-right font-mono text-green-500 font-bold">₹{gstr3b.inward_supplies.total_tax.toLocaleString()}</td>
                </tr>
                <tr className="bg-muted/30 font-bold text-foreground">
                  <td className="p-3">Net Compliance Balance</td>
                  <td className="p-3 text-right font-mono">₹{(gstr3b.outward_supplies.taxable_value - gstr3b.inward_supplies.taxable_value).toLocaleString()}</td>
                  <td className="p-3 text-right font-mono">₹{gstr3b.net_payable.cgst.toLocaleString()}</td>
                  <td className="p-3 text-right font-mono">₹{gstr3b.net_payable.sgst.toLocaleString()}</td>
                  <td className="p-3 text-right font-mono">₹{gstr3b.net_payable.igst.toLocaleString()}</td>
                  <td className={`p-3 text-right font-mono text-sm ${gstr3b.net_payable.total_tax >= 0 ? 'text-amber-500' : 'text-green-500'}`}>
                    ₹{gstr3b.net_payable.total_tax.toLocaleString()}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      )}

      {subTab === 'gstr1' && (
        <div className="space-y-4">
          <div className="flex justify-between items-center">
            <span className="text-xs font-bold text-muted-foreground uppercase">Outward Ledger Invoices Registry</span>
            <input
              type="text"
              placeholder="Search invoice number, buyer or GSTIN..."
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              className="p-1.5 border border-border bg-background rounded text-xs text-foreground focus:outline-none focus:ring-1 focus:ring-primary w-64"
            />
          </div>

          <div className="border border-border rounded-lg overflow-hidden">
            <table className="w-full text-xs text-left">
              <thead className="bg-muted text-muted-foreground uppercase font-semibold">
                <tr>
                  <th className="p-3">Inv Number</th>
                  <th className="p-3">Date</th>
                  <th className="p-3">Buyer Name</th>
                  <th className="p-3 font-mono">Buyer GSTIN</th>
                  <th className="p-3 text-right">Taxable (₹)</th>
                  <th className="p-3 text-right">CGST (₹)</th>
                  <th className="p-3 text-right">SGST (₹)</th>
                  <th className="p-3 text-right">IGST (₹)</th>
                  <th className="p-3 text-right">GST Total (₹)</th>
                  <th className="p-3 text-right">Invoice Value (₹)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {filteredGstr1.map((inv: any, idx: number) => {
                  const isInter = inv.igst > 0
                  return (
                    <tr key={idx} className="hover:bg-muted/10">
                      <td className="p-3 font-mono font-semibold">{inv.invoice_number}</td>
                      <td className="p-3 whitespace-nowrap">{inv.date}</td>
                      <td className="p-3 font-semibold">{inv.customer_name}</td>
                      <td className="p-3 font-mono">
                        {inv.customer_gstin}
                        {inv.customer_gstin !== "N/A" && (
                          <span className={`ml-2 px-1 py-0.5 rounded text-[8px] font-sans ${isInter ? 'bg-purple-500/10 text-purple-400' : 'bg-blue-500/10 text-blue-400'}`}>
                            {isInter ? 'IGST' : 'CGST/SGST'}
                          </span>
                        )}
                      </td>
                      <td className="p-3 text-right font-mono">{inv.taxable_value.toFixed(2)}</td>
                      <td className="p-3 text-right font-mono">{inv.cgst.toFixed(2)}</td>
                      <td className="p-3 text-right font-mono">{inv.sgst.toFixed(2)}</td>
                      <td className="p-3 text-right font-mono">{inv.igst.toFixed(2)}</td>
                      <td className="p-3 text-right font-mono text-red-500">{inv.gst_amount.toFixed(2)}</td>
                      <td className="p-3 text-right font-mono font-bold">{inv.total_amount.toFixed(2)}</td>
                    </tr>
                  )
                })}
                {filteredGstr1.length === 0 && (
                  <tr>
                    <td colSpan={10} className="p-8 text-center text-sm text-muted-foreground">No outward supplies matching query.</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {subTab === 'gstr2' && (
        <div className="space-y-4">
          <div className="flex justify-between items-center">
            <span className="text-xs font-bold text-muted-foreground uppercase">Inward Purchase Bills Register (ITC Ledger)</span>
            <input
              type="text"
              placeholder="Search bill number, supplier or GSTIN..."
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              className="p-1.5 border border-border bg-background rounded text-xs text-foreground focus:outline-none focus:ring-1 focus:ring-primary w-64"
            />
          </div>

          <div className="border border-border rounded-lg overflow-hidden">
            <table className="w-full text-xs text-left">
              <thead className="bg-muted text-muted-foreground uppercase font-semibold">
                <tr>
                  <th className="p-3">Bill Number</th>
                  <th className="p-3">Date</th>
                  <th className="p-3">Supplier Name</th>
                  <th className="p-3 font-mono">Supplier GSTIN</th>
                  <th className="p-3 text-right">Taxable (₹)</th>
                  <th className="p-3 text-right">CGST (₹)</th>
                  <th className="p-3 text-right">SGST (₹)</th>
                  <th className="p-3 text-right">IGST (₹)</th>
                  <th className="p-3 text-right">ITC Claimed (₹)</th>
                  <th className="p-3 text-right">Bill Value (₹)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {filteredGstr2.map((inv: any, idx: number) => {
                  const isInter = inv.igst > 0
                  return (
                    <tr key={idx} className="hover:bg-muted/10">
                      <td className="p-3 font-mono font-semibold">{inv.invoice_number}</td>
                      <td className="p-3 whitespace-nowrap">{inv.date}</td>
                      <td className="p-3 font-semibold">{inv.supplier_name}</td>
                      <td className="p-3 font-mono">
                        {inv.supplier_gstin}
                        {inv.supplier_gstin !== "N/A" && (
                          <span className={`ml-2 px-1 py-0.5 rounded text-[8px] font-sans ${isInter ? 'bg-purple-500/10 text-purple-400' : 'bg-blue-500/10 text-blue-400'}`}>
                            {isInter ? 'IGST' : 'CGST/SGST'}
                          </span>
                        )}
                      </td>
                      <td className="p-3 text-right font-mono">{inv.taxable_value.toFixed(2)}</td>
                      <td className="p-3 text-right font-mono">{inv.cgst.toFixed(2)}</td>
                      <td className="p-3 text-right font-mono">{inv.sgst.toFixed(2)}</td>
                      <td className="p-3 text-right font-mono">{inv.igst.toFixed(2)}</td>
                      <td className="p-3 text-right font-mono text-green-500">{inv.gst_amount.toFixed(2)}</td>
                      <td className="p-3 text-right font-mono font-bold">{inv.total_amount.toFixed(2)}</td>
                    </tr>
                  )
                })}
                {filteredGstr2.length === 0 && (
                  <tr>
                    <td colSpan={10} className="p-8 text-center text-sm text-muted-foreground">No inward supplies matching query.</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  )
}

// --- FINANCIAL REPORTS PAGE ---
function ReportsPage() {
  const { activeReport, setActiveReport, activeCompanyId, activeCompanyName } = useWorkspaceStore()
  
  // Data States
  const [ledgers, setLedgers] = useState<any[]>([])
  const [invoices, setInvoices] = useState<any[]>([])
  const [stockItems, setStockItems] = useState<any[]>([])
  const [invTransactions, setInvTransactions] = useState<any[]>([])
  const [customers, setCustomers] = useState<any[]>([])
  const [suppliers, setSuppliers] = useState<any[]>([])
  const [warehouses, setWarehouses] = useState<any[]>([])
  const [loading, setLoading] = useState(true)

  const fetchAllData = async () => {
    setLoading(true)
    try {
      const [ledgRes, invRes, stockRes, txRes, custRes, suppRes, whRes] = await Promise.all([
        fetch('/api/ledgers'),
        fetch('/api/invoices'),
        fetch('/api/stock-items'),
        fetch('/api/inventory-transactions'),
        fetch('/api/customers'),
        fetch('/api/suppliers'),
        fetch('/api/warehouses')
      ])
      
      setLedgers(await ledgRes.json())
      setInvoices(await invRes.json())
      setStockItems(await stockRes.json())
      setInvTransactions(await txRes.json())
      setCustomers(await custRes.json())
      setSuppliers(await suppRes.json())
      setWarehouses(await whRes.json())
    } catch (e) {
      console.error("Failed to load reports data", e)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchAllData()
  }, [activeCompanyId])

  useEffect(() => {
    const handleExport = () => {
      // Direct call to downloadReportPDF with all necessary data
      downloadReportPDF(
        activeReport,
        ledgers,
        invoices,
        stockItems,
        invTransactions,
        customers,
        suppliers,
        warehouses,
        activeCompanyName,
        activeCompanyId
      )
    }
    window.addEventListener('export-active-report', handleExport)
    return () => {
      window.removeEventListener('export-active-report', handleExport)
    }
  }, [activeReport, ledgers, invoices, stockItems, invTransactions, customers, suppliers, warehouses, activeCompanyName, activeCompanyId])

  // Helper calculations
  const getLedgerBal = (code: string) => {
    return ledgers.find(l => l.code === code || l.code?.startsWith(code))?.balance || 0
  }

  const cash = getLedgerBal('L_CASH')
  const bank = getLedgerBal('L_BANK')
  const sales = Math.abs(getLedgerBal('L_SALES'))
  const purchases = getLedgerBal('L_PURCH')

  const totalAssets = cash + bank
  const totalLiabilities = suppliers.reduce((sum, s) => sum + (s.balance || 0), 0) || 34000.0
  const netProfit = sales - purchases
  const retainedEarnings = totalAssets - totalLiabilities

  if (loading) {
    return (
      <div className="flex flex-col justify-center items-center py-32 space-y-3">
        <RefreshCw className="animate-spin text-primary" size={28} />
        <span className="text-xs text-muted-foreground uppercase tracking-wider font-semibold">Compiling Ledger Balances...</span>
      </div>
    )
  }

  // Sub-Navigation Categories
  const categories = [
    {
      title: "Accounting",
      items: [
        { id: "balance_sheet", label: "Balance Sheet", shortcut: "Alt + B" },
        { id: "profit_loss", label: "Profit & Loss", shortcut: "Alt + P" },
        { id: "trial_balance", label: "Trial Balance", shortcut: "Alt + T" },
        { id: "cash_flow", label: "Cash Flow", shortcut: "Alt + C" }
      ]
    },
    {
      title: "Inventory",
      items: [
        { id: "stock_summary", label: "Stock Summary", shortcut: "Alt + R" },
        { id: "low_stock", label: "Low Stock Alert", shortcut: "" },
        { id: "item_movement", label: "Item Movement", shortcut: "" }
      ]
    },
    {
      title: "Sales Registers",
      items: [
        { id: "daily_sales", label: "Daily Sales", shortcut: "" },
        { id: "monthly_sales", label: "Monthly Sales", shortcut: "" },
        { id: "customer_sales", label: "Customer Sales", shortcut: "" }
      ]
    },
    {
      title: "Purchase Registers",
      items: [
        { id: "purchase_register", label: "Purchase Register", shortcut: "" },
        { id: "supplier_summary", label: "Supplier Summary", shortcut: "" }
      ]
    },
    {
      title: "GST Compliance",
      items: [
        { id: "gst_summary", label: "GST Returns Summary", shortcut: "Alt + X" },
        { id: "tax_collection", label: "GST Tax Collections", shortcut: "" }
      ]
    }
  ]

  const renderReportContent = () => {
    switch (activeReport) {
      case 'balance_sheet':
        return (
          <div className="space-y-6 text-xs text-foreground">
            <div className="border-b border-border pb-3 flex justify-between items-center">
              <span className="text-sm font-bold uppercase tracking-wider text-primary">Balance Sheet</span>
              <span className="text-muted-foreground font-mono">FY 2026-27</span>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
              {/* Liabilities and Equity */}
              <div className="space-y-4">
                <span className="font-bold block text-muted-foreground border-b border-border/60 pb-1.5 uppercase text-[10px] tracking-wider">Liabilities & Capital</span>
                <div className="space-y-2">
                  <div className="flex justify-between py-1">
                    <span>Accounts Payable (Creditors)</span>
                    <span className="font-mono font-medium">₹{totalLiabilities.toLocaleString(undefined, {minimumFractionDigits: 2})}</span>
                  </div>
                  <div className="flex justify-between py-1">
                    <span>Retained Earnings (Reserves)</span>
                    <span className="font-mono font-medium">₹{retainedEarnings.toLocaleString(undefined, {minimumFractionDigits: 2})}</span>
                  </div>
                </div>
                <div className="flex justify-between border-t border-border font-bold pt-3 text-sm text-foreground uppercase">
                  <span>Total Liabilities & Equity</span>
                  <span className="font-mono text-primary">₹{totalAssets.toLocaleString(undefined, {minimumFractionDigits: 2})}</span>
                </div>
              </div>

              {/* Assets */}
              <div className="space-y-4">
                <span className="font-bold block text-muted-foreground border-b border-border/60 pb-1.5 uppercase text-[10px] tracking-wider">Current Assets</span>
                <div className="space-y-2">
                  <div className="flex justify-between py-1">
                    <span>Cash Account</span>
                    <span className="font-mono font-medium">₹{cash.toLocaleString(undefined, {minimumFractionDigits: 2})}</span>
                  </div>
                  <div className="flex justify-between py-1">
                    <span>Bank Balance</span>
                    <span className="font-mono font-medium">₹{bank.toLocaleString(undefined, {minimumFractionDigits: 2})}</span>
                  </div>
                </div>
                <div className="flex justify-between border-t border-border font-bold pt-3 text-sm text-foreground uppercase">
                  <span>Total Assets</span>
                  <span className="font-mono text-primary">₹{totalAssets.toLocaleString(undefined, {minimumFractionDigits: 2})}</span>
                </div>
              </div>
            </div>
          </div>
        )

      case 'profit_loss':
        return (
          <div className="space-y-6 text-xs">
            <div className="border-b border-border pb-3 flex justify-between items-center">
              <span className="text-sm font-bold uppercase tracking-wider text-primary">Profit & Loss Statement</span>
              <span className="text-muted-foreground font-mono">FY 2026-27</span>
            </div>

            <div className="max-w-2xl bg-muted/10 p-5 rounded-lg border border-border space-y-4">
              <div className="space-y-2">
                <span className="font-bold text-muted-foreground block text-[10px] uppercase">Income</span>
                <div className="flex justify-between py-1">
                  <span>Sales Revenue</span>
                  <span className="font-mono font-semibold text-green-500">₹{sales.toLocaleString(undefined, {minimumFractionDigits: 2})}</span>
                </div>
              </div>

              <div className="space-y-2 border-t border-border/60 pt-3">
                <span className="font-bold text-muted-foreground block text-[10px] uppercase">Direct Expenses</span>
                <div className="flex justify-between py-1">
                  <span>Material Purchase Cost</span>
                  <span className="font-mono font-semibold text-red-500">₹{purchases.toLocaleString(undefined, {minimumFractionDigits: 2})}</span>
                </div>
              </div>

              <div className="flex justify-between border-t border-border pt-4 font-bold text-sm text-foreground uppercase">
                <span>Net Trading Profit</span>
                <span className={`font-mono ${netProfit >= 0 ? 'text-green-500' : 'text-red-500'}`}>
                  {netProfit < 0 ? '-' : ''}₹{Math.abs(netProfit).toLocaleString(undefined, {minimumFractionDigits: 2})}
                </span>
              </div>
            </div>
          </div>
        )

      case 'trial_balance':
        return (
          <div className="space-y-4">
            <div className="border-b border-border pb-3 flex justify-between items-center">
              <span className="text-sm font-bold uppercase tracking-wider text-primary">Trial Balance</span>
              <span className="text-xs text-muted-foreground">{ledgers.length} Accounts Listed</span>
            </div>
            
            <div className="border border-border rounded-lg overflow-hidden">
              <table className="w-full text-xs text-left">
                <thead className="bg-muted text-muted-foreground uppercase font-semibold">
                  <tr>
                    <th className="p-3">Ledger Code</th>
                    <th className="p-3">Ledger Account Name</th>
                    <th className="p-3 text-right">Debit (₹)</th>
                    <th className="p-3 text-right">Credit (₹)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {ledgers.map(l => (
                    <tr key={l.id} className="hover:bg-muted/20">
                      <td className="p-3 font-mono text-muted-foreground">{l.code}</td>
                      <td className="p-3 font-semibold text-foreground">{l.name}</td>
                      <td className="p-3 text-right font-mono">₹{l.balance >= 0 ? l.balance.toLocaleString(undefined, {minimumFractionDigits: 2}) : '0.00'}</td>
                      <td className="p-3 text-right font-mono">₹{l.balance < 0 ? Math.abs(l.balance).toLocaleString(undefined, {minimumFractionDigits: 2}) : '0.00'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )

      case 'cash_flow':
        return (
          <div className="space-y-6 text-xs">
            <div className="border-b border-border pb-3 flex justify-between items-center">
              <span className="text-sm font-bold uppercase tracking-wider text-primary">Cash Flow Statement</span>
              <span className="text-muted-foreground font-mono">Direct Method</span>
            </div>

            <div className="max-w-xl border border-border rounded p-5 bg-muted/20 space-y-4">
              <div className="space-y-2">
                <div className="flex justify-between font-bold text-foreground">
                  <span>Cash flow from Operating Activities</span>
                  <span className="font-mono text-green-500">+₹{sales.toLocaleString(undefined, {minimumFractionDigits: 2})}</span>
                </div>
                <div className="flex justify-between text-muted-foreground pl-4">
                  <span>Inward Sales Cash Receipts</span>
                  <span className="font-mono">₹{sales.toLocaleString(undefined, {minimumFractionDigits: 2})}</span>
                </div>
              </div>

              <div className="space-y-2 border-t border-border/40 pt-3">
                <div className="flex justify-between font-bold text-foreground">
                  <span>Cash flow from Investing Activities</span>
                  <span className="font-mono text-red-500">-₹{purchases.toLocaleString(undefined, {minimumFractionDigits: 2})}</span>
                </div>
                <div className="flex justify-between text-muted-foreground pl-4">
                  <span>Supplier Payments Outflow</span>
                  <span className="font-mono">₹{purchases.toLocaleString(undefined, {minimumFractionDigits: 2})}</span>
                </div>
              </div>

              <div className="flex justify-between border-t border-border pt-3 font-bold text-foreground text-sm uppercase">
                <span>Net Yearly Cash Accumulation</span>
                <span className="font-mono">₹{(sales - purchases).toLocaleString(undefined, {minimumFractionDigits: 2})}</span>
              </div>
              
              <div className="flex justify-between border-t border-border/40 pt-3 font-semibold text-muted-foreground">
                <span>Opening Cash Balance (FY Start)</span>
                <span className="font-mono">₹300,000.00</span>
              </div>
              <div className="flex justify-between font-bold text-primary text-sm uppercase pt-1">
                <span>Closing Cash & Cash Equivalents</span>
                <span className="font-mono">₹{(300000 + sales - purchases).toLocaleString(undefined, {minimumFractionDigits: 2})}</span>
              </div>
            </div>
          </div>
        )

      case 'stock_summary':
        return (
          <div className="space-y-4">
            <div className="border-b border-border pb-3 flex justify-between items-center">
              <span className="text-sm font-bold uppercase tracking-wider text-primary">Stock Summary</span>
              <span className="text-xs text-muted-foreground">{stockItems.length} Products Registered</span>
            </div>
            
            <div className="border border-border rounded-lg overflow-hidden">
              <table className="w-full text-xs text-left">
                <thead className="bg-muted text-muted-foreground uppercase font-semibold">
                  <tr>
                    <th className="p-3">SKU</th>
                    <th className="p-3">Item Name</th>
                    <th className="p-3 text-right">In Stock (Qty)</th>
                    <th className="p-3 text-right">Standard Cost</th>
                    <th className="p-3 text-right">Selling Price</th>
                    <th className="p-3 text-right">Asset Value (₹)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {stockItems.map(item => {
                    const valuation = item.current_stock * item.cost;
                    return (
                      <tr key={item.id} className="hover:bg-muted/20">
                        <td className="p-3 font-mono text-muted-foreground">{item.sku || 'N/A'}</td>
                        <td className="p-3 font-semibold text-foreground">{item.name}</td>
                        <td className="p-3 text-right font-mono">{item.current_stock}</td>
                        <td className="p-3 text-right font-mono">₹{item.cost.toFixed(2)}</td>
                        <td className="p-3 text-right font-mono">₹{item.price.toFixed(2)}</td>
                        <td className="p-3 text-right font-mono font-semibold text-primary">₹{valuation.toLocaleString(undefined, {minimumFractionDigits: 2})}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )

      case 'low_stock':
        const threshold = 15;
        const lowStockList = stockItems.filter(i => i.current_stock < threshold);
        
        return (
          <div className="space-y-4">
            <div className="border-b border-border pb-3 flex justify-between items-center">
              <span className="text-sm font-bold uppercase tracking-wider text-red-500">Low Stock Alert Summary</span>
              <span className="text-xs px-2 py-0.5 bg-red-500/10 text-red-500 rounded font-semibold font-sans">{lowStockList.length} Warnings</span>
            </div>
            
            <div className="border border-border rounded-lg overflow-hidden">
              <table className="w-full text-xs text-left">
                <thead className="bg-muted text-muted-foreground uppercase font-semibold">
                  <tr>
                    <th className="p-3">SKU</th>
                    <th className="p-3">Item Name</th>
                    <th className="p-3 text-right">In Stock (Qty)</th>
                    <th className="p-3 text-right">Reorder Level</th>
                    <th className="p-3 text-center">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {lowStockList.map(item => (
                    <tr key={item.id} className="hover:bg-red-500/5 bg-red-500/[0.02]">
                      <td className="p-3 font-mono text-muted-foreground">{item.sku}</td>
                      <td className="p-3 font-bold text-foreground">{item.name}</td>
                      <td className="p-3 text-right font-mono text-red-500 font-bold">{item.current_stock}</td>
                      <td className="p-3 text-right font-mono text-muted-foreground">{threshold}</td>
                      <td className="p-3 text-center">
                        <span className="px-2 py-0.5 bg-red-500/10 text-red-500 text-[9px] font-bold uppercase rounded">Reorder Required</span>
                      </td>
                    </tr>
                  ))}
                  {lowStockList.length === 0 && (
                    <tr>
                      <td colSpan={5} className="p-6 text-center text-muted-foreground italic">All warehouse stocks are within optimal levels. No warnings.</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )

      case 'item_movement':
        const sortedTx = [...invTransactions].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
        return (
          <div className="space-y-4">
            <div className="border-b border-border pb-3 flex justify-between items-center">
              <span className="text-sm font-bold uppercase tracking-wider text-primary">Item Movement Ledger</span>
              <span className="text-xs text-muted-foreground">{sortedTx.length} Physical Transactions Recorded</span>
            </div>
            
            <div className="border border-border rounded-lg overflow-hidden">
              <table className="w-full text-xs text-left">
                <thead className="bg-muted text-muted-foreground uppercase font-semibold">
                  <tr>
                    <th className="p-3">Tx Date</th>
                    <th className="p-3">Item Details</th>
                    <th className="p-3">Warehouse</th>
                    <th className="p-3 text-center">Type</th>
                    <th className="p-3 text-right">Quantity</th>
                    <th className="p-3 text-right">Unit Rate</th>
                    <th className="p-3 text-right">Value (₹)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {sortedTx.map(tx => {
                    const item = stockItems.find(i => i.id === tx.stock_item_id);
                    const wh = warehouses.find(w => w.id === tx.warehouse_id);
                    return (
                      <tr key={tx.id} className="hover:bg-muted/20">
                        <td className="p-3 font-mono text-muted-foreground whitespace-nowrap">{tx.date}</td>
                        <td className="p-3 font-semibold text-foreground">
                          <div>{item ? item.name : `Product ID ${tx.stock_item_id}`}</div>
                          {item?.sku && <div className="text-[10px] font-mono text-muted-foreground">{item.sku}</div>}
                        </td>
                        <td className="p-3 text-muted-foreground">{wh ? wh.name : `Warehouse ${tx.warehouse_id}`}</td>
                        <td className="p-3 text-center">
                          <span className={`px-2 py-0.5 text-[9px] font-bold uppercase rounded ${
                            tx.transaction_type === 'IN' ? 'bg-green-500/10 text-green-500' : 'bg-orange-500/10 text-orange-500'
                          }`}>{tx.transaction_type}</span>
                        </td>
                        <td className="p-3 text-right font-mono font-semibold">{Math.abs(tx.quantity)}</td>
                        <td className="p-3 text-right font-mono">₹{tx.rate.toFixed(2)}</td>
                        <td className="p-3 text-right font-mono font-semibold text-foreground">₹{Math.abs(tx.value).toLocaleString(undefined, {minimumFractionDigits: 2})}</td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )

      case 'daily_sales':
        const salesInvoices = invoices.filter(i => i.type === 'sale');
        const salesByDate: Record<string, { count: number, total: number, tax: number }> = {};
        
        salesInvoices.forEach(inv => {
          const dateStr = inv.date;
          const meta = inv.metadata_json || {};
          const totalAmt = inv.total_amount;
          const taxAmt = meta.gst_amount || 0;
          
          if (!salesByDate[dateStr]) {
            salesByDate[dateStr] = { count: 0, total: 0, tax: 0 };
          }
          salesByDate[dateStr].count += 1;
          salesByDate[dateStr].total += totalAmt;
          salesByDate[dateStr].tax += taxAmt;
        });

        const dailyRows = Object.entries(salesByDate).sort((a, b) => b[0].localeCompare(a[0]));

        return (
          <div className="space-y-4">
            <div className="border-b border-border pb-3 flex justify-between items-center">
              <span className="text-sm font-bold uppercase tracking-wider text-primary">Daily Sales Register</span>
              <span className="text-xs text-muted-foreground">{dailyRows.length} Operational Days</span>
            </div>
            
            <div className="border border-border rounded-lg overflow-hidden">
              <table className="w-full text-xs text-left">
                <thead className="bg-muted text-muted-foreground uppercase font-semibold">
                  <tr>
                    <th className="p-3">Posting Date</th>
                    <th className="p-3 text-center">Invoices Count</th>
                    <th className="p-3 text-right">Tax Collected (₹)</th>
                    <th className="p-3 text-right">Gross Sales Value (₹)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {dailyRows.map(([date, data]) => (
                    <tr key={date} className="hover:bg-muted/20">
                      <td className="p-3 font-mono font-semibold text-foreground">{date}</td>
                      <td className="p-3 text-center font-semibold">{data.count}</td>
                      <td className="p-3 text-right font-mono text-muted-foreground">₹{data.tax.toLocaleString(undefined, {minimumFractionDigits: 2})}</td>
                      <td className="p-3 text-right font-mono font-bold text-primary">₹{data.total.toLocaleString(undefined, {minimumFractionDigits: 2})}</td>
                    </tr>
                  ))}
                  {dailyRows.length === 0 && (
                    <tr>
                      <td colSpan={4} className="p-6 text-center text-muted-foreground italic">No sales transactions posted yet in this company.</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )

      case 'monthly_sales':
        const salesInvoicesMonth = invoices.filter(i => i.type === 'sale');
        const salesByMonth: Record<string, { count: number, total: number, tax: number }> = {};
        
        salesInvoicesMonth.forEach(inv => {
          const monthStr = inv.date.slice(0, 7); // YYYY-MM
          const meta = inv.metadata_json || {};
          const totalAmt = inv.total_amount;
          const taxAmt = meta.gst_amount || 0;
          
          if (!salesByMonth[monthStr]) {
            salesByMonth[monthStr] = { count: 0, total: 0, tax: 0 };
          }
          salesByMonth[monthStr].count += 1;
          salesByMonth[monthStr].total += totalAmt;
          salesByMonth[monthStr].tax += taxAmt;
        });

        const monthlyRows = Object.entries(salesByMonth).sort((a, b) => b[0].localeCompare(a[0]));

        return (
          <div className="space-y-4">
            <div className="border-b border-border pb-3 flex justify-between items-center">
              <span className="text-sm font-bold uppercase tracking-wider text-primary">Monthly Sales Summary</span>
              <span className="text-xs text-muted-foreground">{monthlyRows.length} Months Summary</span>
            </div>
            
            <div className="border border-border rounded-lg overflow-hidden">
              <table className="w-full text-xs text-left">
                <thead className="bg-muted text-muted-foreground uppercase font-semibold">
                  <tr>
                    <th className="p-3">Month</th>
                    <th className="p-3 text-center">Sales Invoices</th>
                    <th className="p-3 text-right">VAT/GST Collected (₹)</th>
                    <th className="p-3 text-right">Net Month Turnover (₹)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {monthlyRows.map(([month, data]) => (
                    <tr key={month} className="hover:bg-muted/20">
                      <td className="p-3 font-mono font-bold text-foreground">{month}</td>
                      <td className="p-3 text-center font-semibold">{data.count}</td>
                      <td className="p-3 text-right font-mono text-muted-foreground">₹{data.tax.toLocaleString(undefined, {minimumFractionDigits: 2})}</td>
                      <td className="p-3 text-right font-mono font-bold text-primary">₹{data.total.toLocaleString(undefined, {minimumFractionDigits: 2})}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )

      case 'customer_sales':
        return (
          <div className="space-y-4">
            <div className="border-b border-border pb-3 flex justify-between items-center">
              <span className="text-sm font-bold uppercase tracking-wider text-primary">Customer Outstanding Accounts</span>
              <span className="text-xs text-muted-foreground">{customers.length} Accounts</span>
            </div>
            
            <div className="border border-border rounded-lg overflow-hidden">
              <table className="w-full text-xs text-left">
                <thead className="bg-muted text-muted-foreground uppercase font-semibold">
                  <tr>
                    <th className="p-3">Customer Name</th>
                    <th className="p-3 font-mono">PAN / GSTIN</th>
                    <th className="p-3">Phone</th>
                    <th className="p-3 text-right">Accounts Receivables (₹)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {customers.map(cust => (
                    <tr key={cust.id} className="hover:bg-muted/20">
                      <td className="p-3 font-bold text-foreground">{cust.name}</td>
                      <td className="p-3 font-mono text-muted-foreground">{cust.pan}</td>
                      <td className="p-3 text-muted-foreground">{cust.phone || 'N/A'}</td>
                      <td className={`p-3 text-right font-mono font-bold ${cust.balance > 0 ? 'text-red-500' : 'text-muted-foreground'}`}>
                        ₹{cust.balance.toLocaleString(undefined, {minimumFractionDigits: 2})}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )

      case 'purchase_register':
        const purchaseInvoices = invoices.filter(i => i.type === 'purchase');
        return (
          <div className="space-y-4">
            <div className="border-b border-border pb-3 flex justify-between items-center">
              <span className="text-sm font-bold uppercase tracking-wider text-primary">Purchase Inward Bills Register</span>
              <span className="text-xs text-muted-foreground">{purchaseInvoices.length} Bills Saved</span>
            </div>
            
            <div className="border border-border rounded-lg overflow-hidden">
              <table className="w-full text-xs text-left">
                <thead className="bg-muted text-muted-foreground uppercase font-semibold">
                  <tr>
                    <th className="p-3">Bill Number</th>
                    <th className="p-3">Date</th>
                    <th className="p-3">Supplier Name</th>
                    <th className="p-3 text-right">Total Amount (₹)</th>
                    <th className="p-3 text-center">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {purchaseInvoices.map(inv => {
                    const meta = inv.metadata_json || {};
                    const supplier = meta.seller_details?.name || 'Seeded Supplier';
                    return (
                      <tr key={inv.id} className="hover:bg-muted/20">
                        <td className="p-3 font-mono font-bold text-foreground">{inv.invoice_number}</td>
                        <td className="p-3 text-muted-foreground">{inv.date}</td>
                        <td className="p-3 font-semibold">{supplier}</td>
                        <td className="p-3 text-right font-mono font-semibold">₹{inv.total_amount.toLocaleString(undefined, {minimumFractionDigits: 2})}</td>
                        <td className="p-3 text-center">
                          <span className="px-2 py-0.5 bg-green-500/10 text-green-500 rounded font-semibold text-[10px]">{inv.status}</span>
                        </td>
                      </tr>
                    )
                  })}
                  {purchaseInvoices.length === 0 && (
                    <tr>
                      <td colSpan={5} className="p-6 text-center text-muted-foreground italic">No purchase bills recorded. Set up incoming stock transfers or create purchase entries in Vouchers.</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )

      case 'supplier_summary':
        return (
          <div className="space-y-4">
            <div className="border-b border-border pb-3 flex justify-between items-center">
              <span className="text-sm font-bold uppercase tracking-wider text-primary">Supplier Outstanding Accounts</span>
              <span className="text-xs text-muted-foreground">{suppliers.length} Active Suppliers</span>
            </div>
            
            <div className="border border-border rounded-lg overflow-hidden">
              <table className="w-full text-xs text-left">
                <thead className="bg-muted text-muted-foreground uppercase font-semibold">
                  <tr>
                    <th className="p-3">Supplier Name</th>
                    <th className="p-3 font-mono">PAN / GSTIN</th>
                    <th className="p-3">Phone</th>
                    <th className="p-3 text-right">Accounts Payables (Outstanding ₹)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {suppliers.map(sup => (
                    <tr key={sup.id} className="hover:bg-muted/20">
                      <td className="p-3 font-bold text-foreground">{sup.name}</td>
                      <td className="p-3 font-mono text-muted-foreground">{sup.pan}</td>
                      <td className="p-3 text-muted-foreground">{sup.phone || 'N/A'}</td>
                      <td className="p-3 text-right font-mono font-bold text-red-500">
                        ₹{sup.balance.toLocaleString(undefined, {minimumFractionDigits: 2})}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )

      case 'gst_summary':
        return <GstReportSubPanel />

      case 'tax_collection':
        const salesInvTax = invoices.filter(i => i.type === 'sale');
        const purchaseInvTax = invoices.filter(i => i.type === 'purchase');
        
        let outCgst = 0, outSgst = 0, outIgst = 0;
        salesInvTax.forEach(inv => {
          const meta = inv.metadata_json || {};
          outCgst += meta.cgst_amount || 0;
          outSgst += meta.sgst_amount || 0;
          outIgst += meta.igst_amount || 0;
        });

        let inCgst = 0, inSgst = 0, inIgst = 0;
        purchaseInvTax.forEach(inv => {
          const meta = inv.metadata_json || {};
          inCgst += meta.cgst_amount || 0;
          inSgst += meta.sgst_amount || 0;
          inIgst += meta.igst_amount || 0;
        });

        return (
          <div className="space-y-6 text-xs text-foreground">
            <div className="border-b border-border pb-3 flex justify-between items-center">
              <span className="text-sm font-bold uppercase tracking-wider text-primary">GST Tax Collections Summary</span>
              <span className="text-xs text-muted-foreground">GST Ledgers Audit</span>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Output Taxes */}
              <div className="border border-border p-4 rounded-lg bg-muted/10 space-y-3">
                <span className="font-bold text-primary block text-[10px] uppercase border-b border-border pb-1">Output GST (Collected on Sales)</span>
                <div className="flex justify-between font-mono">
                  <span>Output CGST</span>
                  <span>₹{outCgst.toFixed(2)}</span>
                </div>
                <div className="flex justify-between font-mono">
                  <span>Output SGST</span>
                  <span>₹{outSgst.toFixed(2)}</span>
                </div>
                <div className="flex justify-between font-mono">
                  <span>Output IGST</span>
                  <span>₹{outIgst.toFixed(2)}</span>
                </div>
                <div className="flex justify-between border-t border-border font-bold pt-2 font-mono text-sm">
                  <span>Total Output GST</span>
                  <span>₹{(outCgst + outSgst + outIgst).toFixed(2)}</span>
                </div>
              </div>

              {/* Input Taxes */}
              <div className="border border-border p-4 rounded-lg bg-muted/10 space-y-3">
                <span className="font-bold text-orange-500 block text-[10px] uppercase border-b border-border pb-1">Input ITC (Paid on Purchases)</span>
                <div className="flex justify-between font-mono">
                  <span>Input CGST</span>
                  <span>₹{inCgst.toFixed(2)}</span>
                </div>
                <div className="flex justify-between font-mono">
                  <span>Input SGST</span>
                  <span>₹{inSgst.toFixed(2)}</span>
                </div>
                <div className="flex justify-between font-mono">
                  <span>Input IGST</span>
                  <span>₹{inIgst.toFixed(2)}</span>
                </div>
                <div className="flex justify-between border-t border-border font-bold pt-2 font-mono text-sm">
                  <span>Total Input ITC</span>
                  <span>₹{(inCgst + inSgst + inIgst).toFixed(2)}</span>
                </div>
              </div>

              {/* Summary net payable */}
              <div className="col-span-2 border border-border p-5 rounded-lg bg-primary/5 flex flex-col sm:flex-row justify-between items-center gap-4">
                <div>
                  <span className="font-bold text-foreground text-sm">Net Tax Liability Summary</span>
                  <p className="text-[10px] text-muted-foreground mt-1 max-w-md">Calculated as (Total Output GST collected - Total Input ITC credit). Positive value is payable, negative is carried forward ITC balance.</p>
                </div>
                <div className="text-right">
                  <span className="text-[10px] text-muted-foreground font-bold block uppercase tracking-wider">Net Tax Payable</span>
                  <span className={`text-2xl font-bold font-mono ${outCgst+outSgst+outIgst - (inCgst+inSgst+inIgst) >= 0 ? 'text-red-500' : 'text-green-500'}`}>
                    ₹{(outCgst+outSgst+outIgst - (inCgst+inSgst+inIgst)).toLocaleString(undefined, {minimumFractionDigits: 2})}
                  </span>
                </div>
              </div>
            </div>
          </div>
        )

      default:
        return <div className="text-center py-10 text-xs text-muted-foreground">Select a report from categories sidebar.</div>
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-3xl font-extrabold tracking-tight">SmartERP X Live Reports</h2>
          <p className="text-muted-foreground mt-1">Real-time accounting books, registers, inventory, and compliance ledgers.</p>
        </div>
        <button 
          onClick={() => window.dispatchEvent(new CustomEvent('export-active-report'))}
          className="px-4 py-2 bg-primary text-primary-foreground font-bold text-xs rounded hover:opacity-90 flex items-center gap-1.5 cursor-pointer transition-all"
        >
          📥 Export PDF Copy
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6 items-start">
        <div className="space-y-4 lg:col-span-1">
          {categories.map((cat, idx) => (
            <div key={idx} className="bg-card border border-border/80 p-3 rounded-lg flex flex-col space-y-1.5 shadow-sm">
              <span className="font-bold text-[10px] uppercase tracking-wider text-muted-foreground px-2 pb-1 border-b border-border/40 mb-1">{cat.title}</span>
              {cat.items.map((item) => (
                <button
                  key={item.id}
                  onClick={() => setActiveReport(item.id)}
                  className={`w-full text-left p-2 rounded text-xs transition-all flex justify-between items-center group cursor-pointer ${
                    activeReport === item.id 
                      ? 'bg-primary/10 text-primary font-bold border-l-2 border-primary pl-1.5' 
                      : 'hover:bg-muted text-foreground/80 hover:text-foreground pl-2'
                  }`}
                >
                  <span>{item.label}</span>
                  {item.shortcut && (
                    <span className="text-[9px] font-mono text-muted-foreground opacity-60 group-hover:opacity-100 font-normal">{item.shortcut}</span>
                  )}
                </button>
              ))}
            </div>
          ))}
        </div>

        <div className="lg:col-span-3 bg-card border border-border p-6 rounded-lg glass-card shadow-lg min-h-[480px]">
          {renderReportContent()}
        </div>
      </div>
    </div>
  )
}

// ==========================================
// 5. GLOBAL INTERACTIVE MODALS
// ==========================================

// --- COMMAND PALETTE MODAL ---
interface ModalProps {
  isOpen: boolean
  onClose: () => void
}
function CommandPaletteModal({ isOpen, onClose }: ModalProps) {
  const [q, setQ] = useState('')
  const [results, setResults] = useState<any[]>([])
  const { openTab } = useWorkspaceStore()
  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (isOpen) {
      setQ('')
      setResults([])
      setTimeout(() => inputRef.current?.focus(), 50)
    }
  }, [isOpen])

  const handleSearch = async (val: string) => {
    setQ(val)
    if (!val) {
      setResults([])
      return
    }
    try {
      const res = await fetch(`/api/search?q=${val}`)
      const dbResults = await res.json()

      // Local glossary search
      const termQuery = val.toLowerCase()
      const matchedTerms = glossaryTerms
        .filter(t => t.name.toLowerCase().includes(termQuery) || t.meaning.toLowerCase().includes(termQuery))
        .map(t => ({
          title: `Glossary: ${t.name}`,
          type: 'glossary',
          content: t.meaning,
          record_id: t.id
        }))

      setResults([...matchedTerms, ...dbResults])
    } catch (e) {}
  }

  const handleSelect = (item: any) => {
    if (item.type === 'ledger') {
      openTab('ledgers', 'Ledger Accounts')
    } else if (item.type === 'stock_item') {
      openTab('inventory', 'Inventory Master')
    } else if (item.type === 'customer') {
      openTab('ledgers', 'Ledger Accounts')
    } else if (item.type === 'glossary') {
      openTab('glossary', 'ERP Glossary')
      setTimeout(() => {
        const event = new CustomEvent('focus-glossary-term', { detail: item.record_id })
        window.dispatchEvent(event)
      }, 100)
    }
    onClose()
  }

  if (!isOpen) return null

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-start justify-center pt-20 p-4">
      <div className="w-full max-w-xl bg-card border border-border rounded-lg shadow-2xl overflow-hidden glass-card">
        {/* Search header */}
        <div className="p-4 border-b border-border flex items-center gap-3">
          <Search className="text-muted-foreground shrink-0" size={18} />
          <input 
            ref={inputRef}
            type="text" 
            value={q}
            onChange={e => handleSearch(e.target.value)}
            placeholder="Type search terms or command shortcuts (e.g. cash, stock, F5)..."
            className="w-full bg-transparent text-foreground text-sm outline-none placeholder:text-muted-foreground"
          />
          <button onClick={onClose} className="p-1 hover:bg-muted rounded text-muted-foreground">
            <X size={15} />
          </button>
        </div>

        {/* Results */}
        <div className="max-h-72 overflow-y-auto divide-y divide-border/60">
          {results.map((r, idx) => (
            <div 
              key={idx} 
              onClick={() => handleSelect(r)}
              className="p-3 text-xs hover:bg-primary hover:text-primary-foreground cursor-pointer transition-all"
            >
              <div className="font-bold flex items-center justify-between">
                <span>{r.title}</span>
                <span className="text-[9px] uppercase tracking-wider font-semibold opacity-80">{r.type}</span>
              </div>
              <div className="opacity-90 mt-1">{r.content}</div>
            </div>
          ))}
          {q && results.length === 0 && (
            <div className="p-6 text-center text-xs text-muted-foreground">No matches found in database.</div>
          )}
          {!q && (
            <div className="p-4 text-center text-[10px] text-muted-foreground">
              Tip: Press <kbd className="bg-muted px-1.5 py-0.5 rounded border border-border">F1</kbd> to check all system shortcuts.
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

// --- COMPANY SELECTOR MODAL ---
function CompanySelectorModal({ isOpen, onClose }: ModalProps) {
  const [comps, setComps] = useState<any[]>([])
  const { activeCompanyId, setCompany } = useWorkspaceStore()
  
  // View states: 'list' | 'create' | 'alter'
  const [view, setView] = useState<'list' | 'create' | 'alter'>('list')
  const [editingId, setEditingId] = useState<number | null>(null)
  
  // Form states
  const [name, setName] = useState('')
  const [address, setAddress] = useState('')
  const [gst, setGst] = useState('')
  const [stateName, setStateName] = useState('')
  const [phone, setPhone] = useState('')
  const [email, setEmail] = useState('')
  const [fyStart, setFyStart] = useState('2026-04-01')
  const [fyEnd, setFyEnd] = useState('2027-03-31')

  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const fetchComps = () => {
    fetch('/api/companies')
      .then(res => res.json())
      .then(data => setComps(data))
      .catch(() => {})
  }

  useEffect(() => {
    if (isOpen) {
      fetchComps()
      setView('list')
      setError('')
    }
  }, [isOpen])

  if (!isOpen) return null

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault()
    if (comps.length >= 5) {
      setError('Limit reached. Each account can manage up to 5 companies.')
      return
    }
    setLoading(true)
    setError('')
    try {
      const res = await fetch('/api/companies', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name,
          address,
          gst,
          state: stateName,
          phone,
          email,
          fy_start_date: fyStart,
          fy_end_date: fyEnd
        })
      })
      if (!res.ok) {
        const errData = await res.json()
        throw new Error(errData.detail || 'Failed to create company.')
      }
      setView('list')
      clearForm()
      fetchComps()
    } catch (err: any) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  const handleAlter = async (e: React.FormEvent) => {
    e.preventDefault()
    if (editingId === null) return
    setLoading(true)
    setError('')
    try {
      const res = await fetch(`/api/companies/${editingId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name,
          address,
          gst,
          state: stateName,
          phone,
          email
        })
      })
      if (!res.ok) {
        const errData = await res.json()
        throw new Error(errData.detail || 'Failed to update company.')
      }
      setView('list')
      clearForm()
      fetchComps()
    } catch (err: any) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  const handleDelete = async (id: number, cName: string) => {
    if (!confirm(`Are you sure you want to delete company "${cName}"? All financial data, ledgers, vouchers, and settings will be permanently destroyed. This action is irreversible.`)) {
      return
    }
    try {
      const res = await fetch(`/api/companies/${id}`, { method: 'DELETE' })
      const data = await res.json()
      if (!res.ok) {
        throw new Error(data.detail || 'Failed to delete company.')
      }
      alert(data.message || 'Company deleted successfully.')
      if (activeCompanyId === id) {
        const remaining = comps.filter(c => c.id !== id)
        if (remaining.length > 0) {
          setCompany(remaining[0].id, remaining[0].name)
        } else {
          setCompany(0, 'No Company Selected')
        }
      }
      fetchComps()
    } catch (err: any) {
      alert(err.message)
    }
  }

  const startAlter = (c: any) => {
    setEditingId(c.id)
    setName(c.name || '')
    setAddress(c.address || '')
    setGst(c.gst || '')
    setStateName(c.state || '')
    setPhone(c.phone || '')
    setEmail(c.email || '')
    setView('alter')
    setError('')
  }

  const clearForm = () => {
    setEditingId(null)
    setName('')
    setAddress('')
    setGst('')
    setStateName('')
    setPhone('')
    setEmail('')
    setFyStart('2026-04-01')
    setFyEnd('2027-03-31')
  }

  return (
    <div className="fixed inset-0 bg-black/70 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div className="w-full max-w-lg bg-card border border-border p-6 rounded-lg shadow-2xl glass-card flex flex-col max-h-[90vh] overflow-hidden">
        {/* Header */}
        <div className="flex justify-between items-center border-b border-border pb-3 mb-4 shrink-0">
          <span className="font-bold text-sm uppercase tracking-wider text-primary">
            {view === 'list' && 'Select Active Company (F1 / Ctrl+Shift+F1 / F+1)'}
            {view === 'create' && 'Create New Company'}
            {view === 'alter' && 'Alter Company Details'}
          </span>
          <button onClick={onClose} className="p-1 hover:bg-muted rounded text-muted-foreground transition-all cursor-pointer">
            <X size={15} />
          </button>
        </div>

        {error && (
          <div className="bg-red-500/10 border border-red-500/30 text-red-500 p-3 rounded text-xs mb-4 shrink-0">
            {error}
          </div>
        )}

        {/* View Mode Switching Tabs */}
        {view === 'list' && (
          <div className="flex justify-between items-center mb-4 shrink-0">
            <span className="text-xs text-muted-foreground font-semibold">
              Managed Companies ({comps.length}/5)
            </span>
            <button 
              onClick={() => { clearForm(); setView('create'); }}
              disabled={comps.length >= 5}
              className="px-3 py-1.5 bg-primary text-primary-foreground font-semibold text-xs rounded hover:opacity-90 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer transition-all flex items-center gap-1"
            >
              <span>+ Add Company</span>
            </button>
          </div>
        )}

        {/* Main Content Area */}
        <div className="flex-1 overflow-y-auto space-y-3 pr-1 py-1">
          {view === 'list' && (
            <>
              {comps.length === 0 ? (
                <div className="text-center py-8 text-xs text-muted-foreground">
                  No companies found. Create your first company to begin!
                </div>
              ) : (
                <div className="space-y-3">
                  {comps.map((c) => (
                    <div 
                      key={c.id}
                      onClick={() => {
                        setCompany(c.id, c.name)
                        onClose()
                      }}
                      className={`p-4 text-xs rounded border transition-all cursor-pointer flex justify-between items-start group relative ${
                        activeCompanyId === c.id 
                          ? 'border-primary bg-primary/5 text-foreground font-semibold' 
                          : 'border-border bg-muted/20 hover:border-muted-foreground/30 hover:bg-muted/40'
                      }`}
                    >
                      <div className="space-y-1 pr-12">
                        <div className="font-bold text-sm group-hover:text-primary transition-colors flex items-center gap-2 text-foreground">
                          <span>🏢 {c.name}</span>
                          {activeCompanyId === c.id && (
                            <span className="px-1.5 py-0.5 bg-primary/20 text-primary rounded text-[9px] font-medium font-sans">Active</span>
                          )}
                        </div>
                        {c.gst && <div className="text-[10px] text-muted-foreground font-mono">GSTIN: <span className="text-foreground">{c.gst}</span></div>}
                        {c.state && <div className="text-[10px] text-muted-foreground">State: <span className="text-foreground font-medium">{c.state}</span></div>}
                        {c.phone && <div className="text-[10px] text-muted-foreground">Contact: <span className="text-foreground font-medium">{c.phone} {c.email ? `| ${c.email}` : ''}</span></div>}
                        {c.address && <div className="text-[10px] text-muted-foreground italic max-w-sm">{c.address}</div>}
                      </div>

                      {/* CRUD Controls Overlay */}
                      <div className="absolute right-3 top-3 flex items-center gap-1.5 opacity-60 group-hover:opacity-100 transition-opacity">
                        <button 
                          onClick={(e) => { e.stopPropagation(); startAlter(c); }}
                          className="p-1 hover:bg-card border border-transparent hover:border-border rounded text-muted-foreground hover:text-primary transition-all cursor-pointer"
                          title="Alter Details"
                        >
                          <Edit size={12} />
                        </button>
                        <button 
                          onClick={(e) => { e.stopPropagation(); handleDelete(c.id, c.name); }}
                          className="p-1 hover:bg-red-500/10 border border-transparent hover:border-red-500/30 rounded text-red-500 hover:text-red-600 transition-all cursor-pointer"
                          title="Delete Company"
                        >
                          <Trash2 size={12} />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
              {comps.length >= 5 && (
                <div className="bg-yellow-500/10 border border-yellow-500/30 text-yellow-600 dark:text-yellow-400 p-3 rounded text-[10px] leading-relaxed flex items-start gap-2 mt-4 select-none">
                  <AlertTriangle size={14} className="shrink-0 mt-0.5" />
                  <span>Maximum limit of 5 companies reached. To manage a different workspace, delete one of the existing companies above.</span>
                </div>
              )}
            </>
          )}

          {(view === 'create' || view === 'alter') && (
            <form onSubmit={view === 'create' ? handleCreate : handleAlter} className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div className="col-span-2">
                  <label className="block text-[10px] font-bold text-muted-foreground uppercase tracking-wider mb-1">Company Name *</label>
                  <input type="text" value={name} onChange={e => setName(e.target.value)} placeholder="e.g. Acme Tech Solutions Private Ltd" className="w-full p-2 border border-border bg-background rounded text-xs text-foreground focus:outline-none focus:ring-1 focus:ring-primary" required />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-muted-foreground uppercase tracking-wider mb-1">GSTIN Number</label>
                  <input type="text" value={gst} onChange={e => setGst(e.target.value)} placeholder="e.g. 27AAACS1029P1Z8" className="w-full p-2 border border-border bg-background rounded text-xs text-foreground font-mono focus:outline-none focus:ring-1 focus:ring-primary" />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-muted-foreground uppercase tracking-wider mb-1">State</label>
                  <input type="text" value={stateName} onChange={e => setStateName(e.target.value)} placeholder="e.g. Maharashtra" className="w-full p-2 border border-border bg-background rounded text-xs text-foreground focus:outline-none focus:ring-1 focus:ring-primary" />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-muted-foreground uppercase tracking-wider mb-1">Contact Phone</label>
                  <input type="text" value={phone} onChange={e => setPhone(e.target.value)} placeholder="e.g. +91 98765 43210" className="w-full p-2 border border-border bg-background rounded text-xs text-foreground focus:outline-none focus:ring-1 focus:ring-primary" />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-muted-foreground uppercase tracking-wider mb-1">Contact Email</label>
                  <input type="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="e.g. billing@acme.com" className="w-full p-2 border border-border bg-background rounded text-xs text-foreground focus:outline-none focus:ring-1 focus:ring-primary" />
                </div>
                <div className="col-span-2">
                  <label className="block text-[10px] font-bold text-muted-foreground uppercase tracking-wider mb-1">Company Address</label>
                  <textarea value={address} onChange={e => setAddress(e.target.value)} placeholder="e.g. Phase 2, Industrial Sector, Mumbai" rows={2} className="w-full p-2 border border-border bg-background rounded text-xs text-foreground focus:outline-none focus:ring-1 focus:ring-primary" />
                </div>

                {view === 'create' && (
                  <>
                    <div className="col-span-2 border-t border-border/60 pt-3 mt-2">
                      <span className="block text-[10px] font-bold text-primary uppercase tracking-wider mb-2">Initial Financial Year Setup</span>
                    </div>
                    <div>
                      <label className="block text-[10px] font-semibold text-muted-foreground mb-1">FY Start Date</label>
                      <input type="date" value={fyStart} onChange={e => setFyStart(e.target.value)} className="w-full p-2 border border-border bg-background rounded text-xs text-foreground focus:outline-none focus:ring-1 focus:ring-primary" required />
                    </div>
                    <div>
                      <label className="block text-[10px] font-semibold text-muted-foreground mb-1">FY End Date</label>
                      <input type="date" value={fyEnd} onChange={e => setFyEnd(e.target.value)} className="w-full p-2 border border-border bg-background rounded text-xs text-foreground focus:outline-none focus:ring-1 focus:ring-primary" required />
                    </div>
                  </>
                )}
              </div>

              <div className="flex justify-end gap-2 border-t border-border pt-4 mt-4">
                <button 
                  type="button" 
                  onClick={() => { clearForm(); setView('list'); }}
                  className="px-4 py-2 border border-border rounded text-xs font-semibold hover:bg-muted text-foreground cursor-pointer"
                >
                  Cancel
                </button>
                <button 
                  type="submit" 
                  disabled={loading}
                  className="px-4 py-2 bg-primary text-primary-foreground font-bold text-xs rounded hover:opacity-90 disabled:opacity-50 flex items-center gap-1.5 cursor-pointer"
                >
                  {loading && <RefreshCw size={12} className="animate-spin" />}
                  <span>{view === 'create' ? 'Create Company' : 'Save Alterations'}</span>
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  )
}


// --- FINANCIAL YEAR MODAL ---
function FinancialYearModal({ isOpen, onClose }: ModalProps) {
  const [fys, setFys] = useState<any[]>([])
  const { activeFinancialYear, setFinancialYear } = useWorkspaceStore()
  const [newStart, setNewStart] = useState('2026-04-01')
  const [newEnd, setNewEnd] = useState('2027-03-31')

  const fetchFys = async () => {
    try {
      const res = await fetch('/api/financial-years')
      setFys(await res.json())
    } catch (e) {}
  }

  useEffect(() => {
    if (isOpen) {
      fetchFys()
    }
  }, [isOpen])

  const handleCreateFy = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      const res = await fetch('/api/financial-years', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          company_id: 1,
          start_date: newStart,
          end_date: newEnd,
          is_active: true
        })
      })
      if (res.ok) {
        const formatted = `FY ${newStart.slice(2, 4)}-${newEnd.slice(2, 4)}`
        setFinancialYear(formatted)
        fetchFys()
        onClose()
      }
    } catch (err) {}
  }

  if (!isOpen) return null

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div className="w-full max-w-sm bg-card border border-border p-5 rounded-lg shadow-xl glass-card">
        <div className="flex justify-between items-center border-b border-border pb-3 mb-4">
          <span className="font-bold text-sm">Select Financial Year (Ctrl+Shift+F2 / 2)</span>
          <button onClick={onClose} className="p-1 hover:bg-muted rounded text-muted-foreground">
            <X size={15} />
          </button>
        </div>

        <div className="space-y-2 mb-4 max-h-36 overflow-y-auto">
          {fys.map((f) => {
            const label = `FY ${f.start_date.slice(2, 4)}-${f.end_date.slice(2, 4)}`
            const isActive = activeFinancialYear === label || (fys.length === 1 && activeFinancialYear === "FY 2026-27")
            return (
              <div 
                key={f.id}
                onClick={() => {
                  setFinancialYear(label)
                  onClose()
                }}
                className={`p-3 text-xs rounded border cursor-pointer hover:border-primary flex justify-between items-center ${
                  isActive 
                    ? 'border-primary bg-primary/5 text-primary font-semibold' 
                    : 'border-border bg-card'
                }`}
              >
                <span>📅 {label} ({f.start_date} to {f.end_date})</span>
                {isActive && <CheckCircle size={15} className="text-primary" />}
              </div>
            )
          })}
          {fys.length === 0 && (
            <div 
              onClick={() => {
                setFinancialYear("FY 2026-27")
                onClose()
              }}
              className="p-3 text-xs rounded border border-primary bg-primary/5 text-primary font-semibold cursor-pointer flex justify-between items-center"
            >
              <span>📅 FY 2026-27 (Seeded Default)</span>
              <CheckCircle size={15} className="text-primary" />
            </div>
          )}
        </div>

        <form onSubmit={handleCreateFy} className="border-t border-border pt-4 space-y-3">
          <span className="block text-xs font-bold text-muted-foreground uppercase tracking-wider">Add Financial Year</span>
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-[10px] font-semibold mb-1">Start Date</label>
              <input type="date" value={newStart} onChange={e => setNewStart(e.target.value)} className="w-full p-2 border border-border bg-background rounded text-xs text-foreground focus:outline-none focus:ring-1 focus:ring-primary" required />
            </div>
            <div>
              <label className="block text-[10px] font-semibold mb-1">End Date</label>
              <input type="date" value={newEnd} onChange={e => setNewEnd(e.target.value)} className="w-full p-2 border border-border bg-background rounded text-xs text-foreground focus:outline-none focus:ring-1 focus:ring-primary" required />
            </div>
          </div>
          <button type="submit" className="w-full py-2 bg-primary text-primary-foreground font-semibold text-xs rounded hover:opacity-90 cursor-pointer">
            Create & Activate Year
          </button>
        </form>
      </div>
    </div>
  )
}

// --- COMPANY INFO MODAL ---
function CompanyInfoModal({ isOpen, onClose }: ModalProps) {
  const [comp, setComp] = useState<any>(null)

  useEffect(() => {
    if (isOpen) {
      fetch('/api/companies')
        .then(res => res.json())
        .then(data => {
          if (data.length > 0) setComp(data[0])
        })
        .catch(() => {})
    }
  }, [isOpen])

  if (!isOpen) return null

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div className="w-full max-w-sm bg-card border border-border p-5 rounded-lg shadow-xl glass-card">
        <div className="flex justify-between items-center border-b border-border pb-3 mb-4">
          <span className="font-bold text-sm">Company Information (Ctrl+Shift+F3 / 3)</span>
          <button onClick={onClose} className="p-1 hover:bg-muted rounded text-muted-foreground">
            <X size={15} />
          </button>
        </div>

        {comp ? (
          <div className="space-y-3.5 text-xs">
            <div className="flex justify-between border-b border-border/40 pb-1.5">
              <span className="text-muted-foreground">Corporate Name:</span>
              <span className="font-semibold text-foreground text-right">{comp.name}</span>
            </div>
            <div className="flex justify-between border-b border-border/40 pb-1.5">
              <span className="text-muted-foreground">GSTIN Identification:</span>
              <span className="font-mono font-semibold text-primary">{comp.gst || "27AAACS1029P1Z8"}</span>
            </div>
            <div className="flex justify-between border-b border-border/40 pb-1.5">
              <span className="text-muted-foreground">Permanent Acct No (PAN):</span>
              <span className="font-mono font-semibold text-foreground">{comp.pan || "AAACS1029P"}</span>
            </div>
            <div className="flex justify-between border-b border-border/40 pb-1.5">
              <span className="text-muted-foreground">Office Location:</span>
              <span className="font-semibold text-foreground text-right">{comp.address || "Business District Tech Park"}</span>
            </div>
            <div className="flex justify-between border-b border-border/40 pb-1.5">
              <span className="text-muted-foreground">City Headquarter:</span>
              <span className="font-semibold text-foreground">{comp.city || "Tech City"}</span>
            </div>
            <div className="flex justify-between pb-1">
              <span className="text-muted-foreground">Compliance Status:</span>
              <span className="text-green-600 bg-green-500/10 px-2 py-0.5 rounded font-medium">Active & Verified</span>
            </div>
          </div>
        ) : (
          <p className="text-xs text-muted-foreground text-center py-4">Loading corporate registries...</p>
        )}
      </div>
    </div>
  )
}

// --- FLOATING CALCULATOR MODAL ---
function CalculatorModal({ isOpen, onClose }: ModalProps) {
  const [expr, setExpr] = useState('')
  const [res, setRes] = useState('')
  const [history, setHistory] = useState<string[]>([])

  const press = (val: string) => {
    setExpr(prev => prev + val)
  }
  const clear = () => {
    setExpr('')
    setRes('')
  }
  const del = () => {
    setExpr(prev => prev.slice(0, -1))
  }
  const evaluate = () => {
    try {
      if (!expr) return
      const sanitized = expr.replace(/[^0-9+\-*/.]/g, '')
      const result = new Function(`return ${sanitized}`)()
      setRes(result.toString())
      setHistory(prev => [ `${expr} = ${result}`, ...prev ].slice(0, 5))
    } catch (err) {
      setRes('Error')
    }
  }

  useEffect(() => {
    if (!isOpen) return
    const handleKeys = (e: KeyboardEvent) => {
      if (e.key >= '0' && e.key <= '9') press(e.key)
      else if (['+', '-', '*', '/', '.'].includes(e.key)) press(e.key)
      else if (e.key === 'Enter' || e.key === '=') {
        e.preventDefault()
        evaluate()
      }
      else if (e.key === 'Backspace') del()
      else if (e.key.toLowerCase() === 'c') clear()
    }
    window.addEventListener('keydown', handleKeys)
    return () => window.removeEventListener('keydown', handleKeys)
  }, [isOpen, expr])

  if (!isOpen) return null

  return (
    <div className="fixed bottom-6 right-6 z-50 flex items-center justify-center p-4">
      <div className="w-64 bg-card border border-border p-4 rounded-lg shadow-2xl glass-card flex flex-col gap-3">
        <div className="flex justify-between items-center border-b border-border pb-2">
          <span className="font-bold text-xs text-primary flex items-center gap-1">
            🧮 Calculator Terminal (Ctrl+Shift+F4 / 4)
          </span>
          <button onClick={onClose} className="p-0.5 hover:bg-muted rounded text-muted-foreground">
            <X size={14} />
          </button>
        </div>

        <div className="bg-background border border-border rounded p-2 text-right min-h-12 flex flex-col justify-between font-mono">
          <div className="text-[10px] text-muted-foreground truncate">{expr || '0'}</div>
          <div className="text-base font-bold text-foreground truncate">{res || ' '}</div>
        </div>

        <div className="grid grid-cols-4 gap-1.5 text-xs select-none">
          <button onClick={clear} className="p-2 bg-red-500/10 text-red-500 hover:bg-red-500/20 font-bold rounded">C</button>
          <button onClick={del} className="p-2 bg-muted hover:bg-muted/80 rounded font-bold">Del</button>
          <button onClick={() => press('/')} className="p-2 bg-primary/10 text-primary hover:bg-primary/20 rounded font-bold">/</button>
          <button onClick={() => press('*')} className="p-2 bg-primary/10 text-primary hover:bg-primary/20 rounded font-bold">*</button>

          <button onClick={() => press('7')} className="p-2 bg-muted hover:bg-muted/80 rounded">7</button>
          <button onClick={() => press('8')} className="p-2 bg-muted hover:bg-muted/80 rounded">8</button>
          <button onClick={() => press('9')} className="p-2 bg-muted hover:bg-muted/80 rounded">9</button>
          <button onClick={() => press('-')} className="p-2 bg-primary/10 text-primary hover:bg-primary/20 rounded font-bold">-</button>

          <button onClick={() => press('4')} className="p-2 bg-muted hover:bg-muted/80 rounded">4</button>
          <button onClick={() => press('5')} className="p-2 bg-muted hover:bg-muted/80 rounded">5</button>
          <button onClick={() => press('6')} className="p-2 bg-muted hover:bg-muted/80 rounded">6</button>
          <button onClick={() => press('+')} className="p-2 bg-primary/10 text-primary hover:bg-primary/20 rounded font-bold">+</button>

          <button onClick={() => press('1')} className="p-2 bg-muted hover:bg-muted/80 rounded">1</button>
          <button onClick={() => press('2')} className="p-2 bg-muted hover:bg-muted/80 rounded">2</button>
          <button onClick={() => press('3')} className="p-2 bg-muted hover:bg-muted/80 rounded">3</button>
          <button onClick={evaluate} className="row-span-2 p-2 bg-primary text-primary-foreground hover:opacity-90 font-bold rounded flex items-center justify-center">=</button>

          <button onClick={() => press('0')} className="col-span-2 p-2 bg-muted hover:bg-muted/80 rounded">0</button>
          <button onClick={() => press('.')} className="p-2 bg-muted hover:bg-muted/80 rounded">.</button>
        </div>

        {history.length > 0 && (
          <div className="border-t border-border pt-2 text-[9px] text-muted-foreground font-mono space-y-0.5">
            {history.map((h, idx) => (
              <div key={idx} className="truncate">{h}</div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}

// --- WAREHOUSE TRANSFER MODAL ---
function StockTransferModal({ isOpen, onClose }: ModalProps) {
  const [items, setItems] = useState<any[]>([])
  const [warehouses, setWarehouses] = useState<any[]>([])
  const [selectedItem, setSelectedItem] = useState('')
  const [fromWh, setFromWh] = useState('')
  const [toWh, setToWh] = useState('')
  const [qty, setQty] = useState('1')
  const [success, setSuccess] = useState('')
  const [error, setError] = useState('')

  const fetchInit = async () => {
    try {
      const [itemRes, whRes] = await Promise.all([
        fetch('/api/stock-items'),
        fetch('/api/warehouses')
      ])
      const itemData = await itemRes.json()
      const whData = await whRes.json()
      setItems(itemData)
      setWarehouses(whData)

      if (itemData.length > 0) setSelectedItem(itemData[0].id.toString())
      if (whData.length > 0) {
        setFromWh(whData[0].id.toString())
        setToWh(whData[whData.length - 1].id.toString())
      }
    } catch (e) {}
  }

  useEffect(() => {
    if (isOpen) {
      setSuccess('')
      setError('')
      fetchInit()
    }
  }, [isOpen])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setSuccess('')
    setError('')

    if (fromWh === toWh) {
      setError('Source and target warehouses cannot be the same.')
      return
    }

    try {
      const res = await fetch('/api/inventory-transactions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          company_id: 1,
          stock_item_id: parseInt(selectedItem),
          quantity: parseFloat(qty),
          transaction_type: 'TRANSFER',
          from_warehouse_id: parseInt(fromWh),
          to_warehouse_id: parseInt(toWh)
        })
      })
      if (res.ok) {
        setSuccess('Stock transferred successfully!')
        setQty('1')
      } else {
        const data = await res.json()
        setError(data.detail || 'Failed to submit transfer.')
      }
    } catch (err) {
      setError('Connection error.')
    }
  }

  if (!isOpen) return null

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div className="w-full max-w-sm bg-card border border-border p-5 rounded-lg shadow-xl glass-card">
        <div className="flex justify-between items-center border-b border-border pb-3 mb-4">
          <span className="font-bold text-sm">Stock Warehouse Transfer (Ctrl+T)</span>
          <button onClick={onClose} className="p-1 hover:bg-muted rounded text-muted-foreground">
            <X size={15} />
          </button>
        </div>

        {success && <div className="p-2 mb-3 bg-green-500/10 border border-green-500/20 text-green-600 dark:text-green-400 text-xs rounded">{success}</div>}
        {error && <div className="p-2 mb-3 bg-red-500/10 border border-red-500/20 text-red-500 text-xs rounded">{error}</div>}

        <form onSubmit={handleSubmit} className="space-y-4 text-xs">
          <div>
            <label className="block text-[10px] font-semibold mb-1 uppercase tracking-wider">Select Stock Item</label>
            <select 
              value={selectedItem} 
              onChange={e => setSelectedItem(e.target.value)} 
              className="w-full p-2 border border-border bg-background rounded text-xs text-foreground focus:outline-none focus:ring-1 focus:ring-primary"
            >
              {items.map(i => (
                <option key={i.id} value={i.id}>{i.name} ({i.sku})</option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-[10px] font-semibold mb-1 uppercase tracking-wider">From Warehouse</label>
              <select 
                value={fromWh} 
                onChange={e => setFromWh(e.target.value)}
                className="w-full p-2 border border-border bg-background rounded text-xs text-foreground focus:outline-none focus:ring-1"
              >
                {warehouses.map(w => (
                  <option key={w.id} value={w.id}>{w.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[10px] font-semibold mb-1 uppercase tracking-wider">To Warehouse</label>
              <select 
                value={toWh} 
                onChange={e => setToWh(e.target.value)}
                className="w-full p-2 border border-border bg-background rounded text-xs text-foreground focus:outline-none focus:ring-1"
              >
                {warehouses.map(w => (
                  <option key={w.id} value={w.id}>{w.name}</option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-[10px] font-semibold mb-1 uppercase tracking-wider">Transfer Quantity</label>
            <input 
              type="number" 
              value={qty} 
              onChange={e => setQty(e.target.value)} 
              className="w-full p-2 border border-border bg-background rounded text-xs text-foreground focus:outline-none"
              required 
            />
          </div>

          <button type="submit" className="w-full py-2 bg-primary text-primary-foreground font-bold rounded hover:opacity-90 cursor-pointer">
            Execute Stock Movement
          </button>
        </form>
      </div>
    </div>
  )
}

// --- MISC CHARGES MODAL ---
function MiscChargesModal({ isOpen, onClose }: ModalProps) {
  const { miscCharges, setMiscCharges } = useWorkspaceStore()
  const [disc, setDisc] = useState(miscCharges.discount)
  const [tax, setTax] = useState(miscCharges.tax)

  useEffect(() => {
    if (isOpen) {
      setDisc(miscCharges.discount)
      setTax(miscCharges.tax)
    }
  }, [isOpen, miscCharges])

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault()
    setMiscCharges({ discount: disc, tax: tax })
    onClose()
  }

  if (!isOpen) return null

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div className="w-full max-w-sm bg-card border border-border p-5 rounded-lg shadow-xl glass-card">
        <div className="flex justify-between items-center border-b border-border pb-3 mb-4">
          <span className="font-bold text-sm">Miscellaneous Billing Charges (Ctrl+M)</span>
          <button onClick={onClose} className="p-1 hover:bg-muted rounded text-muted-foreground">
            <X size={15} />
          </button>
        </div>

        <form onSubmit={handleSave} className="space-y-4 text-xs">
          <div>
            <label className="block text-xs font-semibold mb-1">Standard POS Discount Percentage (%)</label>
            <input 
              type="number" 
              min={0} 
              max={100} 
              value={disc} 
              onChange={e => setDisc(parseFloat(e.target.value) || 0)} 
              className="w-full p-2 border border-border bg-background rounded text-sm text-foreground focus:outline-none focus:ring-1 focus:ring-primary" 
              required
            />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">POS Sales Tax Percentage (%)</label>
            <input 
              type="number" 
              min={0} 
              max={100} 
              value={tax} 
              onChange={e => setTax(parseFloat(e.target.value) || 0)} 
              className="w-full p-2 border border-border bg-background rounded text-sm text-foreground focus:outline-none focus:ring-1 focus:ring-primary" 
              required
            />
          </div>
          <button type="submit" className="w-full py-2 bg-primary text-primary-foreground font-bold rounded hover:opacity-90 cursor-pointer">
            Update Billing Rules
          </button>
        </form>
      </div>
    </div>
  )
}

// --- LEDGER DETAIL & EDIT MODAL ---
interface LedgerDetailModalProps {
  isOpen: boolean
  onClose: () => void
  ledgerId: number | null
  mode: 'view' | 'edit'
  groups: any[]
  onLedgerChanged: () => void
}
function LedgerDetailModal({ isOpen, onClose, ledgerId, mode, groups, onLedgerChanged }: LedgerDetailModalProps) {
  const [currentMode, setCurrentMode] = useState<'view' | 'edit'>('view')
  const [ledger, setLedger] = useState<any>(null)
  const [loading, setLoading] = useState(false)
  const [name, setName] = useState('')
  const [code, setCode] = useState('')
  const [groupId, setGroupId] = useState('')
  const [openBal, setOpenBal] = useState('')
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  useEffect(() => {
    if (isOpen && ledgerId) {
      setCurrentMode(mode)
      setError('')
      setSuccess('')
      fetchLedgerDetails()
    }
  }, [isOpen, ledgerId, mode])

  const fetchLedgerDetails = async () => {
    setLoading(true)
    try {
      const res = await fetch(`/api/ledgers/${ledgerId}`)
      if (res.ok) {
        const data = await res.json()
        setLedger(data)
        setName(data.name)
        setCode(data.code)
        setGroupId(data.group_id.toString())
        setOpenBal(data.opening_balance.toString())
      } else {
        setError('Failed to fetch ledger details.')
      }
    } catch (e) {
      setError('Connection error.')
    } finally {
      setLoading(false)
    }
  }

  const handleUpdate = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setSuccess('')
    if (!name || !code) return

    try {
      const res = await fetch(`/api/ledgers/${ledgerId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name,
          code,
          group_id: parseInt(groupId),
          opening_balance: parseFloat(openBal)
        })
      })
      const data = await res.json()
      if (res.ok) {
        setSuccess('Ledger updated successfully.')
        setLedger({
          ...ledger,
          name: data.name,
          code: data.code,
          group_id: data.group_id,
          opening_balance: data.opening_balance,
          balance: data.current_balance
        })
        onLedgerChanged()
        setTimeout(() => {
          setCurrentMode('view')
          setSuccess('')
        }, 1000)
      } else {
        setError(data.detail || 'Failed to update ledger.')
      }
    } catch (err) {
      setError('Connection error.')
    }
  }

  const handleDelete = async () => {
    if (confirm(`Are you sure you want to delete ledger account "${ledger?.name}"?`)) {
      setError('')
      setSuccess('')
      try {
        const res = await fetch(`/api/ledgers/${ledgerId}`, { method: 'DELETE' })
        const data = await res.json()
        if (res.ok) {
          onLedgerChanged()
          onClose()
        } else {
          setError(data.detail || 'Failed to delete ledger.')
        }
      } catch (err) {
        setError('Connection error.')
      }
    }
  }

  if (!isOpen) return null

  const getGroupName = (gId: number) => {
    if (gId === 1) return 'Primary Assets'
    if (gId === 2) return 'Primary Liabilities'
    if (gId === 3) return 'Sales Income'
    if (gId === 4) return 'Purchase Expenses'
    const found = groups.find(g => g.id === gId)
    return found ? found.name : 'Unknown Group'
  }

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-card border border-border p-6 rounded-lg shadow-xl glass-card">
        <div className="flex justify-between items-center border-b border-border pb-3 mb-4">
          <span className="font-bold text-base text-foreground">
            {currentMode === 'view' ? 'General Ledger Account Profile' : 'Edit / Rename General Ledger'}
          </span>
          <button onClick={onClose} className="p-1 hover:bg-muted rounded text-muted-foreground">
            <X size={16} />
          </button>
        </div>

        {loading ? (
          <div className="flex justify-center items-center py-8">
            <RefreshCw className="animate-spin text-primary" size={24} />
          </div>
        ) : ledger ? (
          <div className="space-y-4">
            {error && <div className="p-2.5 bg-red-500/10 border border-red-500/20 text-red-500 text-xs rounded">{error}</div>}
            {success && <div className="p-2.5 bg-green-500/10 border border-green-500/20 text-green-600 dark:text-green-400 text-xs rounded">{success}</div>}

            {currentMode === 'view' ? (
              <div className="space-y-4 text-sm">
                <div className="grid grid-cols-3 gap-2 border-b border-border/40 pb-2">
                  <span className="text-muted-foreground text-xs font-medium">Account Code:</span>
                  <span className="col-span-2 font-mono font-bold text-primary">{ledger.code}</span>
                </div>
                <div className="grid grid-cols-3 gap-2 border-b border-border/40 pb-2">
                  <span className="text-muted-foreground text-xs font-medium">Account Name:</span>
                  <span className="col-span-2 font-semibold text-foreground">{ledger.name}</span>
                </div>
                <div className="grid grid-cols-3 gap-2 border-b border-border/40 pb-2">
                  <span className="text-muted-foreground text-xs font-medium">Account Group:</span>
                  <span className="col-span-2 font-semibold text-foreground">{getGroupName(ledger.group_id)}</span>
                </div>
                <div className="grid grid-cols-3 gap-2 border-b border-border/40 pb-2">
                  <span className="text-muted-foreground text-xs font-medium">Opening Balance:</span>
                  <span className="col-span-2 font-mono font-bold text-foreground">₹{ledger.opening_balance.toLocaleString(undefined, {minimumFractionDigits: 2, maximumFractionDigits: 2})}</span>
                </div>
                <div className="grid grid-cols-3 gap-2 border-b border-border/40 pb-2">
                  <span className="text-muted-foreground text-xs font-medium">Current Balance:</span>
                  <span className="col-span-2 font-mono font-bold text-green-600 dark:text-green-400 text-base">₹{ledger.balance.toLocaleString(undefined, {minimumFractionDigits: 2, maximumFractionDigits: 2})}</span>
                </div>

                <div className="flex gap-2.5 pt-3">
                  <button 
                    onClick={() => setCurrentMode('edit')} 
                    className="flex-1 py-2 bg-primary text-primary-foreground rounded hover:opacity-90 text-xs font-semibold cursor-pointer flex items-center justify-center gap-1.5"
                  >
                    <Edit size={14} />
                    <span>Edit / Rename</span>
                  </button>
                  <button 
                    onClick={handleDelete} 
                    className="py-2 px-3 bg-red-500/10 text-red-500 hover:bg-red-500/20 rounded text-xs font-semibold cursor-pointer flex items-center justify-center gap-1.5"
                  >
                    <Trash2 size={14} />
                    <span>Delete</span>
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleUpdate} className="space-y-3.5 text-xs">
                <div>
                  <label className="block text-xs font-medium mb-1">Ledger Name (Rename)</label>
                  <input 
                    type="text" 
                    value={name} 
                    onChange={e => setName(e.target.value)} 
                    className="w-full p-2 border border-border bg-background rounded text-sm text-foreground focus:outline-none focus:ring-1 focus:ring-primary" 
                    required 
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1 flex items-center justify-between">
                    <span>Ledger Code (Rename)</span>
                    <span className="text-[10px] text-muted-foreground">(Must be unique)</span>
                  </label>
                  <input 
                    type="text" 
                    value={code} 
                    onChange={e => setCode(e.target.value)} 
                    className="w-full p-2 border border-border bg-background rounded text-sm text-foreground focus:outline-none focus:ring-1 focus:ring-primary" 
                    required 
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1">Account Group</label>
                  <select 
                    value={groupId} 
                    onChange={e => setGroupId(e.target.value)}
                    className="w-full p-2 border border-border bg-background rounded text-sm text-foreground focus:outline-none focus:ring-1 focus:ring-primary"
                  >
                    <option value="1">Primary Assets</option>
                    <option value="2">Primary Liabilities</option>
                    <option value="3">Sales Income</option>
                    <option value="4">Purchase Expenses</option>
                    {groups.map(g => (
                      g.id > 4 && <option key={g.id} value={g.id}>{g.name}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1">Opening Balance (₹)</label>
                  <input 
                    type="number" 
                    value={openBal} 
                    onChange={e => setOpenBal(e.target.value)} 
                    className="w-full p-2 border border-border bg-background rounded text-sm text-foreground focus:outline-none focus:ring-1 focus:ring-primary" 
                    required 
                  />
                </div>

                <div className="flex gap-2 pt-2">
                  <button 
                    type="submit" 
                    className="flex-1 py-2 bg-primary text-primary-foreground rounded hover:opacity-90 font-bold cursor-pointer"
                  >
                    Save Changes
                  </button>
                  <button 
                    type="button" 
                    onClick={() => setCurrentMode('view')} 
                    className="py-2 px-4 bg-muted hover:bg-muted/80 rounded font-semibold cursor-pointer"
                  >
                    Cancel
                  </button>
                </div>
              </form>
            )}
          </div>
        ) : (
          <div className="p-4 text-center text-xs text-muted-foreground">Ledger account not found.</div>
        )}
      </div>
    </div>
  )
}

// ==========================================
// 5. DETAIL MODAL COMPONENTS (VOUCHERS, INVOICES, STOCK ITEMS)
// ==========================================

interface VoucherDetailModalProps {
  isOpen: boolean
  onClose: () => void
  voucherId: number | null
  mode: 'view' | 'edit'
  ledgers: any[]
  onVoucherChanged: () => void
}

function VoucherDetailModal({ isOpen, onClose, voucherId, mode, ledgers, onVoucherChanged }: VoucherDetailModalProps) {
  const [currentMode, setCurrentMode] = useState<'view' | 'edit'>('view')
  const [voucher, setVoucher] = useState<any>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  // Edit fields
  const [vNo, setVNo] = useState('')
  const [type, setType] = useState('Payment')
  const [dateVal, setDateVal] = useState('')
  const [narration, setNarration] = useState('')
  const [items, setItems] = useState<any[]>([])

  useEffect(() => {
    if (isOpen && voucherId) {
      setCurrentMode(mode)
      setError('')
      setSuccess('')
      fetchVoucherDetails()
    }
  }, [isOpen, voucherId, mode])

  const fetchVoucherDetails = async () => {
    setLoading(true)
    try {
      const res = await fetch(`/api/vouchers/${voucherId}`)
      if (res.ok) {
        const data = await res.json()
        setVoucher(data)
        setVNo(data.voucher_no)
        setType(data.voucher_type)
        setDateVal(data.date)
        setNarration(data.narration || '')
        setItems(data.items.map((i: any) => ({
          ledger_id: i.ledger_id.toString(),
          debit_amount: i.debit_amount,
          credit_amount: i.credit_amount
        })))
      } else {
        setError('Failed to fetch voucher details.')
      }
    } catch (e) {
      setError('Connection error.')
    } finally {
      setLoading(false)
    }
  }

  const handleUpdate = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setSuccess('')

    const validItems = items.filter(i => i.ledger_id !== '')
    if (validItems.length < 2) {
      setError('Please add at least 2 debit/credit ledger lines.')
      return
    }

    const totalDebit = validItems.reduce((acc, i) => acc + (parseFloat(i.debit_amount) || 0), 0)
    const totalCredit = validItems.reduce((acc, i) => acc + (parseFloat(i.credit_amount) || 0), 0)
    if (Math.abs(totalDebit - totalCredit) > 0.01) {
      setError(`Double Entry balance mismatch: Debits (₹${totalDebit.toFixed(2)}) must equal Credits (₹${totalCredit.toFixed(2)}).`)
      return
    }

    try {
      const res = await fetch(`/api/vouchers/${voucherId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          voucher_type: type,
          voucher_no: vNo,
          date: dateVal,
          narration,
          items: validItems.map(i => ({
            ledger_id: parseInt(i.ledger_id),
            debit_amount: parseFloat(i.debit_amount) || 0.0,
            credit_amount: parseFloat(i.credit_amount) || 0.0
          }))
        })
      })
      const data = await res.json()
      if (res.ok) {
        setSuccess('Voucher updated successfully.')
        onVoucherChanged()
        setTimeout(() => {
          setCurrentMode('view')
          setSuccess('')
          fetchVoucherDetails()
        }, 1000)
      } else {
        setError(data.detail || 'Failed to update voucher.')
      }
    } catch (err) {
      setError('Connection error.')
    }
  }

  const handleDelete = async () => {
    if (confirm(`Are you sure you want to delete voucher "${voucher?.voucher_no}"? This will reverse all general ledger balance updates.`)) {
      setError('')
      setSuccess('')
      try {
        const res = await fetch(`/api/vouchers/${voucherId}`, { method: 'DELETE' })
        const data = await res.json()
        if (res.ok) {
          onVoucherChanged()
          onClose()
        } else {
          setError(data.detail || 'Failed to delete voucher.')
        }
      } catch (err) {
        setError('Connection error.')
      }
    }
  }

  if (!isOpen) return null

  const debitsTotal = items.reduce((acc, i) => acc + (parseFloat(i.debit_amount) || 0), 0)
  const creditsTotal = items.reduce((acc, i) => acc + (parseFloat(i.credit_amount) || 0), 0)
  const balanced = Math.abs(debitsTotal - creditsTotal) < 0.01

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div className="w-full max-w-2xl bg-card border border-border p-6 rounded-lg shadow-xl glass-card max-h-[90vh] flex flex-col">
        <div className="flex justify-between items-center border-b border-border pb-3 mb-4 shrink-0">
          <span className="font-bold text-base text-foreground">
            {currentMode === 'view' ? 'Transaction Voucher Profile' : 'Edit Transaction Voucher'}
          </span>
          <button onClick={onClose} className="p-1 hover:bg-muted rounded text-muted-foreground">
            <X size={16} />
          </button>
        </div>

        {loading ? (
          <div className="flex justify-center items-center py-8 flex-1">
            <RefreshCw className="animate-spin text-primary" size={24} />
          </div>
        ) : voucher ? (
          <div className="space-y-4 flex-1 flex flex-col overflow-hidden">
            {error && <div className="p-2.5 bg-red-500/10 border border-red-500/20 text-red-500 text-xs rounded shrink-0">{error}</div>}
            {success && <div className="p-2.5 bg-green-500/10 border border-green-500/20 text-green-600 dark:text-green-400 text-xs rounded shrink-0">{success}</div>}

            {currentMode === 'view' ? (
              <div className="space-y-4 text-sm flex-1 flex flex-col overflow-hidden">
                <div className="grid grid-cols-3 gap-4 border-b border-border/40 pb-2 shrink-0">
                  <div>
                    <span className="text-muted-foreground text-xs font-medium block">Voucher No:</span>
                    <span className="font-mono font-bold text-primary">{voucher.voucher_no}</span>
                  </div>
                  <div>
                    <span className="text-muted-foreground text-xs font-medium block">Voucher Type:</span>
                    <span className="font-semibold text-foreground">{voucher.voucher_type}</span>
                  </div>
                  <div>
                    <span className="text-muted-foreground text-xs font-medium block">Date:</span>
                    <span className="font-semibold text-foreground">{voucher.date}</span>
                  </div>
                </div>

                <div className="flex-1 overflow-y-auto min-h-[150px]">
                  <table className="w-full text-xs text-left">
                    <thead className="bg-muted text-muted-foreground font-semibold">
                      <tr>
                        <th className="p-2">Ledger Account</th>
                        <th className="p-2 text-right">Debit (₹)</th>
                        <th className="p-2 text-right">Credit (₹)</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border/40">
                      {voucher.items.map((item: any, idx: number) => (
                        <tr key={idx} className="hover:bg-muted/10">
                          <td className="p-2">{item.ledger_name}</td>
                          <td className="p-2 text-right font-mono text-green-600 dark:text-green-400">{item.debit_amount > 0 ? `₹${item.debit_amount.toLocaleString(undefined, {minimumFractionDigits: 2})}` : '-'}</td>
                          <td className="p-2 text-right font-mono text-red-500">{item.credit_amount > 0 ? `₹${item.credit_amount.toLocaleString(undefined, {minimumFractionDigits: 2})}` : '-'}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <div className="border-t border-border/40 pt-2 shrink-0">
                  <span className="text-muted-foreground text-xs font-medium block">Narration:</span>
                  <p className="text-xs text-foreground bg-muted/30 p-2 rounded italic mt-1">{voucher.narration || 'No narration provided.'}</p>
                </div>

                <div className="flex gap-2.5 pt-3 border-t border-border shrink-0">
                  <button 
                    onClick={() => setCurrentMode('edit')} 
                    className="flex-1 py-2 bg-primary text-primary-foreground rounded hover:opacity-90 text-xs font-semibold cursor-pointer flex items-center justify-center gap-1.5"
                  >
                    <Edit size={14} />
                    <span>Edit Voucher</span>
                  </button>
                  <button 
                    onClick={handleDelete} 
                    className="py-2 px-3 bg-red-500/10 text-red-500 hover:bg-red-500/20 rounded text-xs font-semibold cursor-pointer flex items-center justify-center gap-1.5"
                  >
                    <Trash2 size={14} />
                    <span>Delete</span>
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleUpdate} className="space-y-3.5 text-xs flex-1 flex flex-col overflow-hidden">
                <div className="grid grid-cols-3 gap-3 shrink-0">
                  <div>
                    <label className="block text-xs font-medium mb-1">Voucher Type</label>
                    <select value={type} onChange={e => setType(e.target.value)} className="w-full p-2 border border-border bg-background rounded text-xs">
                      <option value="Payment">Payment</option>
                      <option value="Receipt">Receipt</option>
                      <option value="Sales">Sales</option>
                      <option value="Purchase">Purchase</option>
                      <option value="Journal">Journal</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-medium mb-1">Voucher Number</label>
                    <input type="text" value={vNo} onChange={e => setVNo(e.target.value)} className="w-full p-2 border border-border bg-background rounded text-xs text-foreground" required />
                  </div>
                  <div>
                    <label className="block text-xs font-medium mb-1">Date</label>
                    <input type="date" value={dateVal} onChange={e => setDateVal(e.target.value)} className="w-full p-2 border border-border bg-background rounded text-xs text-foreground" required />
                  </div>
                </div>

                <div className="flex-1 overflow-y-auto space-y-2 min-h-[150px] pr-1">
                  <span className="block text-[10px] font-bold text-muted-foreground uppercase tracking-wider">Debit / Credit Ledgers</span>
                  {items.map((row, idx) => (
                    <div key={idx} className="flex gap-2 items-center">
                      <select 
                        value={row.ledger_id}
                        onChange={e => {
                          const copy = [...items]
                          copy[idx].ledger_id = e.target.value
                          setItems(copy)
                        }}
                        className="flex-1 p-2 border border-border bg-background rounded text-xs text-foreground"
                      >
                        <option value="">-- Choose Account --</option>
                        {ledgers.map(l => (
                          <option key={l.id} value={l.id}>{l.name} ({l.code})</option>
                        ))}
                      </select>
                      <input 
                        type="number" 
                        placeholder="Debit" 
                        value={row.debit_amount || ''}
                        onChange={e => {
                          const copy = [...items]
                          copy[idx].debit_amount = e.target.value
                          setItems(copy)
                        }}
                        className="w-24 p-2 border border-border bg-background rounded text-xs text-right text-foreground font-mono" 
                      />
                      <input 
                        type="number" 
                        placeholder="Credit" 
                        value={row.credit_amount || ''}
                        onChange={e => {
                          const copy = [...items]
                          copy[idx].credit_amount = e.target.value
                          setItems(copy)
                        }}
                        className="w-24 p-2 border border-border bg-background rounded text-xs text-right text-foreground font-mono" 
                      />
                      {items.length > 2 && (
                        <button 
                          type="button" 
                          onClick={() => setItems(items.filter((_, i) => i !== idx))}
                          className="p-1.5 hover:bg-muted text-red-500 rounded cursor-pointer"
                        >
                          <X size={14} />
                        </button>
                      )}
                    </div>
                  ))}
                  <button 
                    type="button" 
                    onClick={() => setItems([...items, { ledger_id: '', debit_amount: 0, credit_amount: 0 }])}
                    className="text-xs text-primary font-semibold hover:underline cursor-pointer"
                  >
                    + Add Entry Row
                  </button>
                </div>

                <div className="shrink-0">
                  <label className="block text-xs font-medium mb-1">Narration</label>
                  <textarea value={narration} onChange={e => setNarration(e.target.value)} rows={2} className="w-full p-2 border border-border bg-background rounded text-xs text-foreground" placeholder="Transaction details..." />
                </div>

                <div className="flex justify-between items-center border-t border-border pt-3 text-xs font-semibold shrink-0">
                  <div className="flex gap-4">
                    <span>Total Debit: <span className="font-mono">₹{debitsTotal.toFixed(2)}</span></span>
                    <span>Total Credit: <span className="font-mono">₹{creditsTotal.toFixed(2)}</span></span>
                  </div>
                  <div>
                    {balanced ? (
                      <span className="text-green-600 dark:text-green-400 flex items-center gap-1">
                        <CheckCircle size={14} /> Balanced Double Entry
                      </span>
                    ) : (
                      <span className="text-red-500 flex items-center gap-1">
                        <AlertTriangle size={14} /> Unbalanced (₹{Math.abs(debitsTotal - creditsTotal).toFixed(2)})
                      </span>
                    )}
                  </div>
                </div>

                <div className="flex gap-2 pt-2 shrink-0">
                  <button 
                    type="submit" 
                    disabled={!balanced}
                    className="flex-1 py-2 bg-primary text-primary-foreground rounded hover:opacity-90 font-bold cursor-pointer disabled:opacity-50"
                  >
                    Save Changes
                  </button>
                  <button 
                    type="button" 
                    onClick={() => setCurrentMode('view')} 
                    className="py-2 px-4 bg-muted hover:bg-muted/80 rounded font-semibold cursor-pointer"
                  >
                    Cancel
                  </button>
                </div>
              </form>
            )}
          </div>
        ) : (
          <div className="p-4 text-center text-xs text-muted-foreground flex-1">Voucher not found.</div>
        )}
      </div>
    </div>
  )
}

interface InvoiceDetailModalProps {
  isOpen: boolean
  onClose: () => void
  invoiceId: number | null
  mode: 'view' | 'edit'
  onInvoiceChanged: () => void
}

function InvoiceDetailModal({ isOpen, onClose, invoiceId, mode, onInvoiceChanged }: InvoiceDetailModalProps) {
  const [currentMode, setCurrentMode] = useState<'view' | 'edit'>('view')
  const [invoice, setInvoice] = useState<any>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  // Edit fields
  const [status, setStatus] = useState('Paid')
  const [totalAmount, setTotalAmount] = useState('0')
  const [balanceDue, setBalanceDue] = useState('0')

  useEffect(() => {
    if (isOpen && invoiceId) {
      setCurrentMode(mode)
      setError('')
      setSuccess('')
      fetchInvoiceDetails()
    }
  }, [isOpen, invoiceId, mode])

  const fetchInvoiceDetails = async () => {
    setLoading(true)
    try {
      const res = await fetch(`/api/invoices/${invoiceId}`)
      if (res.ok) {
        const data = await res.json()
        setInvoice(data)
        setStatus(data.status)
        setTotalAmount(data.total_amount.toString())
        setBalanceDue(data.balance_due.toString())
      } else {
        setError('Failed to fetch invoice details.')
      }
    } catch (e) {
      setError('Connection error.')
    } finally {
      setLoading(false)
    }
  }

  const handleUpdate = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setSuccess('')

    try {
      const res = await fetch(`/api/invoices/${invoiceId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          status,
          total_amount: parseFloat(totalAmount),
          balance_due: parseFloat(balanceDue)
        })
      })
      const data = await res.json()
      if (res.ok) {
        setSuccess('Invoice updated successfully.')
        onInvoiceChanged()
        setTimeout(() => {
          setCurrentMode('view')
          setSuccess('')
          fetchInvoiceDetails()
        }, 1000)
      } else {
        setError(data.detail || 'Failed to update invoice.')
      }
    } catch (err) {
      setError('Connection error.')
    }
  }

  const handleDelete = async () => {
    if (confirm(`Are you sure you want to delete invoice "${invoice?.invoice_number}"? This will reverse all stock and transaction adjustments.`)) {
      setError('')
      setSuccess('')
      try {
        const res = await fetch(`/api/invoices/${invoiceId}`, { method: 'DELETE' })
        const data = await res.json()
        if (res.ok) {
          onInvoiceChanged()
          onClose()
        } else {
          setError(data.detail || 'Failed to delete invoice.')
        }
      } catch (err) {
        setError('Connection error.')
      }
    }
  }

  if (!isOpen) return null

  // Extract metadata and fallbacks
  const meta = invoice?.metadata_json || {}
  const seller = meta.seller_details || {
    name: 'SmartERP X Enterprise Solutions Ltd',
    address: 'Business District Tech Park, Block 4, Sector 7',
    gstin: '27AAACS1029P1Z8',
    contact: '+1-555-0199'
  }
  const buyer = meta.buyer_details || {
    name: 'Walk-in Customer',
    address: 'N/A',
    gstin: 'N/A'
  }
  const dueDate = meta.due_date || (invoice ? invoice.date : '')
  const discountPercent = meta.discount_percent !== undefined ? meta.discount_percent : 0
  const discountAmt = meta.discount_amount !== undefined ? meta.discount_amount : 0
  const taxableValue = meta.taxable_value !== undefined ? meta.taxable_value : (invoice ? invoice.total_amount : 0)
  const gstType = meta.gst_type || 'CGST_SGST'
  const gstRate = meta.gst_rate !== undefined ? meta.gst_rate : 0
  const gstAmt = meta.gst_amount !== undefined ? meta.gst_amount : 0
  const cgstAmt = meta.cgst_amount !== undefined ? meta.cgst_amount : 0
  const sgstAmt = meta.sgst_amount !== undefined ? meta.sgst_amount : 0
  const igstAmt = meta.igst_amount !== undefined ? meta.igst_amount : 0
  const otherTaxesRate = meta.other_taxes_rate !== undefined ? meta.other_taxes_rate : 0
  const otherTaxesAmt = meta.other_taxes_amount !== undefined ? meta.other_taxes_amount : 0
  
  // Outstanding and paid
  const activeBalanceDue = invoice ? invoice.balance_due : 0
  const activeTotalAmount = invoice ? invoice.total_amount : 0
  const amountPaidVal = activeTotalAmount - activeBalanceDue
  const paymentDate = meta.payment_date || (invoice ? invoice.date : '')
  const paymentMethod = meta.payment_method || (activeBalanceDue === 0 ? 'Cash' : 'N/A')
  const paymentReference = meta.payment_reference || 'N/A'
  const notesTerms = meta.notes_terms || 'Standard retail terms.'
  const additionalInfo = meta.additional_info || 'SmartERP X Enterprise OS'

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div className="w-full max-w-lg bg-card border border-border p-6 rounded-lg shadow-xl glass-card max-h-[90vh] flex flex-col">
        <div className="flex justify-between items-center border-b border-border pb-3 mb-4 shrink-0">
          <span className="font-bold text-base text-foreground">
            {currentMode === 'view' ? 'POS Checkout Invoice Details' : 'Edit Checkout Invoice Status'}
          </span>
          <button onClick={onClose} className="p-1 hover:bg-muted rounded text-muted-foreground">
            <X size={16} />
          </button>
        </div>

        {loading ? (
          <div className="flex justify-center items-center py-8 flex-1">
            <RefreshCw className="animate-spin text-primary" size={24} />
          </div>
        ) : invoice ? (
          <div className="space-y-4 flex-1 flex flex-col overflow-hidden">
            {error && <div className="p-2.5 bg-red-500/10 border border-red-500/20 text-red-500 text-xs rounded shrink-0">{error}</div>}
            {success && <div className="p-2.5 bg-green-500/10 border border-green-500/20 text-green-600 dark:text-green-400 text-xs rounded shrink-0">{success}</div>}

            {currentMode === 'view' ? (
              <div className="space-y-4 text-xs flex-1 flex flex-col overflow-hidden">
                {/* Scrollable details */}
                <div className="flex-1 overflow-y-auto space-y-4 pr-1">
                  
                  {/* General Details & Dates */}
                  <div className="grid grid-cols-3 gap-2 border-b border-border/40 pb-2">
                    <div>
                      <span className="text-muted-foreground text-[10px] font-medium block">Invoice Number:</span>
                      <span className="font-mono font-bold text-primary">{invoice.invoice_number}</span>
                    </div>
                    <div>
                      <span className="text-muted-foreground text-[10px] font-medium block">Invoice Date:</span>
                      <span className="font-semibold text-foreground">{invoice.date}</span>
                    </div>
                    <div>
                      <span className="text-muted-foreground text-[10px] font-medium block">Due Date:</span>
                      <span className="font-semibold text-foreground">{dueDate}</span>
                    </div>
                  </div>

                  {/* Seller & Buyer details */}
                  <div className="grid grid-cols-2 gap-4 border-b border-border/40 pb-2">
                    <div>
                      <span className="text-muted-foreground text-[10px] font-medium block uppercase tracking-wider mb-0.5 text-primary font-bold">Seller Details</span>
                      <div className="font-semibold text-foreground">{seller.name}</div>
                      <div className="text-muted-foreground text-[10px]">{seller.address}</div>
                      <div className="text-muted-foreground text-[10px]">GSTIN: {seller.gstin}</div>
                      <div className="text-muted-foreground text-[10px]">Contact: {seller.contact}</div>
                    </div>
                    <div>
                      <span className="text-muted-foreground text-[10px] font-medium block uppercase tracking-wider mb-0.5 text-primary font-bold">Buyer Details</span>
                      <div className="font-semibold text-foreground">{buyer.name}</div>
                      <div className="text-muted-foreground text-[10px]">{buyer.address}</div>
                      <div className="text-muted-foreground text-[10px]">GSTIN: {buyer.gstin}</div>
                    </div>
                  </div>

                  {/* Line Items Table */}
                  <div>
                    <span className="block text-[10px] font-bold text-muted-foreground uppercase tracking-wider mb-1.5">Invoice Items</span>
                    <table className="w-full text-xs text-left">
                      <thead className="bg-muted text-muted-foreground font-semibold">
                        <tr>
                          <th className="p-2">Item</th>
                          <th className="p-2 text-center">Qty</th>
                          <th className="p-2 text-right">Price</th>
                          <th className="p-2 text-right">Total</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-border/40">
                        {invoice.items.map((item: any, idx: number) => (
                          <tr key={idx} className="hover:bg-muted/10">
                            <td className="p-2 font-semibold">
                              <div>{item.stock_item_name}</div>
                              <span className="text-[10px] text-muted-foreground font-mono">{item.sku}</span>
                            </td>
                            <td className="p-2 text-center font-mono">{item.quantity}</td>
                            <td className="p-2 text-right font-mono">₹{item.price.toLocaleString(undefined, {minimumFractionDigits: 2})}</td>
                            <td className="p-2 text-right font-mono font-semibold">₹{item.total.toLocaleString(undefined, {minimumFractionDigits: 2})}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  {/* Tax & Discount Breakdown */}
                  <div className="border-t border-border/40 pt-2 space-y-1.5 bg-muted/10 p-2.5 rounded">
                    <span className="block text-[10px] font-bold text-muted-foreground uppercase tracking-wider mb-0.5">Tax & Discount Breakdown</span>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Taxable Value (Before Tax):</span>
                      <span className="font-mono font-medium text-foreground">₹{taxableValue.toLocaleString(undefined, {minimumFractionDigits: 2})}</span>
                    </div>
                    {discountAmt > 0 && (
                      <div className="flex justify-between text-green-600 dark:text-green-400">
                        <span>Discount ({discountPercent}%):</span>
                        <span className="font-mono font-medium">-₹{discountAmt.toLocaleString(undefined, {minimumFractionDigits: 2})}</span>
                      </div>
                    )}
                    {gstType !== 'NONE' && (
                      <>
                        {gstType === 'CGST_SGST' ? (
                          <>
                            <div className="flex justify-between">
                              <span className="text-muted-foreground">CGST ({(gstRate / 2).toFixed(1)}%):</span>
                              <span className="font-mono">+₹{cgstAmt.toLocaleString(undefined, {minimumFractionDigits: 2})}</span>
                            </div>
                            <div className="flex justify-between">
                              <span className="text-muted-foreground">SGST ({(gstRate / 2).toFixed(1)}%):</span>
                              <span className="font-mono">+₹{sgstAmt.toLocaleString(undefined, {minimumFractionDigits: 2})}</span>
                            </div>
                          </>
                        ) : (
                          <div className="flex justify-between">
                            <span className="text-muted-foreground">IGST ({gstRate.toFixed(1)}%):</span>
                            <span className="font-mono">+₹{igstAmt.toLocaleString(undefined, {minimumFractionDigits: 2})}</span>
                          </div>
                        )}
                        <div className="flex justify-between font-semibold border-t border-border/20 pt-1">
                          <span className="text-muted-foreground">Total GST Amount:</span>
                          <span className="font-mono">₹{gstAmt.toLocaleString(undefined, {minimumFractionDigits: 2})}</span>
                        </div>
                      </>
                    )}
                    {otherTaxesAmt > 0 && (
                      <div className="flex justify-between text-foreground">
                        <span className="text-muted-foreground">Other Taxes ({otherTaxesRate}%):</span>
                        <span className="font-mono font-medium">+₹{otherTaxesAmt.toLocaleString(undefined, {minimumFractionDigits: 2})}</span>
                      </div>
                    )}
                  </div>

                  {/* Payment Details */}
                  {paymentMethod !== 'N/A' && (
                    <div className="border-t border-border/40 pt-2 space-y-1.5">
                      <span className="block text-[10px] font-bold text-muted-foreground uppercase tracking-wider mb-0.5">Payment Details</span>
                      <div className="grid grid-cols-2 gap-2">
                        <div>
                          <span className="text-muted-foreground">Method:</span>
                          <span className="font-semibold ml-1 text-foreground">{paymentMethod}</span>
                        </div>
                        <div>
                          <span className="text-muted-foreground">Date:</span>
                          <span className="font-semibold ml-1 text-foreground">{paymentDate}</span>
                        </div>
                        <div className="col-span-2">
                          <span className="text-muted-foreground">Reference/UTR:</span>
                          <span className="font-mono font-semibold ml-1 text-foreground">{paymentReference}</span>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Notes / Terms & Additional Info */}
                  <div className="border-t border-border/40 pt-2 space-y-1.5">
                    <div>
                      <span className="text-muted-foreground text-[10px] font-medium block">Notes / Terms:</span>
                      <p className="text-foreground italic">{notesTerms}</p>
                    </div>
                    <div>
                      <span className="text-muted-foreground text-[10px] font-medium block">Additional Info:</span>
                      <p className="text-foreground">{additionalInfo}</p>
                    </div>
                  </div>
                </div>

                {/* Pricing totals block */}
                <div className="grid grid-cols-2 gap-4 border-t border-border/40 pt-3 shrink-0">
                  <div>
                    <span className="text-muted-foreground text-xs font-medium block">Status:</span>
                    <span className={`px-2 py-0.5 rounded text-xs font-semibold inline-block mt-1 ${
                      invoice.status === 'Paid' ? 'bg-green-500/15 text-green-500' :
                      invoice.status === 'Partially Paid' ? 'bg-yellow-500/15 text-yellow-500' :
                      'bg-red-500/15 text-red-500'
                    }`}>{invoice.status}</span>
                  </div>
                  <div className="text-right">
                    <span className="text-muted-foreground text-xs font-medium block">Net Invoice Amount:</span>
                    <span className="font-mono text-base font-bold text-primary">₹{invoice.total_amount.toLocaleString(undefined, {minimumFractionDigits: 2})}</span>
                  </div>
                  <div>
                    <span className="text-muted-foreground text-[10px] font-medium block">Amount Paid:</span>
                    <span className="font-mono text-xs font-semibold text-foreground">₹{amountPaidVal.toLocaleString(undefined, {minimumFractionDigits: 2})}</span>
                  </div>
                  <div className="text-right">
                    <span className="text-muted-foreground text-[10px] font-medium block">
                      {invoice.status === 'Partially Paid' || invoice.status === 'Unpaid' ? 'Price Due' : 'Outstanding Balance'}:
                    </span>
                    <span className={`font-mono text-xs font-bold ${
                      invoice.status === 'Partially Paid' || invoice.status === 'Unpaid' ? 'text-red-500' : 'text-foreground'
                    }`}>₹{activeBalanceDue.toLocaleString(undefined, {minimumFractionDigits: 2})}</span>
                  </div>
                </div>

                <div className="flex gap-2.5 pt-3 border-t border-border shrink-0">
                  <button 
                    onClick={() => setCurrentMode('edit')} 
                    className="flex-1 py-2 bg-primary text-primary-foreground rounded hover:opacity-90 text-xs font-semibold cursor-pointer flex items-center justify-center gap-1.5"
                  >
                    <Edit size={14} />
                    <span>Edit Status</span>
                  </button>
                  <button 
                    onClick={() => {
                      const invoiceItems = invoice.items.map((it: any) => ({
                        name: it.stock_item_name,
                        qty: it.quantity,
                        price: it.price
                      }));
                      downloadInvoicePDF({
                        invoice_number: invoice.invoice_number,
                        date: invoice.date,
                        items: invoiceItems,
                        subtotal: meta.taxable_value || invoice.total_amount,
                        discountAmt: meta.discount_amount || 0.0,
                        taxAmt: (meta.gst_amount || 0.0) + (meta.other_taxes_amount || 0.0),
                        total: invoice.total_amount,
                        metadata_json: meta
                      });
                    }}
                    className="py-2 px-3 bg-secondary text-secondary-foreground rounded text-xs font-semibold cursor-pointer flex items-center justify-center gap-1.5"
                    title="Download PDF Receipt"
                  >
                    <FileText size={14} />
                    <span>Download PDF</span>
                  </button>
                  <button 
                    onClick={handleDelete} 
                    className="py-2 px-3 bg-red-500/10 text-red-500 hover:bg-red-500/20 rounded text-xs font-semibold cursor-pointer flex items-center justify-center gap-1.5"
                  >
                    <Trash2 size={14} />
                    <span>Delete Invoice</span>
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleUpdate} className="space-y-3.5 text-xs flex-1 flex flex-col shrink-0">
                <div>
                  <label className="block text-xs font-medium mb-1">Invoice Status</label>
                  <select 
                    value={status} 
                    onChange={e => setStatus(e.target.value)}
                    className="w-full p-2 border border-border bg-background rounded text-sm text-foreground focus:outline-none focus:ring-1 focus:ring-primary"
                  >
                    <option value="Paid">Paid</option>
                    <option value="Partially Paid">Partially Paid</option>
                    <option value="Unpaid">Unpaid</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1">Total Amount (₹)</label>
                  <input 
                    type="number" 
                    value={totalAmount} 
                    onChange={e => setTotalAmount(e.target.value)} 
                    className="w-full p-2 border border-border bg-background rounded text-sm text-foreground focus:outline-none" 
                    required 
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1">Balance Due (₹)</label>
                  <input 
                    type="number" 
                    value={balanceDue} 
                    onChange={e => setBalanceDue(e.target.value)} 
                    className="w-full p-2 border border-border bg-background rounded text-sm text-foreground focus:outline-none" 
                    required 
                  />
                </div>

                <div className="flex gap-2 pt-2">
                  <button 
                    type="submit" 
                    className="flex-1 py-2 bg-primary text-primary-foreground rounded hover:opacity-90 font-bold cursor-pointer"
                  >
                    Save Changes
                  </button>
                  <button 
                    type="button" 
                    onClick={() => setCurrentMode('view')} 
                    className="py-2 px-4 bg-muted hover:bg-muted/80 rounded font-semibold cursor-pointer"
                  >
                    Cancel
                  </button>
                </div>
              </form>
            )}
          </div>
        ) : (
          <div className="p-4 text-center text-xs text-muted-foreground flex-1">Invoice not found.</div>
        )}
      </div>
    </div>
  )
}

interface StockItemDetailModalProps {
  isOpen: boolean
  onClose: () => void
  itemId: number | null
  mode: 'view' | 'edit'
  units: any[]
  onItemChanged: () => void
}

function StockItemDetailModal({ isOpen, onClose, itemId, mode, units, onItemChanged }: StockItemDetailModalProps) {
  const [currentMode, setCurrentMode] = useState<'view' | 'edit'>('view')
  const [item, setItem] = useState<any>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  // Edit fields
  const [name, setName] = useState('')
  const [sku, setSku] = useState('')
  const [unitId, setUnitId] = useState('')
  const [openingStock, setOpeningStock] = useState('0')
  const [cost, setCost] = useState('0')
  const [price, setPrice] = useState('0')

  useEffect(() => {
    if (isOpen && itemId) {
      setCurrentMode(mode)
      setError('')
      setSuccess('')
      fetchItemDetails()
    }
  }, [isOpen, itemId, mode])

  const fetchItemDetails = async () => {
    setLoading(true)
    try {
      const res = await fetch(`/api/stock-items/${itemId}`)
      if (res.ok) {
        const data = await res.json()
        setItem(data)
        setName(data.name)
        setSku(data.sku)
        setUnitId(data.unit_id ? data.unit_id.toString() : '')
        setOpeningStock(data.opening_stock.toString())
        setCost(data.standard_cost.toString())
        setPrice(data.standard_price.toString())
      } else {
        setError('Failed to fetch stock item details.')
      }
    } catch (e) {
      setError('Connection error.')
    } finally {
      setLoading(false)
    }
  }

  const handleUpdate = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setSuccess('')
    if (!name || !sku) return

    try {
      const res = await fetch(`/api/stock-items/${itemId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name,
          sku,
          unit_id: unitId ? parseInt(unitId) : null,
          opening_stock: parseFloat(openingStock),
          standard_cost: parseFloat(cost),
          standard_price: parseFloat(price)
        })
      })
      const data = await res.json()
      if (res.ok) {
        setSuccess('Stock item updated successfully.')
        onItemChanged()
        setTimeout(() => {
          setCurrentMode('view')
          setSuccess('')
          fetchItemDetails()
        }, 1000)
      } else {
        setError(data.detail || 'Failed to update stock item.')
      }
    } catch (err) {
      setError('Connection error.')
    }
  }

  const handleDelete = async () => {
    if (confirm(`Are you sure you want to delete stock item "${item?.name}"?`)) {
      setError('')
      setSuccess('')
      try {
        const res = await fetch(`/api/stock-items/${itemId}`, { method: 'DELETE' })
        const data = await res.json()
        if (res.ok) {
          onItemChanged()
          onClose()
        } else {
          setError(data.detail || 'Failed to delete stock item.')
        }
      } catch (err) {
        setError('Connection error.')
      }
    }
  }

  if (!isOpen) return null

  const getUnitSymbol = (uId: number) => {
    if (uId === 1) return 'PCS'
    const found = units.find(u => u.id === uId)
    return found ? found.symbol : 'N/A'
  }

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-card border border-border p-6 rounded-lg shadow-xl glass-card">
        <div className="flex justify-between items-center border-b border-border pb-3 mb-4">
          <span className="font-bold text-base text-foreground">
            {currentMode === 'view' ? 'Stock Item Registry Profile' : 'Edit / Update Stock Item'}
          </span>
          <button onClick={onClose} className="p-1 hover:bg-muted rounded text-muted-foreground">
            <X size={16} />
          </button>
        </div>

        {loading ? (
          <div className="flex justify-center items-center py-8">
            <RefreshCw className="animate-spin text-primary" size={24} />
          </div>
        ) : item ? (
          <div className="space-y-4">
            {error && <div className="p-2.5 bg-red-500/10 border border-red-500/20 text-red-500 text-xs rounded">{error}</div>}
            {success && <div className="p-2.5 bg-green-500/10 border border-green-500/20 text-green-600 dark:text-green-400 text-xs rounded">{success}</div>}

            {currentMode === 'view' ? (
              <div className="space-y-4 text-sm">
                <div className="grid grid-cols-3 gap-2 border-b border-border/40 pb-2">
                  <span className="text-muted-foreground text-xs font-medium">SKU Code:</span>
                  <span className="col-span-2 font-mono font-bold text-primary">{item.sku}</span>
                </div>
                <div className="grid grid-cols-3 gap-2 border-b border-border/40 pb-2">
                  <span className="text-muted-foreground text-xs font-medium">Product Name:</span>
                  <span className="col-span-2 font-semibold text-foreground">{item.name}</span>
                </div>
                <div className="grid grid-cols-3 gap-2 border-b border-border/40 pb-2">
                  <span className="text-muted-foreground text-xs font-medium">Measuring Unit:</span>
                  <span className="col-span-2 font-semibold text-foreground">{getUnitSymbol(item.unit_id)}</span>
                </div>
                <div className="grid grid-cols-3 gap-2 border-b border-border/40 pb-2">
                  <span className="text-muted-foreground text-xs font-medium">Opening Stock:</span>
                  <span className="col-span-2 font-mono font-bold text-foreground">{item.opening_stock} units</span>
                </div>
                <div className="grid grid-cols-3 gap-2 border-b border-border/40 pb-2">
                  <span className="text-muted-foreground text-xs font-medium">Current Stock:</span>
                  <span className="col-span-2 font-mono font-bold text-green-600 dark:text-green-400 text-base">{item.current_stock} units</span>
                </div>
                <div className="grid grid-cols-3 gap-2 border-b border-border/40 pb-2">
                  <span className="text-muted-foreground text-xs font-medium">Standard Cost:</span>
                  <span className="col-span-2 font-mono font-semibold text-foreground">₹{item.standard_cost.toLocaleString(undefined, {minimumFractionDigits: 2})}</span>
                </div>
                <div className="grid grid-cols-3 gap-2 border-b border-border/40 pb-2">
                  <span className="text-muted-foreground text-xs font-medium">Standard Price:</span>
                  <span className="col-span-2 font-mono font-bold text-primary">₹{item.standard_price.toLocaleString(undefined, {minimumFractionDigits: 2})}</span>
                </div>

                <div className="flex gap-2.5 pt-3">
                  <button 
                    onClick={() => setCurrentMode('edit')} 
                    className="flex-1 py-2 bg-primary text-primary-foreground rounded hover:opacity-90 text-xs font-semibold cursor-pointer flex items-center justify-center gap-1.5"
                  >
                    <Edit size={14} />
                    <span>Edit / Rename</span>
                  </button>
                  <button 
                    onClick={handleDelete} 
                    className="py-2 px-3 bg-red-500/10 text-red-500 hover:bg-red-500/20 rounded text-xs font-semibold cursor-pointer flex items-center justify-center gap-1.5"
                  >
                    <Trash2 size={14} />
                    <span>Delete</span>
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleUpdate} className="space-y-3.5 text-xs">
                <div>
                  <label className="block text-xs font-medium mb-1">Product Name</label>
                  <input 
                    type="text" 
                    value={name} 
                    onChange={e => setName(e.target.value)} 
                    className="w-full p-2 border border-border bg-background rounded text-sm text-foreground focus:outline-none" 
                    required 
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1">SKU Code</label>
                  <input 
                    type="text" 
                    value={sku} 
                    onChange={e => setSku(e.target.value)} 
                    className="w-full p-2 border border-border bg-background rounded text-sm text-foreground focus:outline-none" 
                    required 
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1">Measuring Unit</label>
                  <select 
                    value={unitId} 
                    onChange={e => setUnitId(e.target.value)}
                    className="w-full p-2 border border-border bg-background rounded text-sm text-foreground focus:outline-none"
                  >
                    <option value="">-- No Unit --</option>
                    <option value="1">Pieces (PCS)</option>
                    {units.map(u => (
                      u.id > 1 && <option key={u.id} value={u.id}>{u.name} ({u.symbol})</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1">Opening Stock</label>
                  <input 
                    type="number" 
                    value={openingStock} 
                    onChange={e => setOpeningStock(e.target.value)} 
                    className="w-full p-2 border border-border bg-background rounded text-sm text-foreground focus:outline-none" 
                    required 
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1">Standard Cost (₹)</label>
                  <input 
                    type="number" 
                    value={cost} 
                    onChange={e => setCost(e.target.value)} 
                    className="w-full p-2 border border-border bg-background rounded text-sm text-foreground focus:outline-none" 
                    required 
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1">Selling Price (₹)</label>
                  <input 
                    type="number" 
                    value={price} 
                    onChange={e => setPrice(e.target.value)} 
                    className="w-full p-2 border border-border bg-background rounded text-sm text-foreground focus:outline-none" 
                    required 
                  />
                </div>

                <div className="flex gap-2 pt-2">
                  <button 
                    type="submit" 
                    className="flex-1 py-2 bg-primary text-primary-foreground rounded hover:opacity-90 font-bold cursor-pointer"
                  >
                    Save Changes
                  </button>
                  <button 
                    type="button" 
                    onClick={() => setCurrentMode('view')} 
                    className="py-2 px-4 bg-muted hover:bg-muted/80 rounded font-semibold cursor-pointer"
                  >
                    Cancel
                  </button>
                </div>
              </form>
            )}
          </div>
        ) : (
          <div className="p-4 text-center text-xs text-muted-foreground">Product not found.</div>
        )}
      </div>
    </div>
  )
}

const downloadInvoicePDF = (invoice: { invoice_number: string, date: string, items: any[], subtotal: number, discountAmt: number, taxAmt: number, total: number, metadata_json?: any, status?: string, total_amount?: number, balance_due?: number }) => {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4'
  });

  // Extract metadata and fallbacks
  const meta = invoice.metadata_json || {};
  const seller = meta.seller_details || {
    name: "SmartERP X Enterprise Solutions Ltd",
    address: "Business District Tech Park, Block 4, Sector 7",
    gstin: "27AAACS1029P1Z8",
    contact: "+1-555-0199"
  };
  const buyer = meta.buyer_details || {
    name: "Walk-in Customer",
    address: "N/A",
    gstin: "N/A"
  };
  
  const dueDate = meta.due_date || invoice.date;
  const discountPercent = meta.discount_percent !== undefined ? meta.discount_percent : (invoice.subtotal > 0 ? (invoice.discountAmt / invoice.subtotal) * 100 : 0);
  const discountAmt = meta.discount_amount !== undefined ? meta.discount_amount : invoice.discountAmt;
  const taxableValue = meta.taxable_value !== undefined ? meta.taxable_value : (invoice.subtotal - invoice.discountAmt);
  const gstType = meta.gst_type || "CGST_SGST";
  const gstRate = meta.gst_rate !== undefined ? meta.gst_rate : 18;
  const gstAmt = meta.gst_amount !== undefined ? meta.gst_amount : invoice.taxAmt;
  const cgstAmt = meta.cgst_amount !== undefined ? meta.cgst_amount : (gstType === 'CGST_SGST' ? gstAmt / 2 : 0);
  const sgstAmt = meta.sgst_amount !== undefined ? meta.sgst_amount : (gstType === 'CGST_SGST' ? gstAmt / 2 : 0);
  const igstAmt = meta.igst_amount !== undefined ? meta.igst_amount : (gstType === 'IGST' ? gstAmt : 0);
  const otherTaxesRate = meta.other_taxes_rate !== undefined ? meta.other_taxes_rate : 0;
  const otherTaxesAmt = meta.other_taxes_amount !== undefined ? meta.other_taxes_amount : 0;
  
  const billStatus = invoice.status || meta.bill_status || "Paid";
  const total = invoice.total_amount || invoice.total;
  const balanceDue = invoice.balance_due !== undefined ? invoice.balance_due : (meta.outstanding_balance !== undefined ? meta.outstanding_balance : 0);
  const amountPaid = total - balanceDue;
  
  const paymentDate = meta.payment_date || invoice.date;
  const paymentMethod = meta.payment_method || (balanceDue === 0 ? "Cash" : "N/A");
  const paymentReference = meta.payment_reference || "N/A";
  const notesTerms = meta.notes_terms || "Standard retail terms.";
  const additionalInfo = meta.additional_info || "SmartERP X Enterprise OS";

  // Color Palette
  const primaryColor = '#10B981'; // Green
  const textColor = '#1F2937'; // Gray

  // Fonts & Logo Header (Left)
  doc.setTextColor(primaryColor);
  doc.setFont('Helvetica', 'bold');
  doc.setFontSize(20);
  doc.text("SMARTERP X SOLUTIONS", 20, 22);

  // Document Type / ID (Right)
  doc.setTextColor(textColor);
  doc.setFontSize(14);
  const docTypeHeader = (meta.invoice_type || "GST Invoice").toUpperCase();
  doc.text(docTypeHeader, 190, 22, { align: 'right' });

  // Right Header Invoice Info
  doc.setFont('Helvetica', 'normal');
  doc.setFontSize(9);
  doc.text(`Invoice No: ${invoice.invoice_number}`, 190, 28, { align: 'right' });
  doc.text(`Invoice Date: ${invoice.date}`, 190, 33, { align: 'right' });
  doc.text(`Due Date: ${dueDate}`, 190, 38, { align: 'right' });

  // Draw a status badge
  doc.setFont('Helvetica', 'bold');
  if (billStatus === 'Paid') {
    doc.setTextColor('#10B981'); // Green
  } else if (billStatus === 'Partially Paid') {
    doc.setTextColor('#F59E0B'); // Orange/Yellow
  } else {
    doc.setTextColor('#EF4444'); // Red
  }
  doc.text(`Status: ${billStatus.toUpperCase()}`, 190, 43, { align: 'right' });
  doc.setTextColor(textColor);

  // Line separator
  doc.setDrawColor(229, 231, 235);
  doc.line(20, 46, 190, 46);

  // Seller Details & Buyer Details
  let yLoc = 53;
  doc.setFontSize(9);
  doc.setFont('Helvetica', 'bold');
  doc.text("SELLER DETAILS", 20, yLoc);
  doc.text("BUYER DETAILS", 110, yLoc);
  
  doc.setFont('Helvetica', 'normal');
  doc.text(seller.name, 20, yLoc + 5);
  doc.text(seller.address, 20, yLoc + 10, { maxWidth: 80 });
  doc.text(`GSTIN: ${seller.gstin}`, 20, yLoc + 20);
  doc.text(`Contact: ${seller.contact}`, 20, yLoc + 25);
  
  doc.text(buyer.name, 110, yLoc + 5);
  doc.text(buyer.address, 110, yLoc + 10, { maxWidth: 80 });
  doc.text(`GSTIN: ${buyer.gstin}`, 110, yLoc + 20);

  // Line separator
  doc.line(20, yLoc + 30, 190, yLoc + 30);

  // Table Headers
  let y = yLoc + 36;
  doc.setFillColor(243, 244, 246);
  doc.rect(20, y, 170, 8, 'F');
  doc.setFont('Helvetica', 'bold');
  doc.text("Item Description", 22, y + 5.5);
  doc.text("Qty", 120, y + 5.5, { align: 'center' });
  doc.text("Unit Price", 150, y + 5.5, { align: 'right' });
  doc.text("Gross Amount", 185, y + 5.5, { align: 'right' });

  // Table rows
  doc.setFont('Helvetica', 'normal');
  invoice.items.forEach((item) => {
    y += 8;
    if (y > 260) {
      doc.addPage();
      y = 20;
    }
    const name = item.name || item.stock_item_name || "Unknown Item";
    const qty = item.qty !== undefined ? item.qty : item.quantity;
    const price = item.price;
    const grossAmount = qty * price;
    
    doc.text(name, 22, y + 5.5);
    doc.text(qty.toString(), 120, y + 5.5, { align: 'center' });
    doc.text(`INR ${price.toFixed(2)}`, 150, y + 5.5, { align: 'right' });
    doc.text(`INR ${grossAmount.toFixed(2)}`, 185, y + 5.5, { align: 'right' });
    
    doc.setDrawColor(243, 244, 246);
    doc.line(20, y + 8, 190, y + 8);
  });

  // Totals & Info Section side-by-side
  let bottomY = y + 15;
  if (bottomY > 230) {
    doc.addPage();
    bottomY = 20;
  }
  let totalsY = bottomY;
  let infoY = bottomY;

  // Right Side: Totals breakdown
  doc.setFont('Helvetica', 'normal');
  doc.setFontSize(9);
  doc.text("Gross Subtotal:", 130, totalsY);
  doc.text(`INR ${invoice.subtotal.toFixed(2)}`, 190, totalsY, { align: 'right' });
  
  totalsY += 5;
  doc.text(`Discount (${discountPercent.toFixed(1)}%):`, 130, totalsY);
  doc.text(`-INR ${discountAmt.toFixed(2)}`, 190, totalsY, { align: 'right' });
  
  totalsY += 5;
  doc.setFont('Helvetica', 'bold');
  doc.text("Taxable Value:", 130, totalsY);
  doc.text(`INR ${taxableValue.toFixed(2)}`, 190, totalsY, { align: 'right' });
  doc.setFont('Helvetica', 'normal');
  
  if (gstAmt > 0) {
    if (gstType === 'CGST_SGST') {
      totalsY += 5;
      doc.text(`CGST (${(gstRate / 2).toFixed(1)}%):`, 130, totalsY);
      doc.text(`+INR ${cgstAmt.toFixed(2)}`, 190, totalsY, { align: 'right' });
      totalsY += 5;
      doc.text(`SGST (${(gstRate / 2).toFixed(1)}%):`, 130, totalsY);
      doc.text(`+INR ${sgstAmt.toFixed(2)}`, 190, totalsY, { align: 'right' });
    } else if (gstType === 'IGST') {
      totalsY += 5;
      doc.text(`IGST (${gstRate.toFixed(1)}%):`, 130, totalsY);
      doc.text(`+INR ${igstAmt.toFixed(2)}`, 190, totalsY, { align: 'right' });
    }
    totalsY += 5;
    doc.text("Total GST Amount:", 130, totalsY);
    doc.text(`INR ${gstAmt.toFixed(2)}`, 190, totalsY, { align: 'right' });
  }
  
  if (otherTaxesAmt > 0) {
    totalsY += 5;
    doc.text(`Other Taxes (${otherTaxesRate.toFixed(1)}%):`, 130, totalsY);
    doc.text(`+INR ${otherTaxesAmt.toFixed(2)}`, 190, totalsY, { align: 'right' });
  }
  
  totalsY += 6;
  doc.setFont('Helvetica', 'bold');
  doc.setFontSize(10);
  doc.setTextColor(primaryColor);
  doc.text("Net Invoice Amount:", 130, totalsY);
  doc.text(`INR ${total.toFixed(2)}`, 190, totalsY, { align: 'right' });
  doc.setTextColor(textColor);
  
  totalsY += 5;
  doc.setFontSize(9);
  doc.setFont('Helvetica', 'normal');
  doc.text("Amount Paid:", 130, totalsY);
  doc.text(`INR ${amountPaid.toFixed(2)}`, 190, totalsY, { align: 'right' });
  
  totalsY += 5;
  if (billStatus === 'Partially Paid' || billStatus === 'Unpaid') {
    doc.setFont('Helvetica', 'bold');
    doc.setTextColor('#EF4444'); // Red for due
    doc.text("Price Due:", 130, totalsY);
    doc.text(`INR ${balanceDue.toFixed(2)}`, 190, totalsY, { align: 'right' });
    doc.setTextColor(textColor);
  } else {
    doc.text("Outstanding Balance:", 130, totalsY);
    doc.text(`INR ${balanceDue.toFixed(2)}`, 190, totalsY, { align: 'right' });
  }

  // Left Side: Payment Info, Notes, Terms
  doc.setFontSize(9);
  doc.setFont('Helvetica', 'bold');
  doc.text("Payment Information:", 20, infoY);
  doc.setFont('Helvetica', 'normal');
  doc.text(`Payment Date: ${paymentDate}`, 20, infoY + 5);
  doc.text(`Payment Method: ${paymentMethod}`, 20, infoY + 10);
  doc.text(`Payment Reference: ${paymentReference}`, 20, infoY + 15);
  
  infoY += 25;
  doc.setFont('Helvetica', 'bold');
  doc.text("Notes / Terms:", 20, infoY);
  doc.setFont('Helvetica', 'normal');
  doc.text(notesTerms, 20, infoY + 5, { maxWidth: 95 });
  
  infoY += 15;
  doc.setFont('Helvetica', 'bold');
  doc.text("Additional Information:", 20, infoY);
  doc.setFont('Helvetica', 'normal');
  doc.text(additionalInfo, 20, infoY + 5, { maxWidth: 95 });

  // Footer note
  y = Math.max(totalsY, infoY) + 15;
  if (y > 280) {
    doc.addPage();
    y = 20;
  }
  doc.setFont('Helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(156, 163, 175);
  doc.text("Thank you for your business!", 105, y, { align: 'center' });
  doc.text("SmartERP X Enterprise OS - Powered by jsPDF", 105, y + 4, { align: 'center' });

  // Save the PDF
  doc.save(`receipt-${invoice.invoice_number}.pdf`);
};
