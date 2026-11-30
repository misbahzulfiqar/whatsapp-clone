function StraightTick({ offset = 0 }) {
  return (
    <path
      d={`M${1 + offset} 6.1 L${3.4 + offset} 8.6 L${8.6 + offset} 2.2`}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.35"
      strokeLinecap="butt"
      strokeLinejoin="miter"
    />
  );
}

function StatusTicks({ status }) {
  if (status === "failed") return "!";
  if (status !== "sent" && status !== "delivered" && status !== "read") {
    return "◌";
  }

  const double = status === "delivered" || status === "read";
  return (
    <svg
      viewBox={double ? "0 0 15 11" : "0 0 10 11"}
      width={double ? 15 : 10}
      height={11}
      aria-hidden="true"
    >
      <StraightTick />
      {double ? <StraightTick offset={5.2} /> : null}
    </svg>
  );
}

export default StatusTicks;
