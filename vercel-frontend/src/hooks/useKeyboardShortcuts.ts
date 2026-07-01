import { useEffect } from 'react'
import { useWorkspaceStore } from '../store/workspaceStore'

export const useKeyboardShortcuts = () => {
  const { 
    activeTab, 
    previousTab,
    openTab, 
    closeTab, 
    setActiveTab, 
    toggleCommandPalette, 
    toggleCompanySelector,
    toggleFinancialYear,
    toggleCompanyInfo,
    toggleCalculator,
    toggleStockTransfer,
    toggleMiscCharges,
    isCommandPaletteOpen,
    isCompanySelectorOpen,
    isFinancialYearOpen,
    isCompanyInfoOpen,
    isCalculatorOpen,
    isStockTransferOpen,
    isMiscChargesOpen,
    setSelectedVoucherType,
    setActiveReport
  } = useWorkspaceStore()

  useEffect(() => {
    let isFDown = false

    const handleKeyDown = (e: KeyboardEvent) => {
      // Helper to stop propagation and prevent default action
      const preventAndExecute = (action: () => void) => {
        e.preventDefault()
        e.stopPropagation()
        action()
      }

      const key = e.key.toLowerCase()
      const code = e.code

      const target = e.target as HTMLElement
      const isInput = target && (
        target.tagName === 'INPUT' || 
        target.tagName === 'TEXTAREA' || 
        target.isContentEditable
      )

      if (key === 'f') {
        if (!isInput) {
          isFDown = true
        }
      }

      // ==========================================
      // 1. FUNCTION KEYS GROUP (Plain F1-F9 and Ctrl+Shift F1-F9 / 1-9 for Electron)
      // ==========================================
      
      // F1 = Company Selection
      if (key === 'f1' || (e.shiftKey && e.ctrlKey && (key === '1' || code === 'Digit1' || key === 'f1' || code === 'F1')) || (isFDown && !isInput && (key === '1' || code === 'Digit1'))) {
        preventAndExecute(() => toggleCompanySelector(true))
      }
      // F2 = Change Financial Year
      else if (key === 'f2' || (e.shiftKey && e.ctrlKey && (key === '2' || code === 'Digit2' || key === 'f2' || code === 'F2')) || (isFDown && !isInput && (key === '2' || code === 'Digit2'))) {
        preventAndExecute(() => toggleFinancialYear(true))
      }
      // F3 = Company Information
      else if (key === 'f3' || (e.shiftKey && e.ctrlKey && (key === '3' || code === 'Digit3' || key === 'f3' || code === 'F3')) || (isFDown && !isInput && (key === '3' || code === 'Digit3'))) {
        preventAndExecute(() => toggleCompanyInfo(true))
      }
      // F4 = Calculator
      else if (key === 'f4' || (e.shiftKey && e.ctrlKey && (key === '4' || code === 'Digit4' || key === 'f4' || code === 'F4')) || (isFDown && !isInput && (key === '4' || code === 'Digit4'))) {
        preventAndExecute(() => toggleCalculator(true))
      }
      // F5 = Payment Voucher
      else if (key === 'f5' || (e.shiftKey && e.ctrlKey && (key === '5' || code === 'Digit5' || key === 'f5' || code === 'F5')) || (isFDown && !isInput && (key === '5' || code === 'Digit5'))) {
        preventAndExecute(() => {
          openTab('vouchers', 'Vouchers Center')
          setSelectedVoucherType('Payment')
        })
      }
      // F6 = Receipt Voucher
      else if (key === 'f6' || (e.shiftKey && e.ctrlKey && (key === '6' || code === 'Digit6' || key === 'f6' || code === 'F6')) || (isFDown && !isInput && (key === '6' || code === 'Digit6'))) {
        preventAndExecute(() => {
          openTab('vouchers', 'Vouchers Center')
          setSelectedVoucherType('Receipt')
        })
      }
      // F7 = Journal Voucher
      else if (key === 'f7' || (e.shiftKey && e.ctrlKey && (key === '7' || code === 'Digit7' || key === 'f7' || code === 'F7')) || (isFDown && !isInput && (key === '7' || code === 'Digit7'))) {
        preventAndExecute(() => {
          openTab('vouchers', 'Vouchers Center')
          setSelectedVoucherType('Journal')
        })
      }
      // F8 = Sales Voucher (Alt + F8 = Credit Note)
      else if (key === 'f8' || (e.shiftKey && e.ctrlKey && (key === '8' || code === 'Digit8' || key === 'f8' || code === 'F8')) || (isFDown && !isInput && (key === '8' || code === 'Digit8'))) {
        if (e.altKey) {
          preventAndExecute(() => {
            openTab('vouchers', 'Vouchers Center')
            setSelectedVoucherType('Credit Note')
          })
        } else {
          preventAndExecute(() => {
            openTab('vouchers', 'Vouchers Center')
            setSelectedVoucherType('Sales')
          })
        }
      }
      // F9 = Purchase Voucher (Alt + F9 = Debit Note)
      else if (key === 'f9' || (e.shiftKey && e.ctrlKey && (key === '9' || code === 'Digit9' || key === 'f9' || code === 'F9')) || (isFDown && !isInput && (key === '9' || code === 'Digit9'))) {
        if (e.altKey) {
          preventAndExecute(() => {
            openTab('vouchers', 'Vouchers Center')
            setSelectedVoucherType('Debit Note')
          })
        } else {
          preventAndExecute(() => {
            openTab('vouchers', 'Vouchers Center')
            setSelectedVoucherType('Purchase')
          })
        }
      }

      // ==========================================
      // 2. ESCAPE KEY (Previous Screen / Close Modals)
      // ==========================================
      else if (key === 'escape') {
        preventAndExecute(() => {
          if (isCommandPaletteOpen) toggleCommandPalette(false)
          else if (isCompanySelectorOpen) toggleCompanySelector(false)
          else if (isFinancialYearOpen) toggleFinancialYear(false)
          else if (isCompanyInfoOpen) toggleCompanyInfo(false)
          else if (isCalculatorOpen) toggleCalculator(false)
          else if (isStockTransferOpen) toggleStockTransfer(false)
          else if (isMiscChargesOpen) toggleMiscCharges(false)
          else {
            if (previousTab && previousTab !== activeTab) {
              setActiveTab(previousTab)
            } else if (activeTab !== 'dashboard') {
              setActiveTab('dashboard')
            }
          }
        })
      }

      // ==========================================
      // 3. CTRL SHORTCUTS
      // ==========================================
      else if (e.ctrlKey) {
        // Shift+P = PDF Export (Reports or Invoice)
        if (e.shiftKey && key === 'p') {
          preventAndExecute(() => {
            if (activeTab === 'reports') {
              window.dispatchEvent(new CustomEvent('export-active-report'))
            } else if (activeTab === 'billing') {
              window.dispatchEvent(new CustomEvent('export-pdf-invoice'))
            }
          })
        }
        else if (!e.altKey && !e.shiftKey) {
          if (key === 'h') {
            preventAndExecute(() => setActiveTab('dashboard'))
          }
          else if (key === 'k') {
            preventAndExecute(() => toggleCommandPalette(true))
          }
          else if (key === 'q') {
            preventAndExecute(() => {
              sessionStorage.removeItem('smarterp-token')
              window.location.reload()
            })
          }
          else if (key === 'i') {
            preventAndExecute(() => openTab('inventory', 'Inventory Master'))
          }
          else if (key === 'n') {
            preventAndExecute(() => {
              openTab('inventory', 'Inventory Master')
              setTimeout(() => document.getElementById('item-name')?.focus(), 80)
            })
          }
          else if (key === 'e') {
            // CTRL + E = Edit Item (Inventory search)
            preventAndExecute(() => {
              openTab('inventory', 'Inventory Master')
              setTimeout(() => document.getElementById('search-stock-items')?.focus(), 80)
            })
          }
          else if (key === 't') {
            preventAndExecute(() => toggleStockTransfer(true))
          }
          else if (key === 'r') {
            // CTRL + R = Stock Report (open reports and select stock_summary)
            preventAndExecute(() => {
              openTab('reports', 'Financial Reports')
              setActiveReport('stock_summary')
            })
          }
          else if (key === 'b') {
            preventAndExecute(() => {
              if (activeTab !== 'billing') {
                openTab('billing', 'Billing Terminal')
              } else {
                window.dispatchEvent(new CustomEvent('commit-pos-invoice'))
              }
            })
          }
          else if (key === 'p') {
            preventAndExecute(() => {
              window.dispatchEvent(new CustomEvent('print-pos-invoice'))
            })
          }
          else if (key === 'm') {
            // CTRL + M = Email Invoice
            preventAndExecute(() => {
              window.dispatchEvent(new CustomEvent('email-pos-invoice'))
            })
          }
        }
      }

      // ==========================================
      // 4. ALT SHORTCUTS
      // ==========================================
      else if (e.altKey && !e.ctrlKey && !e.shiftKey) {
        if (key === 'l') {
          preventAndExecute(() => {
            openTab('ledgers', 'Ledger Accounts')
            setTimeout(() => document.getElementById('ledger-name')?.focus(), 80)
          })
        }
        else if (key === 'a') {
          preventAndExecute(() => {
            openTab('ledgers', 'Ledger Accounts')
            setTimeout(() => document.getElementById('alter-ledger-search')?.focus(), 80)
          })
        }
        else if (key === 'g') {
          preventAndExecute(() => {
            openTab('ledgers', 'Ledger Accounts')
            setTimeout(() => document.getElementById('group-name')?.focus(), 80)
          })
        }
        else if (key === 's') {
          preventAndExecute(() => {
            openTab('inventory', 'Inventory Master')
            setTimeout(() => document.getElementById('item-name')?.focus(), 80)
          })
        }
        else if (key === 'u') {
          preventAndExecute(() => {
            openTab('inventory', 'Inventory Master')
            setTimeout(() => document.getElementById('unit-name')?.focus(), 80)
          })
        }
        else if (key === 'b') {
          preventAndExecute(() => {
            openTab('reports', 'Financial Reports')
            setActiveReport('balance_sheet')
          })
        }
        else if (key === 'p') {
          preventAndExecute(() => {
            openTab('reports', 'Financial Reports')
            setActiveReport('profit_loss')
          })
        }
        else if (key === 't') {
          preventAndExecute(() => {
            openTab('reports', 'Financial Reports')
            setActiveReport('trial_balance')
          })
        }
        else if (key === 'c') {
          preventAndExecute(() => {
            openTab('reports', 'Financial Reports')
            setActiveReport('cash_flow')
          })
        }
        else if (key === 'r') {
          // ALT + R = Stock Summary
          preventAndExecute(() => {
            openTab('reports', 'Financial Reports')
            setActiveReport('stock_summary')
          })
        }
        else if (key === 'x') {
          // ALT + X = GST Reports
          preventAndExecute(() => {
            openTab('reports', 'Financial Reports')
            setActiveReport('gst_summary')
          })
        }
        // Direct Alt+F8 / Alt+F9 mappings
        else if (key === 'f8' || code === 'F8' || (isFDown && (key === '8' || code === 'Digit8'))) {
          preventAndExecute(() => {
            openTab('vouchers', 'Vouchers Center')
            setSelectedVoucherType('Credit Note')
          })
        }
        else if (key === 'f9' || code === 'F9' || (isFDown && (key === '9' || code === 'Digit9'))) {
          preventAndExecute(() => {
            openTab('vouchers', 'Vouchers Center')
            setSelectedVoucherType('Debit Note')
          })
        }
      }
    }

    const handleKeyUp = (e: KeyboardEvent) => {
      if (e.key.toLowerCase() === 'f') {
        isFDown = false
      }
    }

    const handleBlur = () => {
      isFDown = false
    }

    // Set useCapture to true to run in browser Capturing Phase before default actions activate.
    window.addEventListener('keydown', handleKeyDown, true)
    window.addEventListener('keyup', handleKeyUp, true)
    window.addEventListener('blur', handleBlur)
    return () => {
      window.removeEventListener('keydown', handleKeyDown, true)
      window.removeEventListener('keyup', handleKeyUp, true)
      window.removeEventListener('blur', handleBlur)
    }
  }, [
    activeTab, 
    previousTab,
    openTab, 
    closeTab, 
    setActiveTab, 
    toggleCommandPalette, 
    toggleCompanySelector,
    toggleFinancialYear,
    toggleCompanyInfo,
    toggleCalculator,
    toggleStockTransfer,
    toggleMiscCharges,
    isCommandPaletteOpen,
    isCompanySelectorOpen,
    isFinancialYearOpen,
    isCompanyInfoOpen,
    isCalculatorOpen,
    isStockTransferOpen,
    isMiscChargesOpen,
    setSelectedVoucherType,
    setActiveReport
  ])
}
