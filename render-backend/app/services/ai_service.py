import networkx as nx
from typing import Dict, List, Any, Optional
from sqlalchemy.orm import Session
from app.services.search_service import search_service
import app.models as models

GLOSSARY_DATA = {
    "ledger": {
        "name": "Ledger",
        "meaning": "A ledger is an account where all transactions related to a person, item, bank, expense, or income are recorded.",
        "example": "Customer: Rahul Traders\n01 Aug  Sale     ₹5,000\n05 Aug  Payment  ₹2,000\n\nBalance Due = ₹3,000\nThis complete record is Rahul Traders' ledger."
    },
    "customer ledger": {
        "name": "Customer Ledger",
        "meaning": "Stores all transactions related to customers.",
        "example": "Customer purchases products on credit.\nCustomer Name: ABC Store\n\nPurchased: ₹10,000\nPaid: ₹4,000\nOutstanding: ₹6,000"
    },
    "supplier ledger": {
        "name": "Supplier Ledger",
        "meaning": "Stores all transactions related to suppliers/vendors.",
        "example": "Supplier: XYZ Wholesalers\n\nPurchased Goods: ₹50,000\nPaid: ₹30,000\nOutstanding: ₹20,000"
    },
    "stock item": {
        "name": "Stock Item",
        "meaning": "A product that is bought and sold.",
        "example": "Product: Laptop\nCurrent Quantity: 15"
    },
    "stock ledger": {
        "name": "Stock Ledger",
        "meaning": "Tracks movement of inventory.",
        "formula": "Opening Stock + Purchases - Sales = Closing Stock",
        "example": "Opening Stock = 100\nPurchased = 20\nSold = 15\nClosing Stock = 105"
    },
    "voucher": {
        "name": "Voucher",
        "meaning": "A document representing a transaction.",
        "example": "Sold Laptop\nAmount: ₹50,000\nA Sales Voucher gets created."
    },
    "sales voucher": {
        "name": "Sales Voucher",
        "meaning": "Records product sales.",
        "effect": "Stock ↓, Customer Due ↑, Revenue ↑",
        "example": "Sold: Laptop\nQty: 2\nPrice: ₹40,000\nSales Voucher created."
    },
    "purchase voucher": {
        "name": "Purchase Voucher",
        "meaning": "Records purchases from suppliers.",
        "effect": "Stock ↑, Supplier Due ↑",
        "example": "Purchased: 20 Keyboards\nStock increases."
    },
    "invoice": {
        "name": "Invoice",
        "meaning": "A bill generated during sale.",
        "example": "Invoice No: INV-1001\nCustomer: ABC Store\nTotal: ₹12,000"
    },
    "bill": {
        "name": "Bill",
        "meaning": "Proof of transaction.",
        "example": "Customer receives bill after purchasing goods."
    },
    "outstanding amount": {
        "name": "Outstanding Amount",
        "meaning": "Money that has not been paid yet.",
        "example": "Purchase: ₹10,000\nPaid: ₹4,000\nOutstanding: ₹6,000"
    },
    "outstanding": {
        "name": "Outstanding Amount",
        "meaning": "Money that has not been paid yet.",
        "example": "Purchase: ₹10,000\nPaid: ₹4,000\nOutstanding: ₹6,000"
    },
    "credit sale": {
        "name": "Credit Sale",
        "meaning": "Goods sold now, payment later.",
        "example": "Sold: ₹20,000\nReceived: ₹0\nCustomer owes money."
    },
    "cash sale": {
        "name": "Cash Sale",
        "meaning": "Goods sold and payment received immediately.",
        "example": "Sold: ₹20,000\nReceived: ₹20,000"
    },
    "credit purchase": {
        "name": "Credit Purchase",
        "meaning": "Goods purchased and payment made later.",
        "example": "Bought: ₹50,000\nPaid: ₹0\nSupplier balance increases."
    },
    "quantity": {
        "name": "Quantity",
        "meaning": "Number of units available.",
        "example": "Keyboard = 50 pcs"
    },
    "unit": {
        "name": "Unit",
        "meaning": "Measurement used for inventory.",
        "example": "PCS, KG, LTR, BOX, PACK"
    },
    "opening stock": {
        "name": "Opening Stock",
        "meaning": "Stock available at the beginning.",
        "example": "Laptop = 25"
    },
    "closing stock": {
        "name": "Closing Stock",
        "meaning": "Stock available at the end.",
        "example": "Opening = 50\nPurchase = 20\nSales = 10\nClosing = 60"
    },
    "purchase rate": {
        "name": "Purchase Rate",
        "meaning": "Price at which item is purchased.",
        "example": "Keyboard\nPurchase Price: ₹500"
    },
    "selling rate": {
        "name": "Selling Rate",
        "meaning": "Price at which item is sold.",
        "example": "Selling Price: ₹800"
    },
    "profit": {
        "name": "Profit",
        "meaning": "Money earned after sale.",
        "formula": "Profit = Selling Price - Purchase Price",
        "example": "Purchase = ₹500\nSale = ₹800\nProfit = ₹300"
    },
    "sku": {
        "name": "SKU (Stock Keeping Unit)",
        "meaning": "Unique code for a product.",
        "example": "LAP-001, MOU-001, KEY-001"
    },
    "stock in": {
        "name": "Stock In - Goods Purchased",
        "meaning": "Inventory increases.",
        "example": "Purchase 10 laptops.\nStock In = +10"
    },
    "stock out": {
        "name": "Stock Out - Goods Sold",
        "meaning": "Inventory decreases.",
        "example": "Sell 2 laptops.\nStock Out = -2"
    },
    "inventory": {
        "name": "Inventory",
        "meaning": "All products available in the business.",
        "example": "Laptop, Mouse, Keyboard, Monitor"
    },
    "inventory valuation": {
        "name": "Inventory Valuation",
        "meaning": "Total value of inventory.",
        "formula": "Quantity × Purchase Price",
        "example": "100 Keyboards\nPurchase Price: ₹500\nValue: ₹50,000"
    },
    "gst": {
        "name": "GST",
        "meaning": "Tax applied on goods/services.",
        "example": "Product Price: ₹1,000\nGST: 18%\nTotal: ₹1,180"
    },
    "hsn code": {
        "name": "HSN Code",
        "meaning": "Government code used for GST classification.",
        "example": "Laptop\nHSN: 84713010"
    },
    "hsn": {
        "name": "HSN Code",
        "meaning": "Government code used for GST classification.",
        "example": "Laptop\nHSN: 84713010"
    },
    "party": {
        "name": "Party",
        "meaning": "In accounting, 'Party' refers to Customer or Supplier.",
        "example": "ABC Traders is a Party."
    },
    "closing balance": {
        "name": "Closing Balance",
        "meaning": "Final amount due.",
        "example": "Customer Purchased: ₹10,000\nPaid: ₹7,000\nClosing Balance: ₹3,000"
    }
}

class EnterpriseKnowledgeGraph:
    def __init__(self):
        self.graph = nx.DiGraph()

    def build_graph_from_db(self, db: Session):
        """
        Dynamically populate nodes and edges from database tables
        """
        self.graph.clear()

        # 1. Add Companies
        companies = db.query(models.Company).all()
        for comp in companies:
            self.graph.add_node(f"Company:{comp.id}", type="Company", label=comp.name)

        # 2. Add Customers & Suppliers
        customers = db.query(models.Customer).all()
        for cust in customers:
            self.graph.add_node(f"Customer:{cust.id}", type="Customer", label=cust.name, balance=cust.outstanding_balance)
            # Connect Customer to Company
            self.graph.add_edge(f"Customer:{cust.id}", f"Company:{cust.company_id}", relation="Connected")

        suppliers = db.query(models.Supplier).all()
        for supp in suppliers:
            self.graph.add_node(f"Supplier:{supp.id}", type="Supplier", label=supp.name, balance=supp.outstanding_balance)
            self.graph.add_edge(f"Supplier:{supp.id}", f"Company:{supp.company_id}", relation="Connected")

        # 3. Add Ledgers
        ledgers = db.query(models.Ledger).all()
        for led in ledgers:
            self.graph.add_node(f"Ledger:{led.id}", type="Ledger", label=led.name, balance=led.current_balance)
            self.graph.add_edge(f"Ledger:{led.id}", f"Company:{led.company_id}", relation="Connected")

        # 4. Add Stock Items & Warehouses
        stock_items = db.query(models.StockItem).all()
        for item in stock_items:
            self.graph.add_node(f"StockItem:{item.id}", type="StockItem", label=item.name, price=item.standard_price, stock=item.current_stock)
            self.graph.add_edge(f"StockItem:{item.id}", f"Company:{item.company_id}", relation="Connected")

        warehouses = db.query(models.Warehouse).all()
        for wh in warehouses:
            self.graph.add_node(f"Warehouse:{wh.id}", type="Warehouse", label=wh.name, location=wh.location)
            self.graph.add_edge(f"Warehouse:{wh.id}", f"Company:{wh.company_id}", relation="Connected")

        # 5. Transactions (Sales and Purchases) to build relationships
        sales = db.query(models.Sale).all()
        for s in sales:
            # Customer Purchased stock item (if any, otherwise connect to customer node)
            self.graph.add_node(f"Sale:{s.id}", type="Sale", label=s.voucher_no, amount=s.net_amount)
            self.graph.add_edge(f"Customer:{s.customer_id}", f"Sale:{s.id}", relation="Purchased")
            self.graph.add_edge(f"Sale:{s.id}", f"Company:{s.company_id}", relation="Generated")

        purchases = db.query(models.Purchase).all()
        for p in purchases:
            self.graph.add_node(f"Purchase:{p.id}", type="Purchase", label=p.voucher_no, amount=p.net_amount)
            self.graph.add_edge(f"Supplier:{p.supplier_id}", f"Purchase:{p.id}", relation="Supplied")
            self.graph.add_edge(f"Purchase:{p.id}", f"Company:{p.company_id}", relation="Generated")

    def get_shortest_path_explanation(self, node_a: str, node_b: str) -> Optional[List[str]]:
        try:
            path = nx.shortest_path(self.graph, source=node_a, target=node_b)
            steps = []
            for i in range(len(path) - 1):
                edge_data = self.graph.get_edge_data(path[i], path[i+1])
                lbl_src = self.graph.nodes[path[i]].get("label", path[i])
                lbl_dst = self.graph.nodes[path[i+1]].get("label", path[i+1])
                steps.append(f"{lbl_src} is {edge_data['relation']} to {lbl_dst}")
            return steps
        except Exception:
            return None


class LocalAIAssistant:
    def __init__(self):
        self.kg = EnterpriseKnowledgeGraph()

    def process_query(self, db: Session, query: str) -> Dict[str, Any]:
        """
        Processes Natural Language Queries locally by executing database semantic matches,
        traversing the Knowledge Graph, and formulating automated analytical insights.
        """
        # Rebuild graph to ensure latest data
        self.kg.build_graph_from_db(db)

        query_lower = query.lower()

        # 1. Routing by query keywords
        if any(w in query_lower for w in ["meaning", "definition", "define", "what is", "formula", "hsn", "sku", "gst", "party"]):
            return self._handle_glossary_queries(query_lower)
        elif "customer" in query_lower or "balance" in query_lower or "outstanding" in query_lower:
            return self._handle_customer_queries(db, query_lower)
        elif "stock" in query_lower or "inventory" in query_lower or "product" in query_lower:
            return self._handle_inventory_queries(db, query_lower)
        elif "revenue" in query_lower or "profit" in query_lower or "sales" in query_lower:
            return self._handle_financial_queries(db, query_lower)
        elif "path" in query_lower or "relation" in query_lower or "how is" in query_lower:
            return self._handle_graph_path_queries(query_lower)

    def _handle_glossary_queries(self, query: str) -> Dict[str, Any]:
        matched = []
        for key, value in GLOSSARY_DATA.items():
            if key in query:
                matched.append(value)
        
        if not matched:
            # Check if any part of the name matches
            for key, value in GLOSSARY_DATA.items():
                if any(part in query for part in key.split()):
                    matched.append(value)
                    break
        
        if not matched:
            reply = "### ERP Accounting & Inventory Glossary\n\n"
            reply += "I couldn't match a specific glossary term in your query. Here are some terms you can ask me about:\n\n"
            terms_list = sorted(list(set([v["name"] for v in GLOSSARY_DATA.values()])))
            reply += ", ".join([f"**{t}**" for t in terms_list])
            return {"answer": reply, "sources": []}
            
        reply = "### SmartERP X Glossary Lookup\n\n"
        for item in matched:
            reply += f"#### 📘 **{item['name']}**\n"
            reply += f"- **Meaning:** {item['meaning']}\n"
            if "formula" in item:
                reply += f"- **Formula:** `{item['formula']}`\n"
            if "effect" in item:
                reply += f"- **Ledger Effect:** {item['effect']}\n"
            reply += f"- **Example:**\n```text\n{item['example']}\n```\n\n"
        
        return {
            "answer": reply,
            "sources": [{"id": 0, "type": "glossary", "title": item["name"], "content": item["meaning"]} for item in matched]
        }
        
        # 2. General Global Vector Search RAG
        search_results = search_service.search(query, limit=3)
        context = ""
        if search_results:
            context = "\n".join([f"- {r['title']}: {r['content']}" for r in search_results])

        reply = f"### SmartERP X local AI Assistant Response\n\n"
        reply += f"I analyzed your query: *\"{query}\"* using the local semantic index.\n\n"
        if context:
            reply += f"**Relevant context found in local knowledge store:**\n{context}\n\n"
        else:
            reply += "No direct matches found in current ledger or search index.\n\n"
            
        reply += "**Suggested Action:** You can use F5 to create a Voucher, F2 to invoke the Global Search, or Alt+L to view your Ledgers."
        
        return {
            "answer": reply,
            "sources": search_results,
            "graph_nodes": list(self.kg.graph.nodes)[:10]
        }

    def _handle_customer_queries(self, db: Session, query: str) -> Dict[str, Any]:
        customers = db.query(models.Customer).all()
        matched_cust = None
        for c in customers:
            if c.name.lower() in query:
                matched_cust = c
                break

        if matched_cust:
            reply = f"### Customer Profile: **{matched_cust.name}**\n\n"
            reply += f"- **Outstanding Balance:** ₹{matched_cust.outstanding_balance:,.2f}\n"
            reply += f"- **Email:** {matched_cust.email or 'N/A'}\n"
            reply += f"- **GSTIN:** {matched_cust.gstin or 'N/A'}\n\n"
            
            # Traversal check
            node_name = f"Customer:{matched_cust.id}"
            edges = self.kg.graph.edges(node_name, data=True)
            if edges:
                reply += "**Knowledge Graph Connections:**\n"
                for u, v, d in edges:
                    lbl = self.kg.graph.nodes[v].get("label", v)
                    reply += f"- {matched_cust.name} is **{d['relation']}** -> *{lbl}*\n"
            
            return {"answer": reply, "sources": [{"id": matched_cust.id, "type": "customer", "title": matched_cust.name, "content": f"Outstanding: {matched_cust.outstanding_balance}"}]}

        # General customer check
        total_outstanding = sum(c.outstanding_balance for c in customers)
        reply = "### Customer Accounts Summary\n\n"
        reply += f"- **Total Active Customers:** {len(customers)}\n"
        reply += f"- **Total Outstanding Receivables:** ₹{total_outstanding:,.2f}\n\n"
        reply += "You can view detailed statements by clicking **Alt+L** to check the accounts receivable ledger."
        return {"answer": reply, "sources": []}

    def _handle_inventory_queries(self, db: Session, query: str) -> Dict[str, Any]:
        items = db.query(models.StockItem).all()
        matched_item = None
        for item in items:
            if item.name.lower() in query or (item.sku and item.sku.lower() in query):
                matched_item = item
                break

        if matched_item:
            reply = f"### Stock Item Analysis: **{matched_item.name}**\n\n"
            reply += f"- **SKU:** {matched_item.sku or 'N/A'}\n"
            reply += f"- **Current Stock Qty:** {matched_item.current_stock}\n"
            reply += f"- **Standard Selling Price:** ₹{matched_item.standard_price:,.2f}\n"
            reply += f"- **Standard Cost:** ₹{matched_item.standard_cost:,.2f}\n\n"
            
            if matched_item.current_stock < 5:
                reply += "⚠️ **Warning:** Stock level is critically low. Recommended replenishment purchase order should be raised.\n"
            
            return {"answer": reply, "sources": [{"id": matched_item.id, "type": "stock_item", "title": matched_item.name, "content": f"Stock Qty: {matched_item.current_stock}"}]}

        total_items = len(items)
        total_stock = sum(item.current_stock for item in items)
        reply = "### Inventory Operations Analysis\n\n"
        reply += f"- **Total Stock SKU Items:** {total_items}\n"
        reply += f"- **Total Stock in Hand Quantity:** {total_stock}\n\n"
        reply += "Use **Ctrl+I** to open the inventory dashboard directly."
        return {"answer": reply, "sources": []}

    def _handle_financial_queries(self, db: Session, query: str) -> Dict[str, Any]:
        sales = db.query(models.Sale).all()
        purchases = db.query(models.Purchase).all()
        
        total_sales = sum(s.net_amount for s in sales)
        total_purchases = sum(p.net_amount for p in purchases)
        net_profit = total_sales - total_purchases

        reply = "### Financial Performance Analytics\n\n"
        reply += f"- **Gross Revenues (Sales):** ₹{total_sales:,.2f}\n"
        reply += f"- **Cost of Goods (Purchases):** ₹{total_purchases:,.2f}\n"
        reply += f"- **Estimated Net Margin:** ₹{net_profit:,.2f}\n\n"
        
        if net_profit > 0:
            reply += "🟢 The company is operating profitably in this financial year.\n"
        else:
            reply += "🔴 Cost of goods exceeds sales. Review pricing recommendations using the Prediction Engine.\n"

        return {"answer": reply, "sources": []}

    def _handle_graph_path_queries(self, query: str) -> Dict[str, Any]:
        # Search nodes
        nodes = list(self.kg.graph.nodes(data=True))
        node_a = None
        node_b = None

        # Simple string mapping checks to detect graph nodes
        for nid, ndata in nodes:
            lbl = ndata.get("label", "").lower()
            if lbl and lbl in query:
                if not node_a:
                    node_a = nid
                elif nid != node_a:
                    node_b = nid
                    break

        if node_a and node_b:
            path = self.kg.get_shortest_path_explanation(node_a, node_b)
            if path:
                reply = f"### Knowledge Relationship Path\n\n"
                reply += " -> \n".join([f"**{p}**" for p in path])
                return {"answer": reply, "sources": []}
            
        return {
            "answer": "### Knowledge Graph Info\nCould not find a direct semantic relationship path between specified nodes. Check that both entities exist in the masters records.",
            "sources": []
        }

# Global assistant instance
ai_assistant = LocalAIAssistant()
