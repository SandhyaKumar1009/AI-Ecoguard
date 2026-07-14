import React from "react";
import { Bar } from "react-chartjs-2";
import { Chart, BarElement, CategoryScale, LinearScale, Tooltip, Legend } from "chart.js";
Chart.register(BarElement, CategoryScale, LinearScale, Tooltip, Legend);

export default function BehaviorBarChart({ events }) {
  const behaviors = {};
  events.forEach((e) => {
    if (!behaviors[e.behavior]) behaviors[e.behavior] = 0;
    behaviors[e.behavior]++;
  });
  const labels = Object.keys(behaviors);
  const data = {
    labels,
    datasets: [
      {
        label: "Count",
        data: Object.values(behaviors),
        backgroundColor: ["#4fc3f7", "#ffd54f", "#e57373", "#81c784"],
      },
    ],
  };
  return (
    <div style={{ maxWidth: 400, margin: "0 auto" }}>
      <h3 style={{textAlign:'center'}}>Behavior Analytics</h3>
      <Bar data={data} />
    </div>
  );
}
