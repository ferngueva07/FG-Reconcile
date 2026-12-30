-- SQLite check for validated CSVs loaded as orders, receipts and invoices.
-- Use the sample column names, text identifiers, ASCII keys and numeric quantities.
WITH goods AS (
 SELECT upper(trim(po)) k, SUM(quantity) units FROM receipts GROUP BY 1
), bills AS (
 SELECT rowid seq, *, upper(trim(po)) k, upper(trim(vendor)) v, upper(trim(invoice)) i,
 COUNT(*) OVER (PARTITION BY upper(trim(vendor)), upper(trim(invoice))) copies FROM invoices
), audit AS (
 SELECT b.*, o.quantity ordered, g.units received,
 upper(trim(o.vendor))=b.v supplier_ok,
 ROUND(o.unit_price*100)=ROUND(b.unit_price*100) price_ok
 FROM bills b LEFT JOIN orders o ON b.k=upper(trim(o.po))
 LEFT JOIN goods g ON g.k=b.k
), claims AS (
 SELECT k,v,i,MAX(CAST(quantity AS INTEGER)) units FROM audit WHERE supplier_ok GROUP BY k,v,i
), totals AS (
 SELECT k,SUM(units) billed FROM claims GROUP BY k
)
SELECT seq,invoice,po,CASE WHEN copies=1 AND supplier_ok AND price_ok
 AND billed<=CAST(ordered AS INTEGER) AND billed<=received AND received<=CAST(ordered AS INTEGER)
 THEN 'Matched' ELSE 'Flagged' END result
FROM audit LEFT JOIN totals USING(k) ORDER BY seq;
