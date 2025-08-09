const express = require("express");
const cors = require("cors");
const morgan = require("morgan");
const xlsx = require("xlsx");
const path = require("path");

const app = express();
app.use(cors());
app.use(morgan("dev"));

const DATA_FILE = path.join(__dirname, "data", "data.xlsx");

// Load workbook
function loadWorkbook() {
  return xlsx.readFile(DATA_FILE);
}

// --- Normalize Holdings ---
function normalizeHoldings(workbook) {
  const sheet = workbook.Sheets["Holdings"] || workbook.Sheets[workbook.SheetNames[0]];
  const data = xlsx.utils.sheet_to_json(sheet);

  return data.map(row => {
    const avgPrice = parseFloat(String(row["Avg Price ₹"] || "").replace(/[₹,]/g, "")) || 0;
    const currentPrice = parseFloat(String(row["Current Price (₹)"] || "").replace(/[₹,]/g, "")) || 0;
    const quantity = parseFloat(row["Quantity"]) || 0;

    const value = quantity * currentPrice;
    const gainLoss = value - (quantity * avgPrice);
    const gainLossPct = avgPrice ? (gainLoss / (quantity * avgPrice)) * 100 : 0;

    return {
      symbol: row["Symbol"],
      name: row["Company Name"],
      quantity,
      avgPrice: avgPrice.toFixed(2),
      currentPrice: currentPrice.toFixed(2),
      value: value.toFixed(2),
      gainLoss: gainLoss.toFixed(2),
      gainLossPct: gainLossPct.toFixed(2),
      sector: row["Sector"] || "Unknown",
      marketCap: row["Market Cap"] || "Unknown"
    };
  });
}

// --- Normalize Performance (2nd sheet automatically) ---
function normalizePerformance(workbook) {
  const sheetNames = workbook.SheetNames;
  if (sheetNames.length < 2) return [];

  const sheet = workbook.Sheets[sheetNames[1]];
  const data = xlsx.utils.sheet_to_json(sheet);

  return data.map(row => ({
    date: row["Date"] || "",
    portfolio: parseFloat(String(row["Portfolio Return %"] || "").replace(/[%]/g, "")) || 0,
    nifty50: parseFloat(String(row["Nifty 50 Return %"] || "").replace(/[%]/g, "")) || 0,
    gold: parseFloat(String(row["Gold Return %"] || "").replace(/[%]/g, "")) || 0
  }));
}

// --- API Endpoints ---

// Summary
app.get("/api/portfolio/summary", (req, res) => {
  const workbook = loadWorkbook();
  const holdings = normalizeHoldings(workbook);

  const totalValue = holdings.reduce((sum, h) => sum + parseFloat(h.value), 0);
  const totalInvested = holdings.reduce((sum, h) => sum + (h.quantity * parseFloat(h.avgPrice)), 0);
  const gainLoss = totalValue - totalInvested;
  const gainLossPct = totalInvested ? (gainLoss / totalInvested) * 100 : 0;
  const riskLevel = gainLossPct > 15 ? "High" : gainLossPct > 5 ? "Moderate" : "Low";

  res.json({
    totalValue: totalValue.toFixed(2),
    totalInvested: totalInvested.toFixed(2),
    gainLoss: gainLoss.toFixed(2),
    gainLossPct: gainLossPct.toFixed(2),
    riskLevel
  });
});

// Allocation
app.get("/api/portfolio/allocation", (req, res) => {
  const workbook = loadWorkbook();
  const holdings = normalizeHoldings(workbook);

  const bySector = {};
  const byMarketCap = {};
  const total = holdings.reduce((sum, h) => sum + parseFloat(h.value), 0) || 1;

  holdings.forEach(h => {
    bySector[h.sector] = (bySector[h.sector] || 0) + parseFloat(h.value);
    byMarketCap[h.marketCap] = (byMarketCap[h.marketCap] || 0) + parseFloat(h.value);
  });

  Object.keys(bySector).forEach(k => {
    const v = bySector[k];
    bySector[k] = { value: v.toFixed(2), percentage: ((v / total) * 100).toFixed(2) };
  });
  Object.keys(byMarketCap).forEach(k => {
    const v = byMarketCap[k];
    byMarketCap[k] = { value: v.toFixed(2), percentage: ((v / total) * 100).toFixed(2) };
  });

  res.json({ bySector, byMarketCap });
});

// Performance
app.get("/api/portfolio/performance", (req, res) => {
  const workbook = loadWorkbook();
  const performance = normalizePerformance(workbook);
  res.json({ timeline: performance });
});

// Holdings
app.get("/api/portfolio/holdings", (req, res) => {
  const workbook = loadWorkbook();
  const holdings = normalizeHoldings(workbook);
  res.json(holdings);
});

// Start server
app.listen(5000, () => {
  console.log("API listening on http://localhost:5000");
});
