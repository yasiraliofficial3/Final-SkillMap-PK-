import { CITIES, DEMAND } from "./data.js";
let instances = [];
export function clearCharts() {
  instances.forEach((c) => c.destroy());
  instances = [];
}
export function renderCharts(city = "All Cities", dark = false) {
  clearCharts();
  if (!window.Chart) return;
  const labels = ["JavaScript", "Python", "React", "SQL", "Git", "Django"];
  const vals = city === "All Cities" ? [84, 76, 68, 59, 51, 44] : DEMAND[city];
  const color = dark ? "#a6b4ce" : "#71809a";
  const grid = dark ? "rgba(170,185,220,.1)" : "rgba(20,45,100,.07)";
  const defaults = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: { legend: { labels: { color, font: { family: "Inter" } } } },
    scales: {
      x: { ticks: { color }, grid: { color } },
      y: { ticks: { color }, grid: { color }, beginAtZero: true },
    },
  };
  const create = (id, type, data, options = {}) => {
    const el = document.getElementById(id);
    if (el)
      instances.push(
        new Chart(el, { type, data, options: { ...defaults, ...options } }),
      );
  };
  create(
    "skillsChart",
    "bar",
    {
      labels,
      datasets: [
        {
          label: "Relative demand index",
          data: vals,
          backgroundColor: [
            "#4e79f8",
            "#7c68f3",
            "#2db9db",
            "#68a5ff",
            "#a0b4ff",
            "#c2ccff",
          ],
          borderRadius: 8,
          maxBarThickness: 36,
        },
      ],
    },
    { ...defaults, plugins: { legend: { display: false } } },
  );
  create(
    "categoryChart",
    "doughnut",
    {
      labels: ["Web Development", "Data & Analytics", "Software", "Other"],
      datasets: [
        {
          data: [42, 25, 21, 12],
          backgroundColor: ["#4978f7", "#7c68f3", "#2dc7d9", "#dce5fa"],
          borderWidth: 0,
          hoverOffset: 8,
        },
      ],
    },
    {
      responsive: true,
      maintainAspectRatio: false,
      cutout: "74%",
      plugins: {
        legend: {
          position: "bottom",
          labels: { color, boxWidth: 10, padding: 18 },
        },
      },
    },
  );
  create("trendChart", "line", {
    labels: ["May", "Jun", "Jul", "Aug", "Sep", "Oct"],
    datasets: [
      {
        label: "JavaScript",
        data: [54, 58, 63, 70, 76, 84],
        borderColor: "#4778f7",
        backgroundColor: "rgba(71,120,247,.12)",
        fill: true,
        tension: 0.4,
        pointRadius: 4,
      },
      {
        label: "Python",
        data: [48, 52, 58, 60, 69, 76],
        borderColor: "#22bbca",
        tension: 0.4,
        pointRadius: 4,
      },
    ],
  });
  create(
    "citiesChart",
    "bar",
    {
      labels: CITIES.slice(1),
      datasets: [
        {
          label: "Illustrative opportunities",
          data: [220, 250, 180, 112, 94, 82],
          backgroundColor: "#5d83f9",
          borderRadius: 7,
        },
      ],
    },
    {
      indexAxis: "y",
      plugins: { legend: { display: false } },
      scales: {
        x: { ticks: { color }, grid: { color } },
        y: { ticks: { color }, grid: { display: false } },
      },
    },
  );
}
