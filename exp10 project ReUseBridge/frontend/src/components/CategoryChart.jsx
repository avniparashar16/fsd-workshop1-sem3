import {
    Chart as ChartJS,
    CategoryScale,
    LinearScale,
    BarElement,
    Title,
    Tooltip,
    Legend,
} from "chart.js";
import { Bar } from "react-chartjs-2";

ChartJS.register(CategoryScale, LinearScale, BarElement, Title, Tooltip, Legend);

export default function CategoryChart({ byCategory = [] }) {
    if (!byCategory.length) {
        return (
            <div className="empty-state" style={{ padding: "28px 16px" }}>
                <p style={{ margin: 0 }}>List a few items to see category-wise reuse stats here.</p>
            </div>
        );
    }

    const data = {
        labels: byCategory.map((row) => row.category),
        datasets: [
            {
                label: "Listed",
                data: byCategory.map((row) => row.total),
                backgroundColor: "#16325c",
                borderRadius: 4,
            },
            {
                label: "Reused",
                data: byCategory.map((row) => row.reused),
                backgroundColor: "#1e7551",
                borderRadius: 4,
            },
        ],
    };

    const options = {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
            legend: {
                position: "top",
                labels: {
                    boxWidth: 12,
                    color: "#1f2937",
                    font: { family: "Inter, Segoe UI, sans-serif", size: 12 },
                },
            },
        },
        scales: {
            y: {
                beginAtZero: true,
                ticks: { stepSize: 1, precision: 0, color: "#526071" },
                grid: { color: "#e2e8f0" },
            },
            x: {
                ticks: { color: "#526071" },
                grid: { display: false },
            },
        },
    };

    return (
        <div className="chart-box">
            <Bar data={data} options={options} />
        </div>
    );
}
