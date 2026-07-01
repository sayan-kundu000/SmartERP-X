export interface GlossaryTerm {
  id: string;
  name: string;
  meaning: string;
  example: string;
  category: 'Ledgers & Accounts' | 'Inventory & Stock' | 'Vouchers & Sales' | 'Taxes & Pricing';
  formula?: string;
  effect?: string;
  types?: string;
}

export const glossaryTerms: GlossaryTerm[] = [
  {
    id: "ledger",
    name: "Ledger",
    meaning: "A ledger is an account where all transactions related to a person, item, bank, expense, or income are recorded.",
    example: "Customer: Rahul Traders\n01 Aug  Sale     ₹5,000\n05 Aug  Payment  ₹2,000\n\nBalance Due = ₹3,000\nThis complete record is Rahul Traders' ledger.",
    category: "Ledgers & Accounts"
  },
  {
    id: "customer_ledger",
    name: "Customer Ledger",
    meaning: "Stores all transactions related to customers.",
    example: "Customer purchases products on credit.\nCustomer Name: ABC Store\n\nPurchased:\n₹10,000\n\nPaid:\n₹4,000\n\nOutstanding:\n₹6,000",
    category: "Ledgers & Accounts"
  },
  {
    id: "supplier_ledger",
    name: "Supplier Ledger",
    meaning: "Stores all transactions related to suppliers/vendors.",
    example: "Supplier: XYZ Wholesalers\n\nPurchased Goods:\n₹50,000\n\nPaid:\n₹30,000\n\nOutstanding:\n₹20,000",
    category: "Ledgers & Accounts"
  },
  {
    id: "stock_item",
    name: "Stock Item",
    meaning: "A product that is bought and sold.",
    example: "Product:\nLaptop\n\nCurrent Quantity:\n15",
    category: "Inventory & Stock"
  },
  {
    id: "stock_ledger",
    name: "Stock Ledger",
    meaning: "Tracks movement of inventory.",
    example: "Opening Stock = 100\n\nPurchased = 20\n\nSold = 15\n\nClosing Stock = 105",
    formula: "Opening Stock + Purchases - Sales = Closing Stock",
    category: "Inventory & Stock"
  },
  {
    id: "voucher",
    name: "Voucher",
    meaning: "A document representing a transaction.",
    example: "Sold Laptop\n\nAmount:\n₹50,000\nA Sales Voucher gets created.",
    category: "Vouchers & Sales"
  },
  {
    id: "sales_voucher",
    name: "Sales Voucher",
    meaning: "Records product sales.",
    effect: "Stock ↓\n\nCustomer Due ↑\n\nRevenue ↑",
    example: "Sold:\nLaptop\nQty: 2\nPrice: ₹40,000\nSales Voucher created.",
    category: "Vouchers & Sales"
  },
  {
    id: "purchase_voucher",
    name: "Purchase Voucher",
    meaning: "Records purchases from suppliers.",
    effect: "Stock ↑\n\nSupplier Due ↑",
    example: "Purchased:\n20 Keyboards\nStock increases.",
    category: "Vouchers & Sales"
  },
  {
    id: "invoice",
    name: "Invoice",
    meaning: "A bill generated during sale.",
    example: "Invoice No: INV-1001\n\nCustomer:\nABC Store\n\nTotal:\n₹12,000",
    category: "Vouchers & Sales"
  },
  {
    id: "bill",
    name: "Bill",
    meaning: "Proof of transaction.",
    example: "Customer receives bill after purchasing goods.",
    category: "Vouchers & Sales"
  },
  {
    id: "outstanding_amount",
    name: "Outstanding Amount",
    meaning: "Money that has not been paid yet.",
    example: "Purchase:\n₹10,000\n\nPaid:\n₹4,000\n\nOutstanding:\n₹6,000",
    category: "Ledgers & Accounts"
  },
  {
    id: "credit_sale",
    name: "Credit Sale",
    meaning: "Goods sold now, payment later.",
    example: "Sold:\n₹20,000\n\nReceived:\n₹0\nCustomer owes money.",
    category: "Vouchers & Sales"
  },
  {
    id: "cash_sale",
    name: "Cash Sale",
    meaning: "Goods sold and payment received immediately.",
    example: "Sold:\n₹20,000\n\nReceived:\n₹20,000",
    category: "Vouchers & Sales"
  },
  {
    id: "credit_purchase",
    name: "Credit Purchase",
    meaning: "Goods purchased and payment made later.",
    example: "Bought:\n₹50,000\n\nPaid:\n₹0\nSupplier balance increases.",
    category: "Vouchers & Sales"
  },
  {
    id: "quantity",
    name: "Quantity",
    meaning: "Number of units available.",
    example: "Keyboard = 50 pcs",
    category: "Inventory & Stock"
  },
  {
    id: "unit",
    name: "Unit",
    meaning: "Measurement used for inventory.",
    example: "PCS\nKG\nLTR\nBOX\nPACK",
    category: "Inventory & Stock"
  },
  {
    id: "opening_stock",
    name: "Opening Stock",
    meaning: "Stock available at the beginning.",
    example: "Laptop = 25",
    category: "Inventory & Stock"
  },
  {
    id: "closing_stock",
    name: "Closing Stock",
    meaning: "Stock available at the end.",
    example: "Opening = 50\n\nPurchase = 20\n\nSales = 10\n\nClosing = 60",
    category: "Inventory & Stock"
  },
  {
    id: "purchase_rate",
    name: "Purchase Rate",
    meaning: "Price at which item is purchased.",
    example: "Keyboard\n\nPurchase Price:\n₹500",
    category: "Taxes & Pricing"
  },
  {
    id: "selling_rate",
    name: "Selling Rate",
    meaning: "Price at which item is sold.",
    example: "Selling Price:\n₹800",
    category: "Taxes & Pricing"
  },
  {
    id: "profit",
    name: "Profit",
    meaning: "Money earned after sale.",
    formula: "Profit\n=\nSelling Price\n-\nPurchase Price",
    example: "Purchase = ₹500\n\nSale = ₹800\n\nProfit = ₹300",
    category: "Taxes & Pricing"
  },
  {
    id: "sku",
    name: "SKU (Stock Keeping Unit)",
    meaning: "Unique code for a product.",
    example: "LAP-001\n\nMOU-001\n\nKEY-001",
    category: "Inventory & Stock"
  },
  {
    id: "stock_in",
    name: "Stock In - Goods Purchased",
    meaning: "Inventory increases.",
    example: "Purchase 10 laptops.\nStock In = +10",
    category: "Inventory & Stock"
  },
  {
    id: "stock_out",
    name: "Stock Out - Goods Sold",
    meaning: "Inventory decreases.",
    example: "Sell 2 laptops.\nStock Out = -2",
    category: "Inventory & Stock"
  },
  {
    id: "inventory",
    name: "Inventory",
    meaning: "All products available in the business.",
    example: "Laptop\nMouse\nKeyboard\nMonitor",
    category: "Inventory & Stock"
  },
  {
    id: "inventory_valuation",
    name: "Inventory Valuation",
    meaning: "Total value of inventory.",
    formula: "Quantity × Purchase Price",
    example: "100 Keyboards\n\nPurchase Price:\n₹500\n\nValue:\n₹50,000",
    category: "Inventory & Stock"
  },
  {
    id: "gst",
    name: "GST",
    meaning: "Tax applied on goods/services.",
    types: "CGST\nSGST\nIGST",
    example: "Product Price:\n₹1000\n\nGST:\n18%\n\nTotal:\n₹1180",
    category: "Taxes & Pricing"
  },
  {
    id: "hsn_code",
    name: "HSN Code",
    meaning: "Government code used for GST classification.",
    example: "Laptop\n\nHSN:\n84713010",
    category: "Taxes & Pricing"
  },
  {
    id: "party",
    name: "Party",
    meaning: "In accounting, \"Party\" refers to Customer or Supplier.",
    example: "ABC Traders\nis a Party.",
    category: "Ledgers & Accounts"
  },
  {
    id: "closing_balance",
    name: "Closing Balance",
    meaning: "Final amount due.",
    example: "Customer Purchased:\n₹10,000\n\nPaid:\n₹7,000\n\nClosing Balance:\n₹3,000",
    category: "Ledgers & Accounts"
  }
];
