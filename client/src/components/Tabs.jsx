export default function Tabs({ tabs, activeTab, onTabChange, style = {} }) {
    return (
      <div className="tabs" style={{ marginBottom: '16px', ...style }}>
        {tabs.map(tab => (
          <button
            key={tab.id}
            className={activeTab === tab.id ? 'active' : ''}
            onClick={() => onTabChange(tab.id)}
          >
            {tab.label}
          </button>
        ))}
      </div>
    );
  }