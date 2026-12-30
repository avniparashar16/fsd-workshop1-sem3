import { LIFECYCLE_STAGES, formatDate } from "../utils/constants";

// Six-stage lifecycle progress tracker matching PPT Slide 7:
// Available -> Requested -> Approved -> Handed Over -> Received -> Reused
export default function StatusTracker({ item }) {
    const currentIndex = LIFECYCLE_STAGES.indexOf(item.status);
    const isReused = item.status === "Reused";

    // Map each stage to its recorded milestone date (when available)
    const stageDates = {
        Available: item.createdAt,
        Requested: item.status !== "Available" ? item.updatedAt : null,
        Approved: item.approvedAt,
        "Handed Over": item.handedOverAt,
        Received: item.receivedAt,
        Reused: item.reusedAt,
    };

    return (
        <div className="card tracker-card">
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "10px", flexWrap: "wrap" }}>
                <h3 style={{ margin: 0 }}>Reuse Lifecycle Tracker</h3>
                <span style={{ fontSize: "0.84rem", color: "var(--text-muted)" }}>
                    {isReused
                        ? "Completed — reuse recorded in database"
                        : `Current stage: ${item.status}`}
                </span>
            </div>

            <div className="tracker-steps">
                {LIFECYCLE_STAGES.map((stage, index) => {
                    const isDone = isReused || index < currentIndex;
                    const isCurrent = !isReused && index === currentIndex;
                    const classes = ["tracker-step"];
                    if (isDone) classes.push("done");
                    if (isCurrent) classes.push("current");
                    if (isReused && stage === "Reused") classes.push("final-reused");

                    return (
                        <div key={stage} className={classes.join(" ")}>
                            <span className="tracker-step-dot">
                                {isDone ? "✓" : index + 1}
                            </span>
                            <span className="tracker-step-label">{stage}</span>
                            {isDone && stageDates[stage] && (
                                <span className="tracker-step-date">
                                    {formatDate(stageDates[stage])}
                                </span>
                            )}
                        </div>
                    );
                })}
            </div>
        </div>
    );
}
