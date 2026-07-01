import datetime
import bcrypt
import logging
from sqlalchemy.orm import Session
import app.models as models
from app.services.search_service import search_service

logger = logging.getLogger("SmartERP-Seeder")

def hash_password(password: str) -> str:
    return bcrypt.hashpw(password.encode('utf-8'), bcrypt.gensalt()).decode('utf-8')

def seed_demo_data(db: Session):
    """
    Clears all existing database transaction records and master records,
    then populates a clean, rich, mathematically consistent demo dataset for 3 companies.
    """
    logger.info("Starting database purge and seeding process...")

    # 1. Purge Existing Tables in reverse order of foreign keys
    tables_to_purge = [
        models.SearchIndex,
        models.AuditLog,
        models.VoucherItem,
        models.VoucherEntry,
        models.InventoryTransaction,
        models.Invoice,
        models.Sale,
        models.Purchase,
        models.StockItem,
        models.StockCategory,
        models.StockGroup,
        models.Warehouse,
        models.Unit,
        models.Customer,
        models.Supplier,
        models.Ledger,
        models.Group,
        models.FinancialYear,
        models.DailyTrial,
        models.Prediction,
        models.Recommendation,
        models.GovernanceRule,
        models.WorkflowRule,
        models.User,
        models.Role,
        models.Permission
    ]
    
    for table in tables_to_purge:
        db.query(table).delete()
    db.commit()
    logger.info("Purged all tables successfully.")

    # 2. Seed Roles and Permissions
    admin_role = models.Role(name="Administrator", description="Full Access Admin")
    manager_role = models.Role(name="Manager", description="Operational Access Manager")
    db.add_all([admin_role, manager_role])
    db.commit()

    p_view_reports = models.Permission(name="view_reports", resource="reports", action="read")
    p_create_voucher = models.Permission(name="create_voucher", resource="vouchers", action="write")
    db.add_all([p_view_reports, p_create_voucher])
    db.commit()

    admin_role.permissions.append(p_view_reports)
    admin_role.permissions.append(p_create_voucher)
    manager_role.permissions.append(p_view_reports)
    db.commit()

    # 3. Seed Default User
    hashed_pwd = hash_password("admin235711")
    admin_user = models.User(
        username="admin",
        email="admin@smarterp.com",
        password_hash=hashed_pwd,
        role_id=admin_role.id,
        is_active=True
    )
    db.add(admin_user)
    db.commit()

    # 4. Seed Companies
    c1 = models.Company(
        name="SmartERP X Enterprise Solutions Ltd",
        pan="AAACS1029P",
        gst="27AAACS1029P1Z8",
        address="Business District Tech Park, Block 4, Sector 7",
        city="Mumbai",
        state="Maharashtra",
        phone="+91-22-5550199",
        email="info@smarterpx.com"
    )
    c2 = models.Company(
        name="Quantum Cybernetics India Pvt Ltd",
        pan="AAACQ4321A",
        gst="29AAACQ4321A1Z9",
        address="Brigade Tech Boulevard, Whitefield",
        city="Bengaluru",
        state="Karnataka",
        phone="+91-80-5554321",
        email="contact@quantumcyber.in"
    )
    c3 = models.Company(
        name="AeroSpace Parts Manufacturing Corp",
        pan="AAACA8811P",
        gst="07AAACA8811P1Z5",
        address="Okhla Industrial Area, Phase-III",
        city="New Delhi",
        state="Delhi",
        phone="+91-11-5558811",
        email="procurement@aerospaceparts.com"
    )
    db.add_all([c1, c2, c3])
    db.commit()

    # 5. Seed Financial Years
    fy1 = models.FinancialYear(company_id=c1.id, start_date=datetime.date(2026, 4, 1), end_date=datetime.date(2027, 3, 31), is_active=True)
    fy2 = models.FinancialYear(company_id=c2.id, start_date=datetime.date(2026, 4, 1), end_date=datetime.date(2027, 3, 31), is_active=True)
    fy3 = models.FinancialYear(company_id=c3.id, start_date=datetime.date(2026, 4, 1), end_date=datetime.date(2027, 3, 31), is_active=True)
    db.add_all([fy1, fy2, fy3])
    db.commit()

    # 6. Seed Ledger Groups
    groups_map = {}
    for company in [c1, c2, c3]:
        g_assets = models.Group(company_id=company.id, name="Primary Assets", is_primary=True)
        g_liabilities = models.Group(company_id=company.id, name="Primary Liabilities", is_primary=True)
        g_income = models.Group(company_id=company.id, name="Sales Income", is_primary=True)
        g_expense = models.Group(company_id=company.id, name="Purchase Expenses", is_primary=True)
        db.add_all([g_assets, g_liabilities, g_income, g_expense])
        db.commit()
        groups_map[(company.id, "Primary Assets")] = g_assets
        groups_map[(company.id, "Primary Liabilities")] = g_liabilities
        groups_map[(company.id, "Sales Income")] = g_income
        groups_map[(company.id, "Purchase Expenses")] = g_expense

    # 7. Seed Ledgers (initial balances in balance)
    ledgers_list = []
    # Company 1 ledgers
    c1_ledgers_data = [
        ("L_CASH", "Cash-in-Hand", "Primary Assets", 100000.0, False),
        ("L_BANK", "State Bank Corporate", "Primary Assets", 500000.0, True),
        ("L_HDFC", "HDFC Merchant Account", "Primary Assets", 250000.0, True),
        ("L_PETTY", "Petty Cash", "Primary Assets", 10000.0, False),
        ("L_ICICI", "ICICI Operations", "Primary Assets", 150000.0, True),
        ("L_EQUIP", "Computer Equipment", "Primary Assets", 80000.0, False),
        ("L_FURN", "Office Furniture", "Primary Assets", 40000.0, False),
        ("L_SALES", "General Sales Accounts", "Sales Income", 0.0, False),
        ("L_PURCH", "Material Purchases", "Purchase Expenses", 0.0, False),
        ("L_RENT", "Office Rent Expenses", "Purchase Expenses", 0.0, False),
        ("L_SALARY", "Salary Expenses", "Purchase Expenses", 0.0, False),
        ("L_MKTG", "Marketing Expenses", "Purchase Expenses", 0.0, False),
        ("L_UTIL", "Utilities & Electricity", "Purchase Expenses", 0.0, False),
        ("L_TAX", "GST Liability Accounts", "Primary Liabilities", 0.0, False),
        ("L_LOAN", "Loan from HDFC Bank", "Primary Liabilities", 0.0, False),
        ("L_CAPITAL", "Equity Share Capital", "Primary Liabilities", 1130000.0, False),
    ]
    for code, name, g_name, bal, is_bank in c1_ledgers_data:
        l = models.Ledger(
            company_id=c1.id,
            group_id=groups_map[(c1.id, g_name)].id,
            name=name,
            code=code,
            opening_balance=bal,
            current_balance=bal,
            is_bank=is_bank
        )
        ledgers_list.append(l)

    # Company 2 ledgers
    c2_ledgers_data = [
        ("L_CASH_C2", "Cash-in-Hand", "Primary Assets", 20000.0, False),
        ("L_BANK_C2", "State Bank Corporate", "Primary Assets", 300000.0, True),
        ("L_SALES_C2", "General Sales Accounts", "Sales Income", 0.0, False),
        ("L_PURCH_C2", "Material Purchases", "Purchase Expenses", 0.0, False),
        ("L_CAPITAL_C2", "Equity Share Capital", "Primary Liabilities", 320000.0, False),
    ]
    for code, name, g_name, bal, is_bank in c2_ledgers_data:
        l = models.Ledger(
            company_id=c2.id,
            group_id=groups_map[(c2.id, g_name)].id,
            name=name,
            code=code,
            opening_balance=bal,
            current_balance=bal,
            is_bank=is_bank
        )
        ledgers_list.append(l)

    # Company 3 ledgers
    c3_ledgers_data = [
        ("L_CASH_C3", "Cash-in-Hand", "Primary Assets", 15000.0, False),
        ("L_BANK_C3", "State Bank Corporate", "Primary Assets", 400000.0, True),
        ("L_SALES_C3", "General Sales Accounts", "Sales Income", 0.0, False),
        ("L_PURCH_C3", "Material Purchases", "Purchase Expenses", 0.0, False),
        ("L_CAPITAL_C3", "Equity Share Capital", "Primary Liabilities", 415000.0, False),
    ]
    for code, name, g_name, bal, is_bank in c3_ledgers_data:
        l = models.Ledger(
            company_id=c3.id,
            group_id=groups_map[(c3.id, g_name)].id,
            name=name,
            code=code,
            opening_balance=bal,
            current_balance=bal,
            is_bank=is_bank
        )
        ledgers_list.append(l)

    db.add_all(ledgers_list)
    db.commit()

    # Map of ledgers for easy access
    ledgers_map = {}
    for l in db.query(models.Ledger).all():
        ledgers_map[(l.company_id, l.code)] = l

    # 8. Seed Customers (Receivables registry)
    c1_custs = [
        models.Customer(company_id=c1.id, name="Alpha Traders Corp", email="contact@alphatraders.com", phone="+91-9876543210", gstin="27AAACA1111A1Z1", outstanding_balance=15400.0),
        models.Customer(company_id=c1.id, name="Beta Retailers", email="beta@retailers.com", phone="+91-9876543211", gstin="27AAACB2222B1Z2", outstanding_balance=8500.0),
        models.Customer(company_id=c1.id, name="Gamma Enterprises", email="info@gamma.com", phone="+91-9876543212", gstin="27AAACG3333G1Z3", outstanding_balance=24500.0),
        models.Customer(company_id=c1.id, name="Delta Global Solutions", email="purchase@deltaglobal.com", phone="+91-9876543213", gstin="27AAACD4444D1Z4", outstanding_balance=0.0),
        models.Customer(company_id=c1.id, name="Omega Tech Labs", email="accounts@omegatech.com", phone="+91-9876543214", gstin="27AAACO5555O1Z5", outstanding_balance=12000.0)
    ]
    db.add_all(c1_custs)

    c2_custs = [
        models.Customer(company_id=c2.id, name="Sigma Services", email="accounts@sigmaserv.in", phone="+91-80-99887766", gstin="29AAACS6666S1Z6", outstanding_balance=10500.0),
        models.Customer(company_id=c2.id, name="Epsilon Innovations", email="finance@epsilon.in", phone="+91-80-99887755", gstin="29AAACE7777E1Z7", outstanding_balance=4000.0)
    ]
    db.add_all(c2_custs)

    c3_custs = [
        models.Customer(company_id=c3.id, name="Falcon Aviation", email="billing@falconaviation.com", phone="+91-11-98987654", gstin="07AAACF8888F1Z8", outstanding_balance=82000.0),
        models.Customer(company_id=c3.id, name="Horizon Defense Ltd", email="contracts@horizondefence.gov.in", phone="+91-11-98987653", gstin="07AAACH9999H1Z9", outstanding_balance=0.0)
    ]
    db.add_all(c3_custs)

    # Seed Suppliers (Payables registry)
    c1_supps = [
        models.Supplier(company_id=c1.id, name="Mega Distribution Inc", email="orders@megadist.com", phone="+1-555-0155", gstin="27SUPPL1111S1ZA", outstanding_balance=34000.0),
        models.Supplier(company_id=c1.id, name="Zenith Chipsets Corp", email="sales@zenithchipsets.com", phone="+1-555-0177", gstin="27SUPPL2222S1ZB", outstanding_balance=12000.0),
        models.Supplier(company_id=c1.id, name="Apex Power Supply Systems", email="info@apexpower.com", phone="+1-555-0199", gstin="27SUPPL3333S1ZC", outstanding_balance=5500.0),
        models.Supplier(company_id=c1.id, name="Prime Logistics and Freight", email="accounts@primelogistics.com", phone="+1-555-0211", gstin="27SUPPL4444S1ZD", outstanding_balance=0.0),
        models.Supplier(company_id=c1.id, name="Global Memory Fab", email="supply@globalmem.com", phone="+1-555-0233", gstin="27SUPPL5555S1ZE", outstanding_balance=75000.0)
    ]
    db.add_all(c1_supps)

    c2_supps = [
        models.Supplier(company_id=c2.id, name="Bangalore Silicon Fab", email="sales@blrchip.in", phone="+91-80-22334455", gstin="29SUPPL6666S1ZF", outstanding_balance=25000.0)
    ]
    db.add_all(c2_supps)

    c3_supps = [
        models.Supplier(company_id=c3.id, name="National Titanium Alloys", email="titanium@nationalalloys.co.in", phone="+91-11-22445566", gstin="07SUPPL7777S1ZG", outstanding_balance=95000.0)
    ]
    db.add_all(c3_supps)
    db.commit()

    c1_cust_list = db.query(models.Customer).filter_by(company_id=c1.id).all()
    c2_cust_list = db.query(models.Customer).filter_by(company_id=c2.id).all()
    c3_cust_list = db.query(models.Customer).filter_by(company_id=c3.id).all()
    c1_supp_list = db.query(models.Supplier).filter_by(company_id=c1.id).all()
    c2_supp_list = db.query(models.Supplier).filter_by(company_id=c2.id).all()
    c3_supp_list = db.query(models.Supplier).filter_by(company_id=c3.id).all()

    # 9. Seed Warehouses & Units
    w_main = models.Warehouse(company_id=c1.id, name="Main Warehouse", location="Building A, Central Area")
    w_north = models.Warehouse(company_id=c1.id, name="North Region Hub", location="Building B, Industrial Zone")
    w_south = models.Warehouse(company_id=c1.id, name="South Region Hub", location="Building C, Tech Park Zone")
    db.add_all([w_main, w_north, w_south])

    w_blr = models.Warehouse(company_id=c2.id, name="Bengaluru Central Depot", location="Industrial Area, Peenya")
    w_del = models.Warehouse(company_id=c3.id, name="Delhi Assembly Unit", location="Phase II, Mayapuri")
    db.add_all([w_blr, w_del])

    u_pcs = models.Unit(company_id=c1.id, name="Pieces", symbol="PCS")
    u_box = models.Unit(company_id=c1.id, name="Boxes", symbol="BOX")
    db.add_all([u_pcs, u_box])

    u2_pcs = models.Unit(company_id=c2.id, name="Pieces", symbol="PCS")
    u3_pcs = models.Unit(company_id=c3.id, name="Pieces", symbol="PCS")
    db.add_all([u2_pcs, u3_pcs])
    db.commit()

    # 10. Seed Stock Items (SKUs)
    c1_items = [
        models.StockItem(company_id=c1.id, name="Enterprise Processor Core", sku="CPU-EP-01", unit_id=u_pcs.id, opening_stock=45.0, current_stock=45.0, standard_cost=150.0, standard_price=299.0),
        models.StockItem(company_id=c1.id, name="Smart Motherboard X", sku="MB-SM-02", unit_id=u_pcs.id, opening_stock=20.0, current_stock=20.0, standard_cost=80.0, standard_price=160.0),
        models.StockItem(company_id=c1.id, name="Titan Graphics Accelerator", sku="GPU-TT-03", unit_id=u_pcs.id, opening_stock=12.0, current_stock=12.0, standard_cost=450.0, standard_price=899.0),
        models.StockItem(company_id=c1.id, name="HyperSpeed DDR5 RAM 16GB", sku="RAM-HS-04", unit_id=u_pcs.id, opening_stock=85.0, current_stock=85.0, standard_cost=35.0, standard_price=75.0),
        models.StockItem(company_id=c1.id, name="UltraFast NVMe SSD 1TB", sku="SSD-UF-05", unit_id=u_pcs.id, opening_stock=50.0, current_stock=50.0, standard_cost=45.0, standard_price=95.0),
        models.StockItem(company_id=c1.id, name="QuietCool CPU Fan", sku="FAN-QC-06", unit_id=u_pcs.id, opening_stock=120.0, current_stock=120.0, standard_cost=10.0, standard_price=25.0),
        models.StockItem(company_id=c1.id, name="SuperPower PSU 750W", sku="PSU-SP-07", unit_id=u_pcs.id, opening_stock=30.0, current_stock=30.0, standard_cost=25.0, standard_price=55.0),
        models.StockItem(company_id=c1.id, name="AeroFlow Case Tower", sku="CASE-AF-08", unit_id=u_pcs.id, opening_stock=15.0, current_stock=15.0, standard_cost=30.0, standard_price=65.0),
    ]
    db.add_all(c1_items)

    c2_items = [
        models.StockItem(company_id=c2.id, name="IoT Controller Chip", sku="IC-IOT-01", unit_id=u2_pcs.id, opening_stock=200.0, current_stock=200.0, standard_cost=5.0, standard_price=12.0),
        models.StockItem(company_id=c2.id, name="Smart Gateway Node", sku="GW-SM-01", unit_id=u2_pcs.id, opening_stock=50.0, current_stock=50.0, standard_cost=40.0, standard_price=90.0)
    ]
    db.add_all(c2_items)

    c3_items = [
        models.StockItem(company_id=c3.id, name="CNC Machined Rotor", sku="CNC-ROT-01", unit_id=u3_pcs.id, opening_stock=10.0, current_stock=10.0, standard_cost=1200.0, standard_price=2499.0),
        models.StockItem(company_id=c3.id, name="Titanium Alloy Bracket", sku="BRK-TI-01", unit_id=u3_pcs.id, opening_stock=40.0, current_stock=40.0, standard_cost=85.0, standard_price=180.0)
    ]
    db.add_all(c3_items)
    db.commit()

    item_a = db.query(models.StockItem).filter_by(sku="CPU-EP-01").first()
    item_b = db.query(models.StockItem).filter_by(sku="MB-SM-02").first()
    item_c = db.query(models.StockItem).filter_by(sku="GPU-TT-03").first()
    item_d = db.query(models.StockItem).filter_by(sku="RAM-HS-04").first()
    item_e = db.query(models.StockItem).filter_by(sku="SSD-UF-05").first()
    item_f = db.query(models.StockItem).filter_by(sku="FAN-QC-06").first()
    item_g = db.query(models.StockItem).filter_by(sku="PSU-SP-07").first()
    item_h = db.query(models.StockItem).filter_by(sku="CASE-AF-08").first()

    c2_item_a = db.query(models.StockItem).filter_by(sku="IC-IOT-01").first()
    c3_item_a = db.query(models.StockItem).filter_by(sku="CNC-ROT-01").first()

    # 11. Seed Vouchers (Double-Entry postings)
    vouchers_data_c1 = [
        ("VCH-000001", "Sales", datetime.date(2026, 5, 2), "Bulk products sales to Alpha Traders Corp", [("L_BANK", 85000.0, 0.0), ("L_SALES", 0.0, 85000.0)]),
        ("VCH-000002", "Payment", datetime.date(2026, 5, 5), "Rent payment for main office warehouse", [("L_RENT", 15000.0, 0.0), ("L_CASH", 0.0, 15000.0)]),
        ("VCH-000003", "Receipt", datetime.date(2026, 5, 10), "Consulting fees received from clients", [("L_BANK", 32000.0, 0.0), ("L_SALES", 0.0, 32000.0)]),
        ("VCH-000004", "Purchase", datetime.date(2026, 5, 15), "Components bought from Mega Distribution Inc", [("L_PURCH", 45000.0, 0.0), ("L_BANK", 0.0, 45000.0)]),
        ("VCH-000005", "Payment", datetime.date(2026, 5, 25), "Staff salary payments for May", [("L_SALARY", 50000.0, 0.0), ("L_BANK", 0.0, 50000.0)]),
        ("VCH-000006", "Sales", datetime.date(2026, 6, 1), "Product sales to Beta Retailers", [("L_CASH", 25000.0, 0.0), ("L_SALES", 0.0, 25000.0)]),
        ("VCH-000007", "Receipt", datetime.date(2026, 6, 5), "Part payment received from Alpha Traders Corp", [("L_BANK", 12000.0, 0.0), ("L_SALES", 0.0, 12000.0)]),
        ("VCH-000008", "Payment", datetime.date(2026, 6, 8), "GST collection tax payment", [("L_TAX", 8000.0, 0.0), ("L_BANK", 0.0, 8000.0)]),
        ("VCH-000009", "Purchase", datetime.date(2026, 6, 10), "Import chipsets from Zenith Chipsets Corp", [("L_PURCH", 60000.0, 0.0), ("L_BANK", 0.0, 60000.0)]),
        ("VCH-000010", "Sales", datetime.date(2026, 6, 12), "Product sales to Gamma Enterprises", [("L_HDFC", 42000.0, 0.0), ("L_SALES", 0.0, 42000.0)]),
        ("VCH-000011", "Receipt", datetime.date(2026, 6, 15), "Retail cash collection received", [("L_CASH", 8500.0, 0.0), ("L_SALES", 0.0, 8500.0)]),
        ("VCH-000012", "Payment", datetime.date(2026, 6, 18), "Purchases of packaging office supplies", [("L_PURCH", 4200.0, 0.0), ("L_CASH", 0.0, 4200.0)]),
        ("VCH-000013", "Sales", datetime.date(2026, 6, 20), "Enterprise sales to Delta Global Solutions", [("L_BANK", 98000.0, 0.0), ("L_SALES", 0.0, 98000.0)]),
        ("VCH-000014", "Payment", datetime.date(2026, 6, 21), "Electricity and water utility bill payments", [("L_UTIL", 6500.0, 0.0), ("L_CASH", 0.0, 6500.0)]),
        ("VCH-000015", "Receipt", datetime.date(2026, 6, 22), "Advance collection received for new order", [("L_CASH", 14000.0, 0.0), ("L_SALES", 0.0, 14000.0)]),
        ("VCH-000016", "Payment", datetime.date(2026, 6, 23), "Marketing campaign for Q2 launch", [("L_MKTG", 20000.0, 0.0), ("L_CASH", 0.0, 20000.0)]),
        ("VCH-000017", "Contra", datetime.date(2026, 6, 24), "Cash Deposit into State Bank Corporate", [("L_BANK", 30000.0, 0.0), ("L_CASH", 0.0, 30000.0)]),
        ("VCH-000018", "Contra", datetime.date(2026, 6, 25), "Cash Transfer from HDFC to Petty Cash", [("L_PETTY", 5000.0, 0.0), ("L_HDFC", 0.0, 5000.0)]),
        ("VCH-000019", "Payment", datetime.date(2026, 6, 26), "Purchased desks and chairs for office setup", [("L_FURN", 25000.0, 0.0), ("L_BANK", 0.0, 25000.0)]),
        ("VCH-000020", "Receipt", datetime.date(2026, 6, 27), "HDFC Business Loan disbursal", [("L_BANK", 200000.0, 0.0), ("L_LOAN", 0.0, 200000.0)]),
        ("VCH-000021", "Journal", datetime.date(2026, 6, 28), "Monthly Depreciation adjustment on furniture", [("L_RENT", 2500.0, 0.0), ("L_FURN", 0.0, 2500.0)]),
        ("VCH-000022", "Receipt", datetime.date(2026, 6, 29), "Additional Capital injected by Directors", [("L_BANK", 500000.0, 0.0), ("L_CAPITAL", 0.0, 500000.0)]),
        ("VCH-000023", "Payment", datetime.date(2026, 6, 29), "HDFC bank charge utility fee", [("L_UTIL", 7800.0, 0.0), ("L_HDFC", 0.0, 7800.0)]),
        ("VCH-000024", "Payment", datetime.date(2026, 6, 29), "Bought developers laptops for tech team", [("L_EQUIP", 75000.0, 0.0), ("L_BANK", 0.0, 75000.0)]),
        ("VCH-000025", "Payment", datetime.date(2026, 6, 29), "Office pantry snacks petty cash purchase", [("L_RENT", 800.0, 0.0), ("L_PETTY", 0.0, 800.0)]),
    ]

    vouchers_data_c2 = [
        ("VCH-200001", "Receipt", datetime.date(2026, 6, 1), "Director capital introduction in BLR", [("L_BANK_C2", 300000.0, 0.0), ("L_CAPITAL_C2", 0.0, 300000.0)]),
        ("VCH-200002", "Payment", datetime.date(2026, 6, 5), "Office setup expense Peenya depot", [("L_PURCH_C2", 45000.0, 0.0), ("L_BANK_C2", 0.0, 45000.0)]),
        ("VCH-200003", "Sales", datetime.date(2026, 6, 12), "Contract IoT installation Sigma Services", [("L_BANK_C2", 12000.0, 0.0), ("L_SALES_C2", 0.0, 12000.0)]),
    ]

    vouchers_data_c3 = [
        ("VCH-300001", "Receipt", datetime.date(2026, 6, 1), "Advance order contract Falcon Aviation", [("L_BANK_C3", 500000.0, 0.0), ("L_SALES_C3", 0.0, 500000.0)]),
        ("VCH-300002", "Purchase", datetime.date(2026, 6, 10), "Imports titanium stock materials", [("L_PURCH_C3", 250000.0, 0.0), ("L_BANK_C3", 0.0, 250000.0)]),
        ("VCH-300003", "Payment", datetime.date(2026, 6, 15), "Machinery assembly factory rental payment", [("L_PURCH_C3", 60000.0, 0.0), ("L_BANK_C3", 0.0, 60000.0)]),
    ]

    def seed_vouchers(company_id, vouchers_list):
        for v_no, v_type, v_date, narration, items_list in vouchers_list:
            v = models.VoucherEntry(
                company_id=company_id,
                voucher_type=v_type,
                voucher_no=v_no,
                date=v_date,
                narration=narration,
                is_approved=True
            )
            db.add(v)
            db.commit()
            db.refresh(v)

            for l_code, deb, cred in items_list:
                ledger = ledgers_map[(company_id, l_code)]
                ledger.current_balance += (deb - cred)
                
                vi = models.VoucherItem(
                    voucher_id=v.id,
                    ledger_id=ledger.id,
                    debit_amount=deb,
                    credit_amount=cred
                )
                db.add(vi)
            db.commit()

    seed_vouchers(c1.id, vouchers_data_c1)
    seed_vouchers(c2.id, vouchers_data_c2)
    seed_vouchers(c3.id, vouchers_data_c3)

    # 12. Seed Sales & Purchases entries (for AI context analyzer)
    sale_entries_c1 = [
        models.Sale(company_id=c1.id, customer_id=c1_cust_list[0].id, voucher_no="VCH-000001", date=datetime.date(2026, 5, 2), gross_amount=80000.0, tax_amount=5000.0, net_amount=85000.0, payment_mode="Bank"),
        models.Sale(company_id=c1.id, customer_id=c1_cust_list[1].id, voucher_no="VCH-000006", date=datetime.date(2026, 6, 1), gross_amount=23000.0, tax_amount=2000.0, net_amount=25000.0, payment_mode="Cash"),
        models.Sale(company_id=c1.id, customer_id=c1_cust_list[2].id, voucher_no="VCH-000010", date=datetime.date(2026, 6, 12), gross_amount=40000.0, tax_amount=2000.0, net_amount=42000.0, payment_mode="Bank"),
        models.Sale(company_id=c1.id, customer_id=c1_cust_list[3].id, voucher_no="VCH-000013", date=datetime.date(2026, 6, 20), gross_amount=90000.0, tax_amount=8000.0, net_amount=98000.0, payment_mode="Bank")
    ]
    db.add_all(sale_entries_c1)

    purchase_entries_c1 = [
        models.Purchase(company_id=c1.id, supplier_id=c1_supp_list[0].id, voucher_no="VCH-000004", date=datetime.date(2026, 5, 15), gross_amount=42000.0, tax_amount=3000.0, net_amount=45000.0, payment_mode="Bank"),
        models.Purchase(company_id=c1.id, supplier_id=c1_supp_list[1].id, voucher_no="VCH-000009", date=datetime.date(2026, 6, 10), gross_amount=57000.0, tax_amount=3000.0, net_amount=60000.0, payment_mode="Bank")
    ]
    db.add_all(purchase_entries_c1)

    sale_entries_c2 = [
        models.Sale(company_id=c2.id, customer_id=c2_cust_list[0].id, voucher_no="VCH-200003", date=datetime.date(2026, 6, 12), gross_amount=11000.0, tax_amount=1000.0, net_amount=12000.0, payment_mode="Bank")
    ]
    db.add_all(sale_entries_c2)

    purchase_entries_c3 = [
        models.Purchase(company_id=c3.id, supplier_id=c3_supp_list[0].id, voucher_no="VCH-300002", date=datetime.date(2026, 6, 10), gross_amount=230000.0, tax_amount=20000.0, net_amount=250000.0, payment_mode="Bank")
    ]
    db.add_all(purchase_entries_c3)
    db.commit()

    # 13. Seed Invoices
    invoices_c1 = [
        models.Invoice(company_id=c1.id, type="sale", reference_id=1, invoice_number="INV-2026-001", date=datetime.date(2026, 5, 2), total_amount=85000.0, balance_due=0.0, status="Paid"),
        models.Invoice(company_id=c1.id, type="sale", reference_id=2, invoice_number="INV-2026-002", date=datetime.date(2026, 6, 1), total_amount=25000.0, balance_due=0.0, status="Paid"),
        models.Invoice(company_id=c1.id, type="sale", reference_id=3, invoice_number="INV-2026-003", date=datetime.date(2026, 6, 12), total_amount=42000.0, balance_due=12000.0, status="Partially Paid"),
        models.Invoice(company_id=c1.id, type="sale", reference_id=4, invoice_number="INV-2026-004", date=datetime.date(2026, 6, 20), total_amount=98000.0, balance_due=98000.0, status="Unpaid"),
        models.Invoice(company_id=c1.id, type="purchase", reference_id=1, invoice_number="PINV-2026-001", date=datetime.date(2026, 5, 15), total_amount=45000.0, balance_due=0.0, status="Paid"),
        models.Invoice(company_id=c1.id, type="purchase", reference_id=2, invoice_number="PINV-2026-002", date=datetime.date(2026, 6, 10), total_amount=60000.0, balance_due=60000.0, status="Unpaid")
    ]
    db.add_all(invoices_c1)

    invoices_others = [
        models.Invoice(company_id=c2.id, type="sale", reference_id=1, invoice_number="INV-2026-C2-01", date=datetime.date(2026, 6, 12), total_amount=12000.0, balance_due=10500.0, status="Partially Paid"),
        models.Invoice(company_id=c3.id, type="purchase", reference_id=1, invoice_number="PINV-2026-C3-01", date=datetime.date(2026, 6, 10), total_amount=250000.0, balance_due=95000.0, status="Partially Paid")
    ]
    db.add_all(invoices_others)
    db.commit()

    # 14. Seed Inventory Transactions
    it_records_c1 = [
        models.InventoryTransaction(company_id=c1.id, stock_item_id=item_a.id, warehouse_id=w_main.id, quantity=35.0, transaction_type="IN", rate=150.0, value=5250.0, date=datetime.date(2026, 5, 1)),
        models.InventoryTransaction(company_id=c1.id, stock_item_id=item_b.id, warehouse_id=w_main.id, quantity=15.0, transaction_type="IN", rate=80.0, value=1200.0, date=datetime.date(2026, 5, 2)),
        models.InventoryTransaction(company_id=c1.id, stock_item_id=item_c.id, warehouse_id=w_north.id, quantity=10.0, transaction_type="IN", rate=450.0, value=4500.0, date=datetime.date(2026, 5, 3)),
        models.InventoryTransaction(company_id=c1.id, stock_item_id=item_d.id, warehouse_id=w_main.id, quantity=80.0, transaction_type="IN", rate=35.0, value=2800.0, date=datetime.date(2026, 5, 4)),
        models.InventoryTransaction(company_id=c1.id, stock_item_id=item_a.id, warehouse_id=w_main.id, quantity=-5.0, transaction_type="OUT", rate=150.0, value=-750.0, date=datetime.date(2026, 5, 10)),
        models.InventoryTransaction(company_id=c1.id, stock_item_id=item_e.id, warehouse_id=w_south.id, quantity=50.0, transaction_type="IN", rate=45.0, value=2250.0, date=datetime.date(2026, 5, 12)),
        models.InventoryTransaction(company_id=c1.id, stock_item_id=item_a.id, warehouse_id=w_north.id, quantity=15.0, transaction_type="IN", rate=150.0, value=2250.0, date=datetime.date(2026, 6, 5)),
        models.InventoryTransaction(company_id=c1.id, stock_item_id=item_b.id, warehouse_id=w_south.id, quantity=5.0, transaction_type="IN", rate=80.0, value=400.0, date=datetime.date(2026, 6, 8))
    ]
    db.add_all(it_records_c1)

    it_records_others = [
        models.InventoryTransaction(company_id=c2.id, stock_item_id=c2_item_a.id, warehouse_id=w_blr.id, quantity=200.0, transaction_type="IN", rate=5.0, value=1000.0, date=datetime.date(2026, 6, 5)),
        models.InventoryTransaction(company_id=c3.id, stock_item_id=c3_item_a.id, warehouse_id=w_del.id, quantity=10.0, transaction_type="IN", rate=1200.0, value=12000.0, date=datetime.date(2026, 6, 10))
    ]
    db.add_all(it_records_others)
    db.commit()

    # 15. Seed Predictions
    today = datetime.date.today()
    predictions_to_add = []
    
    metrics_configs = [
        ("revenue", 4500.0, 150.0, "Random Forest"),
        ("demand", 12.0, 0.5, "XGBoost"),
        ("cash_flow", 8500.0, -50.0, "Linear Regression"),
        ("customer_churn", 0.05, 0.002, "Random Forest Classifier")
    ]
    
    for metric, base_val, day_slope, model in metrics_configs:
        for i in range(10):
            target_dt = today + datetime.timedelta(days=i)
            pred_val = base_val + (i * day_slope)
            p = models.Prediction(
                target_metric=metric,
                predicted_value=round(float(pred_val), 2),
                actual_value=None,
                confidence=round(0.85 + (i * 0.01) if i < 5 else 0.90 - (i * 0.005), 2),
                target_date=target_dt,
                model_name=model
            )
            predictions_to_add.append(p)
            
    db.add_all(predictions_to_add)
    db.commit()

    # 16. Seed Recommendations
    recs = [
        models.Recommendation(
            category="Pricing",
            recommendation_text="A/B test a 5% price increase on non-elastic stock groups (e.g. GPU, CPU) to maximize net revenues.",
            potential_saving=1200.0,
            risk_level="Low",
            confidence=0.85,
            status="Active"
        ),
        models.Recommendation(
            category="Inventory",
            recommendation_text="Reorder SKU RAM-HS-04 (HyperSpeed DDR5 RAM 16GB). Stock level is currently 85 units, but weekly demand velocity is increasing.",
            potential_saving=0.0,
            risk_level="Low",
            confidence=0.95,
            status="Active"
        ),
        models.Recommendation(
            category="Risk",
            recommendation_text="High outstanding balance for Falcon Aviation (₹82,000.00). Follow up with accounts payable team before extending credit.",
            potential_saving=4100.0,
            risk_level="Medium",
            confidence=0.90,
            status="Active"
        ),
        models.Recommendation(
            category="Cost",
            recommendation_text="Consolidate memory purchases with supplier Global Memory Fab to unlock a 4% tier volume discount.",
            potential_saving=3000.0,
            risk_level="Low",
            confidence=0.92,
            status="Active"
        ),
        models.Recommendation(
            category="Cost",
            recommendation_text="Establish a rolling cash reserve of ₹20,000 to navigate Q3 supplier delivery surges.",
            potential_saving=500.0,
            risk_level="Low",
            confidence=0.90,
            status="Active"
        )
    ]
    db.add_all(recs)
    db.commit()

    # 17. Seed Governance & Workflow Rules
    g_rules = [
        models.GovernanceRule(module="accounting", rule_name="Invoice Limit Governance", expression="amount <= 200000", action="BLOCK", is_active=True),
        models.GovernanceRule(module="accounting", rule_name="Cash Limit Enforcer", expression="amount <= 10000", action="ALERT", is_active=True),
        models.GovernanceRule(module="inventory", rule_name="Negative Stock Shield", expression="stock >= 0", action="BLOCK", is_active=True)
    ]
    db.add_all(g_rules)

    w_rules = [
        models.WorkflowRule(name="High Value Purchase Authorization", trigger_event="purchase_created", condition="amount > 50000", steps=["Department Head Approval", "CFO Approval"], is_active=True),
        models.WorkflowRule(name="Voucher Posting Approvals", trigger_event="voucher_posting", condition="amount > 100000", steps=["Internal Audit Review", "Managing Director Signoff"], is_active=True)
    ]
    db.add_all(w_rules)
    db.commit()

    # 18. Seed Daily Trial Status
    dt = models.DailyTrial(
        date=today,
        redeemed=1500,
        allowed=1500,
        used=0
    )
    db.add(dt)
    db.commit()

    # 19. Seed Audit Logs
    audit1 = models.AuditLog(
        user_id=admin_user.id,
        action="SYSTEM_INIT",
        table_name="companies",
        record_id=c1.id,
        before_state=None,
        after_state={"name": c1.name, "gst": c1.gst}
    )
    audit2 = models.AuditLog(
        user_id=admin_user.id,
        action="SEED_DEMO_DATASET",
        table_name="voucher_entries",
        record_id=1,
        before_state=None,
        after_state={"status": "completed", "companies_seeded": 3}
    )
    db.add_all([audit1, audit2])
    db.commit()

    # 20. Build Semantic Search Index
    logger.info("Building hybrid semantic search index...")
    search_service.documents = []
    
    idx = 1
    for l in db.query(models.Ledger).all():
        search_service.index_document(
            doc_id=idx,
            doc_type="ledger",
            title=f"[{l.company_id}] {l.name}",
            content=f"Ledger account code: {l.code}, group: {l.group_id}, balance: {l.current_balance}",
            record_id=l.id
        )
        idx += 1

    for item in db.query(models.StockItem).all():
        search_service.index_document(
            doc_id=idx,
            doc_type="stock_item",
            title=f"[{item.company_id}] {item.name}",
            content=f"Stock item SKU: {item.sku}, stock: {item.current_stock}, price: {item.standard_price}, cost: {item.standard_cost}",
            record_id=item.id
        )
        idx += 1

    for c in db.query(models.Customer).all():
        search_service.index_document(
            doc_id=idx,
            doc_type="customer",
            title=f"[{c.company_id}] {c.name}",
            content=f"Customer email: {c.email or ''}, phone: {c.phone or ''}, GSTIN: {c.gstin or ''}, outstanding balance: {c.outstanding_balance}",
            record_id=c.id
        )
        idx += 1

    for s in db.query(models.Supplier).all():
        search_service.index_document(
            doc_id=idx,
            doc_type="supplier",
            title=f"[{s.company_id}] {s.name}",
            content=f"Supplier email: {s.email or ''}, phone: {s.phone or ''}, GSTIN: {s.gstin or ''}, outstanding balance: {s.outstanding_balance}",
            record_id=s.id
        )
        idx += 1

    logger.info("Successfully completed seeding and re-indexing!")

def reindex_existing_data(db: Session):
    """
    Called on FastAPI startup to load existing master records from the SQLite database
    and populate the in-memory SearchService document list.
    """
    logger.info("Performing startup search indexing from database records...")
    search_service.documents = []
    
    idx = 1
    
    # 1. Ledgers
    ledgers = db.query(models.Ledger).all()
    for l in ledgers:
        search_service.index_document(
            doc_id=idx,
            doc_type="ledger",
            title=f"[{l.company_id}] {l.name}",
            content=f"Ledger account code: {l.code}, opening balance: {l.opening_balance}, current balance: {l.current_balance}",
            record_id=l.id
        )
        idx += 1
        
    # 2. Stock items
    items = db.query(models.StockItem).all()
    for item in items:
        search_service.index_document(
            doc_id=idx,
            doc_type="stock_item",
            title=f"[{item.company_id}] {item.name}",
            content=f"Stock item SKU: {item.sku}, stock level: {item.current_stock}, standard price: {item.standard_price}",
            record_id=item.id
        )
        idx += 1
        
    # 3. Customers
    custs = db.query(models.Customer).all()
    for c in custs:
        search_service.index_document(
            doc_id=idx,
            doc_type="customer",
            title=f"[{c.company_id}] {c.name}",
            content=f"Customer email: {c.email}, outstanding: {c.outstanding_balance}",
            record_id=c.id
        )
        idx += 1
        
    # 4. Suppliers
    supps = db.query(models.Supplier).all()
    for s in supps:
        search_service.index_document(
            doc_id=idx,
            doc_type="supplier",
            title=f"[{s.company_id}] {s.name}",
            content=f"Supplier email: {s.email}, outstanding: {s.outstanding_balance}",
            record_id=s.id
        )
        idx += 1

    logger.info(f"Startup search indexing completed. Indexed {idx - 1} records.")
