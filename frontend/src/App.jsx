import React, { useEffect, useState } from "react";
import "./App.css";
import { Pie, Line } from "react-chartjs-2";
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  ArcElement,
  Tooltip,
  Legend
} from "chart.js";

ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  ArcElement,
  Tooltip,
  Legend
);

export default function App() {
  const [summary, setSummary] = useState({});
  const [allocation, setAllocation] = useState({});
  const [performance, setPerformance] = useState([]);
  const [holdings, setHoldings] = useState([]);

  useEffect(() => {
    fetch("http://localhost:5000/api/portfolio/summary")
      .then(res => res.json())
      .then(setSummary);

    fetch("http://localhost:5000/api/portfolio/allocation")
      .then(res => res.json())
      .then(setAllocation);

    fetch("http://localhost:5000/api/portfolio/performance")
      .then(res => res.json())
      .then(data => setPerformance(data.timeline || []));

    fetch("http://localhost:5000/api/portfolio/holdings")
      .then(res => res.json())
      .then(setHoldings);
  }, []);

  return (
    <div className="container">
      <h1>📊 Portfolio Analytics Dashboard</h1>

      {/* Summary Cards */}
      <div className="summary-cards">
        <div className="card">Total Value: ₹{Number(summary.totalValue).toLocaleString()}</div>
        <div className="card">Invested: ₹{Number(summary.totalInvested).toLocaleString()}</div>
        <div className="card">Gain/Loss: ₹{Number(summary.gainLoss).toLocaleString()}</div>
        <div className="card">Gain/Loss %: {summary.gainLossPct}%</div>
        <div className="card">Risk: {summary.riskLevel}</div>
      </div>

      {/* Allocation Pie Charts */}
      <div className="charts">
        {allocation.bySector && (
          <div className="chart">
            <h3>Allocation by Sector</h3>
            <Pie
              data={{
                labels: Object.keys(allocation.bySector),
                datasets: [
                  {
                    data: Object.values(allocation.bySector).map(v => v.value),
                    backgroundColor: [
                      "#4caf50",
                      "#2196f3",
                      "#ff9800",
                      "#e91e63",
                      "#9c27b0",
                      "#00bcd4",
                      "#ff5722",
                      "#8bc34a",
                      "#607d8b"
                    ]
                  }
                ]
              }}
            />
          </div>
        )}

        {allocation.byMarketCap && (
          <div className="chart">
            <h3>Allocation by Market Cap</h3>
            <Pie
              data={{
                labels: Object.keys(allocation.byMarketCap),
                datasets: [
                  {
                    data: Object.values(allocation.byMarketCap).map(v => v.value),
                    backgroundColor: ["#3f51b5", "#ff9800", "#009688"]
                  }
                ]
              }}
            />
          </div>
        )}
      </div>

      {/* Performance Line Chart */}
      <div className="chart-full">
        <h3>Performance Over Time</h3>
        <Line
          data={{
            labels: performance.map(p => p.date),
            datasets: [
              {
                label: "Portfolio",
                data: performance.map(p => p.portfolio),
                borderColor: "#4caf50",
                fill: false
              },
              {
                label: "Nifty 50",
                data: performance.map(p => p.nifty50),
                borderColor: "#2196f3",
                fill: false
              },
              {
                label: "Gold",
                data: performance.map(p => p.gold),
                borderColor: "#ff9800",
                fill: false
              }
            ]
          }}
        />
      </div>

      {/* Holdings Table */}
      <div className="holdings-table">
        <h3>Holdings</h3>
        <table>
          <thead>
            <tr>
              <th>Symbol</th>
              <th>Name</th>
              <th>Quantity</th>
              <th>Avg Price</th>
              <th>Current Price</th>
              <th>Value</th>
              <th>Gain/Loss</th>
              <th>Gain/Loss %</th>
            </tr>
          </thead>
          <tbody>
            {holdings.map((h, i) => (
              <tr key={i}>
                <td>{h.symbol}</td>
                <td>{h.name}</td>
                <td>{h.quantity}</td>
                <td>₹{h.avgPrice}</td>
                <td>₹{h.currentPrice}</td>
                <td>₹{h.value}</td>
                <td style={{ color: h.gainLoss >= 0 ? "green" : "red" }}>₹{h.gainLoss}</td>
                <td style={{ color: h.gainLossPct >= 0 ? "green" : "red" }}>{h.gainLossPct}%</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
