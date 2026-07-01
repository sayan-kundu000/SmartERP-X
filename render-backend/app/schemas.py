from pydantic import BaseModel, Field
from typing import List, Dict, Any, Optional
from datetime import date, datetime

# --- Auth Schemas ---
class UserLogin(BaseModel):
    email: str
    password: str

class Token(BaseModel):
    access_token: str
    token_type: str
    username: str
    role: str

# --- ERP Master Schemas ---
class CompanyCreate(BaseModel):
    name: str
    pan: Optional[str] = None
    gst: Optional[str] = None
    address: Optional[str] = None
    city: Optional[str] = None
    phone: Optional[str] = None
    state: Optional[str] = None
    email: Optional[str] = None

class CompanyUpdate(BaseModel):
    name: Optional[str] = None
    pan: Optional[str] = None
    gst: Optional[str] = None
    address: Optional[str] = None
    city: Optional[str] = None
    phone: Optional[str] = None
    state: Optional[str] = None
    email: Optional[str] = None

class LedgerCreate(BaseModel):
    company_id: int
    group_id: int
    name: str
    code: str
    opening_balance: float = 0.0

class LedgerUpdate(BaseModel):
    name: Optional[str] = None
    code: Optional[str] = None
    group_id: Optional[int] = None
    opening_balance: Optional[float] = None

class CustomerCreate(BaseModel):
    company_id: int
    name: str
    email: Optional[str] = None
    phone: Optional[str] = None
    gstin: Optional[str] = None
    outstanding_balance: float = 0.0

class SupplierCreate(BaseModel):
    company_id: int
    name: str
    email: Optional[str] = None
    phone: Optional[str] = None
    gstin: Optional[str] = None
    outstanding_balance: float = 0.0

class StockItemCreate(BaseModel):
    company_id: int
    stock_group_id: Optional[int] = None
    stock_category_id: Optional[int] = None
    name: str
    sku: str
    unit_id: Optional[int] = None
    opening_stock: float = 0.0
    standard_cost: float = 0.0
    standard_price: float = 0.0

# --- Voucher Entry Schemas ---
class VoucherItemCreate(BaseModel):
    ledger_id: int
    debit_amount: float = 0.0
    credit_amount: float = 0.0

class VoucherEntryCreate(BaseModel):
    company_id: int
    voucher_type: str  # Payment, Receipt, Journal, Contra, Sales, Purchase
    voucher_no: str
    date: str  # YYYY-MM-DD
    narration: Optional[str] = None
    items: List[VoucherItemCreate]

# --- AI, Predictions & Data Science ---
class AIQuery(BaseModel):
    query: str

class AIChatResponse(BaseModel):
    answer: str
    sources: List[Dict[str, Any]]
    graph_nodes: List[str]

class PredictionRequest(BaseModel):
    metric: str  # revenue, demand, cash_flow, customer_churn
    future_days: Optional[int] = 30

class SimulationRequest(BaseModel):
    days: Optional[int] = 90
    simulations: Optional[int] = 1500
    price_change_percent: Optional[float] = 0.0
    marketing_change_percent: Optional[float] = 0.0
    cost_change_percent: Optional[float] = 0.0

class GovernanceRuleCreate(BaseModel):
    module: str
    rule_name: str
    expression: str
    action: str

# --- Stock Item Update Schema ---
class StockItemUpdate(BaseModel):
    name: Optional[str] = None
    sku: Optional[str] = None
    unit_id: Optional[int] = None
    opening_stock: Optional[float] = None
    standard_cost: Optional[float] = None
    standard_price: Optional[float] = None

# --- Voucher Update Schema ---
class VoucherEntryUpdate(BaseModel):
    voucher_type: Optional[str] = None
    voucher_no: Optional[str] = None
    date: Optional[str] = None
    narration: Optional[str] = None
    items: Optional[List[VoucherItemCreate]] = None

# --- Billing & Invoice Schemas ---
class InvoiceItemCreate(BaseModel):
    stock_item_id: int
    quantity: float
    price: float

class InvoiceCreate(BaseModel):
    company_id: int
    type: str  # sale / purchase
    invoice_number: str
    date: str  # YYYY-MM-DD
    total_amount: float
    balance_due: float
    status: str  # Unpaid, Paid, Partially Paid
    items: List[InvoiceItemCreate]
    metadata_json: Optional[Dict[str, Any]] = None

class InvoiceUpdate(BaseModel):
    status: Optional[str] = None
    total_amount: Optional[float] = None
    balance_due: Optional[float] = None
    metadata_json: Optional[Dict[str, Any]] = None

