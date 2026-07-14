import React from "react";
import { Pie } from "react-chartjs-2";
import { Chart, ArcElement, Tooltip, Legend } from "chart.js";
Chart.register(ArcElement, Tooltip, Legend);

export default function SpeciesPieChart({ events }) {
  const speciesCount = {};
  events.forEach((e) => {
    if (!speciesCount[e.class_name]) speciesCount[e.class_name] = 0;
    speciesCount[e.class_name]++;
  });
  const labels = Object.keys(speciesCount);
  const data = {
    labels,
    datasets: [
      {
        data: Object.values(speciesCount),
        backgroundColor: [
          "#4fc3f7",
          "#81c784",
          "#ffd54f",
          "#ff8a65",
          "#ba68c8",
          "#e57373",
          "#a1887f",
        ],
      },
    ],
  };
  return (
    <div style={{ maxWidth: 340, margin: "0 auto" }}>
      <h3 style={{textAlign:'center'}}>Species Distribution</h3>
      <Pie data={data} />
    </div>
  );
}
