export default function Alert({ alert, onClose }) {
    if (!alert.show) return null;
  
    return (
      <div 
        className={`alert ${alert.type}`}
        style={{
          display: 'block',
          marginBottom: '12px',
          padding: '10px',
          borderRadius: '8px',
          border: alert.type === 'error' ? '1px solid #fecaca' : '1px solid #bbf7d0',
          background: alert.type === 'error' ? '#fff1f2' : '#ecfdf5',
          color: alert.type === 'error' ? '#991b1b' : '#065f46'
        }}
      >
        {alert.message}
      </div>
    );
  }