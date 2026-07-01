import datetime
from sqlalchemy import (
    Column, Integer, String, Float, DateTime, Boolean, ForeignKey, Text, JSON, Date, Table
)
from sqlalchemy.orm import relationship
from app.core.db import Base

# --- Role-Permission Association Table ---
role_permission_association = Table(
    'role_permission_association',
    Base.metadata,
    Column('role_id', Integer, ForeignKey('roles.id', ondelete='CASCADE'), primary_key=True),
    Column('permission_id', Integer, ForeignKey('permissions.id', ondelete='CASCADE'), primary_key=True)
)

# --- Administration & Security ---
class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    username = Column(String(100), unique=True, index=True, nullable=False)
    email = Column(String(255), unique=True, index=True, nullable=False)
    password_hash = Column(String(255), nullable=False)
    role_id = Column(Integer, ForeignKey("roles.id"))
    is_active = Column(Boolean, default=True)
    created_at = Column(DateTime, default=datetime.datetime.utcnow)

    role = relationship("Role", back_populates="users")

class Role(Base):
    __tablename__ = "roles"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(100), unique=True, nullable=False)
    description = Column(String(255))

    users = relationship("User", back_populates="role")
    permissions = relationship("Permission", secondary=role_permission_association, back_populates="roles")

class Permission(Base):
    __tablename__ = "permissions"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(100), nullable=False)
    resource = Column(String(100), nullable=False)
    action = Column(String(100), nullable=False)

    roles = relationship("Role", secondary=role_permission_association, back_populates="permissions")

class Company(Base):
    __tablename__ = "companies"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(255), nullable=False, index=True)
    pan = Column(String(50))
    gst = Column(String(50))
    address = Column(Text)
    city = Column(String(100))
    phone = Column(String(50))
    state = Column(String(100))
    email = Column(String(255))
    created_at = Column(DateTime, default=datetime.datetime.utcnow)

class FinancialYear(Base):
    __tablename__ = "financial_years"

    id = Column(Integer, primary_key=True, index=True)
    company_id = Column(Integer, ForeignKey("companies.id", ondelete="CASCADE"), nullable=False)
    start_date = Column(Date, nullable=False)
    end_date = Column(Date, nullable=False)
    is_active = Column(Boolean, default=True)

# --- Accounting & General Ledger ---
class Group(Base):
    __tablename__ = "groups"

    id = Column(Integer, primary_key=True, index=True)
    company_id = Column(Integer, ForeignKey("companies.id", ondelete="CASCADE"), nullable=False)
    name = Column(String(255), nullable=False, index=True)
    parent_id = Column(Integer, ForeignKey("groups.id"), nullable=True)
    is_primary = Column(Boolean, default=False)

class Ledger(Base):
    __tablename__ = "ledgers"

    id = Column(Integer, primary_key=True, index=True)
    company_id = Column(Integer, ForeignKey("companies.id", ondelete="CASCADE"), nullable=False)
    group_id = Column(Integer, ForeignKey("groups.id", ondelete="CASCADE"), nullable=False)
    name = Column(String(255), nullable=False, index=True)
    code = Column(String(100), unique=True, index=True)
    opening_balance = Column(Float, default=0.0)
    current_balance = Column(Float, default=0.0)
    is_bank = Column(Boolean, default=False)

class Customer(Base):
    __tablename__ = "customers"

    id = Column(Integer, primary_key=True, index=True)
    company_id = Column(Integer, ForeignKey("companies.id", ondelete="CASCADE"), nullable=False)
    name = Column(String(255), nullable=False, index=True)
    email = Column(String(255))
    phone = Column(String(50))
    gstin = Column(String(50))
    outstanding_balance = Column(Float, default=0.0)

class Supplier(Base):
    __tablename__ = "suppliers"

    id = Column(Integer, primary_key=True, index=True)
    company_id = Column(Integer, ForeignKey("companies.id", ondelete="CASCADE"), nullable=False)
    name = Column(String(255), nullable=False, index=True)
    email = Column(String(255))
    phone = Column(String(50))
    gstin = Column(String(50))
    outstanding_balance = Column(Float, default=0.0)

# --- Inventory Masters ---
class StockGroup(Base):
    __tablename__ = "stock_groups"

    id = Column(Integer, primary_key=True, index=True)
    company_id = Column(Integer, ForeignKey("companies.id", ondelete="CASCADE"), nullable=False)
    name = Column(String(255), nullable=False, index=True)
    parent_id = Column(Integer, ForeignKey("stock_groups.id"), nullable=True)

class StockCategory(Base):
    __tablename__ = "stock_categories"

    id = Column(Integer, primary_key=True, index=True)
    company_id = Column(Integer, ForeignKey("companies.id", ondelete="CASCADE"), nullable=False)
    name = Column(String(255), nullable=False)

class StockItem(Base):
    __tablename__ = "stock_items"

    id = Column(Integer, primary_key=True, index=True)
    company_id = Column(Integer, ForeignKey("companies.id", ondelete="CASCADE"), nullable=False)
    stock_group_id = Column(Integer, ForeignKey("stock_groups.id"))
    stock_category_id = Column(Integer, ForeignKey("stock_categories.id"))
    name = Column(String(255), nullable=False, index=True)
    sku = Column(String(100), unique=True, index=True)
    unit_id = Column(Integer, ForeignKey("units.id"))
    opening_stock = Column(Float, default=0.0)
    current_stock = Column(Float, default=0.0)
    standard_cost = Column(Float, default=0.0)
    standard_price = Column(Float, default=0.0)

class Warehouse(Base):
    __tablename__ = "warehouses"

    id = Column(Integer, primary_key=True, index=True)
    company_id = Column(Integer, ForeignKey("companies.id", ondelete="CASCADE"), nullable=False)
    name = Column(String(255), nullable=False, index=True)
    location = Column(String(255))

class Unit(Base):
    __tablename__ = "units"

    id = Column(Integer, primary_key=True, index=True)
    company_id = Column(Integer, ForeignKey("companies.id", ondelete="CASCADE"), nullable=False)
    name = Column(String(100), nullable=False)
    symbol = Column(String(50), nullable=False)

# --- Transactions & Vouchers ---
class VoucherEntry(Base):
    __tablename__ = "voucher_entries"

    id = Column(Integer, primary_key=True, index=True)
    company_id = Column(Integer, ForeignKey("companies.id", ondelete="CASCADE"), nullable=False)
    voucher_type = Column(String(50), nullable=False)  # Payment, Receipt, Journal, Contra, Sales, Purchase
    voucher_no = Column(String(100), nullable=False, index=True)
    date = Column(Date, nullable=False, index=True)
    narration = Column(Text)
    is_approved = Column(Boolean, default=False)
    created_at = Column(DateTime, default=datetime.datetime.utcnow)

    items = relationship("VoucherItem", back_populates="voucher", cascade="all, delete-orphan")

class VoucherItem(Base):
    __tablename__ = "voucher_items"

    id = Column(Integer, primary_key=True, index=True)
    voucher_id = Column(Integer, ForeignKey("voucher_entries.id", ondelete="CASCADE"), nullable=False)
    ledger_id = Column(Integer, ForeignKey("ledgers.id", ondelete="CASCADE"), nullable=False)
    debit_amount = Column(Float, default=0.0)
    credit_amount = Column(Float, default=0.0)

    voucher = relationship("VoucherEntry", back_populates="items")
    ledger = relationship("Ledger")

class Sale(Base):
    __tablename__ = "sales"

    id = Column(Integer, primary_key=True, index=True)
    company_id = Column(Integer, ForeignKey("companies.id", ondelete="CASCADE"), nullable=False)
    customer_id = Column(Integer, ForeignKey("customers.id"), nullable=False)
    voucher_no = Column(String(100), nullable=False, unique=True, index=True)
    date = Column(Date, nullable=False, index=True)
    gross_amount = Column(Float, default=0.0)
    tax_amount = Column(Float, default=0.0)
    net_amount = Column(Float, default=0.0)
    payment_mode = Column(String(50))  # Cash, Credit, Bank

class Purchase(Base):
    __tablename__ = "purchases"

    id = Column(Integer, primary_key=True, index=True)
    company_id = Column(Integer, ForeignKey("companies.id", ondelete="CASCADE"), nullable=False)
    supplier_id = Column(Integer, ForeignKey("suppliers.id"), nullable=False)
    voucher_no = Column(String(100), nullable=False, unique=True, index=True)
    date = Column(Date, nullable=False, index=True)
    gross_amount = Column(Float, default=0.0)
    tax_amount = Column(Float, default=0.0)
    net_amount = Column(Float, default=0.0)
    payment_mode = Column(String(50))

class Invoice(Base):
    __tablename__ = "invoices"

    id = Column(Integer, primary_key=True, index=True)
    company_id = Column(Integer, ForeignKey("companies.id", ondelete="CASCADE"), nullable=False)
    type = Column(String(50), nullable=False)  # sale / purchase
    reference_id = Column(Integer, nullable=False)
    invoice_number = Column(String(100), nullable=False, unique=True, index=True)
    date = Column(Date, nullable=False, index=True)
    total_amount = Column(Float, default=0.0)
    balance_due = Column(Float, default=0.0)
    status = Column(String(50), default="Unpaid")  # Unpaid, Paid, Partially Paid
    metadata_json = Column(JSON, nullable=True)

class Payment(Base):
    __tablename__ = "payments"

    id = Column(Integer, primary_key=True, index=True)
    company_id = Column(Integer, ForeignKey("companies.id", ondelete="CASCADE"), nullable=False)
    ledger_id = Column(Integer, ForeignKey("ledgers.id", ondelete="CASCADE"), nullable=False)
    date = Column(Date, nullable=False)
    amount = Column(Float, default=0.0)
    reference_no = Column(String(100))
    description = Column(Text)

class BankAccount(Base):
    __tablename__ = "bank_accounts"

    id = Column(Integer, primary_key=True, index=True)
    company_id = Column(Integer, ForeignKey("companies.id", ondelete="CASCADE"), nullable=False)
    ledger_id = Column(Integer, ForeignKey("ledgers.id", ondelete="CASCADE"), nullable=False)
    account_no = Column(String(100), unique=True, nullable=False)
    bank_name = Column(String(255), nullable=False)
    branch = Column(String(255))
    balance = Column(Float, default=0.0)

class InventoryTransaction(Base):
    __tablename__ = "inventory_transactions"

    id = Column(Integer, primary_key=True, index=True)
    company_id = Column(Integer, ForeignKey("companies.id", ondelete="CASCADE"), nullable=False)
    stock_item_id = Column(Integer, ForeignKey("stock_items.id", ondelete="CASCADE"), nullable=False)
    warehouse_id = Column(Integer, ForeignKey("warehouses.id", ondelete="CASCADE"), nullable=False)
    quantity = Column(Float, nullable=False)
    transaction_type = Column(String(50), nullable=False)  # IN / OUT
    rate = Column(Float, default=0.0)
    value = Column(Float, default=0.0)
    date = Column(Date, nullable=False, index=True)
    voucher_id = Column(Integer, nullable=True)

# --- Intelligence, Governance & Data Science Layer ---
class AuditLog(Base):
    __tablename__ = "audit_logs"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"))
    action = Column(String(100), nullable=False)  # INSERT, UPDATE, DELETE
    table_name = Column(String(100), nullable=False)
    record_id = Column(Integer, nullable=False)
    before_state = Column(JSON)
    after_state = Column(JSON)
    timestamp = Column(DateTime, default=datetime.datetime.utcnow, index=True)

class SearchIndex(Base):
    __tablename__ = "search_index"

    id = Column(Integer, primary_key=True, index=True)
    document_type = Column(String(100), nullable=False, index=True)  # ledger, invoice, customer, stock_item
    record_id = Column(Integer, nullable=False)
    title = Column(String(255), nullable=False)
    content = Column(Text, nullable=False)
    vector_id = Column(Integer, nullable=True)  # FAISS Vector Index Key

class OCRDocument(Base):
    __tablename__ = "ocr_documents"

    id = Column(Integer, primary_key=True, index=True)
    filename = Column(String(255), nullable=False)
    file_path = Column(String(500), nullable=False)
    status = Column(String(50), default="Pending")  # Pending, Processed, Failed
    parsed_data = Column(JSON)  # Extracted invoice content: vendor, date, total, items
    confidence_score = Column(Float, default=0.0)
    created_at = Column(DateTime, default=datetime.datetime.utcnow)

class Prediction(Base):
    __tablename__ = "predictions"

    id = Column(Integer, primary_key=True, index=True)
    target_metric = Column(String(100), nullable=False)  # revenue, demand, cash_flow, customer_churn
    predicted_value = Column(Float, nullable=False)
    actual_value = Column(Float, nullable=True)
    confidence = Column(Float, default=1.0)
    target_date = Column(Date, nullable=False)
    model_name = Column(String(100))
    created_at = Column(DateTime, default=datetime.datetime.utcnow)

class Recommendation(Base):
    __tablename__ = "recommendations"

    id = Column(Integer, primary_key=True, index=True)
    category = Column(String(100), nullable=False)  # Pricing, Inventory, Cost, Risk
    recommendation_text = Column(Text, nullable=False)
    potential_saving = Column(Float, default=0.0)
    risk_level = Column(String(50), default="Low")  # Low, Medium, High
    confidence = Column(Float, default=1.0)
    status = Column(String(50), default="Active")  # Active, Applied, Dismissed
    created_at = Column(DateTime, default=datetime.datetime.utcnow)

class FeatureStore(Base):
    __tablename__ = "feature_store"

    id = Column(Integer, primary_key=True, index=True)
    entity_type = Column(String(100), nullable=False)  # customer, stock_item
    entity_id = Column(Integer, nullable=False)
    feature_name = Column(String(100), nullable=False)
    feature_value = Column(Float, nullable=False)
    timestamp = Column(DateTime, default=datetime.datetime.utcnow)

class WarehouseFact(Base):
    __tablename__ = "warehouse_facts"

    id = Column(Integer, primary_key=True, index=True)
    item_id = Column(Integer, nullable=False)
    warehouse_id = Column(Integer, nullable=False)
    date = Column(Date, nullable=False, index=True)
    opening_qty = Column(Float, default=0.0)
    receipts_qty = Column(Float, default=0.0)
    issues_qty = Column(Float, default=0.0)
    closing_qty = Column(Float, default=0.0)
    revenue_generated = Column(Float, default=0.0)

class WarehouseDimension(Base):
    __tablename__ = "warehouse_dimensions"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(255), nullable=False)
    description = Column(Text)
    region = Column(String(100))
    manager = Column(String(100))

class GovernanceRule(Base):
    __tablename__ = "governance_rules"

    id = Column(Integer, primary_key=True, index=True)
    module = Column(String(100), nullable=False)  # accounting, inventory, AI
    rule_name = Column(String(255), nullable=False)
    expression = Column(String(500), nullable=False)  # simple evaluation expression
    action = Column(String(255), nullable=False)  # BLOCK, ALERT
    is_active = Column(Boolean, default=True)

class WorkflowRule(Base):
    __tablename__ = "workflow_rules"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(255), nullable=False)
    trigger_event = Column(String(100), nullable=False)  # purchase_created, invoice_total_exceeded
    condition = Column(String(500))  # conditions to trigger
    steps = Column(JSON)  # approval roles, timing, logic
    is_active = Column(Boolean, default=True)

class SimulationRun(Base):
    __tablename__ = "simulation_runs"

    id = Column(Integer, primary_key=True, index=True)
    scenario_name = Column(String(255), nullable=False)
    parameters = Column(JSON)
    output_metrics = Column(JSON)
    created_at = Column(DateTime, default=datetime.datetime.utcnow)

class ModelRegistry(Base):
    __tablename__ = "model_registry"

    id = Column(Integer, primary_key=True, index=True)
    model_name = Column(String(255), nullable=False)
    version = Column(String(50), nullable=False)
    metrics = Column(JSON)
    file_path = Column(String(500))
    is_active = Column(Boolean, default=True)
    created_at = Column(DateTime, default=datetime.datetime.utcnow)

class DailyTrial(Base):
    __tablename__ = "daily_trials"

    date = Column(Date, primary_key=True, index=True)
    redeemed = Column(Integer, default=1500)
    allowed = Column(Integer, default=1500)
    used = Column(Integer, default=0)
