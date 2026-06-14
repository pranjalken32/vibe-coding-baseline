const PRIORITY_COLORS = {
  critical: { bg: '#ffebee', color: '#c62828', border: '#ef5350' },
  high: { bg: '#fff3e0', color: '#e65100', border: '#ff9800' },
  medium: { bg: '#fff8e1', color: '#f57f17', border: '#ffc107' },
  low: { bg: '#e8f5e9', color: '#2e7d32', border: '#66bb6a' },
};

export default function PriorityBadge({ priority }) {
  const style = PRIORITY_COLORS[priority] || PRIORITY_COLORS.medium;

  return (
    <span
      style={{
        display: 'inline-block',
        padding: '2px 8px',
        borderRadius: '12px',
        fontSize: '0.75rem',
        fontWeight: '600',
        textTransform: 'uppercase',
        backgroundColor: style.bg,
        color: style.color,
        border: `1px solid ${style.border}`,
      }}
    >
      {priority}
    </span>
  );
}
