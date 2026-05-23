import { useContext } from 'react';
import { AuthContext } from '../context/AuthContext';

const typeConfig = {
  success: { icon: '✅', label: 'Success' },
  error:   { icon: '❌', label: 'Error' },
  warning: { icon: '⚠️', label: 'Warning' },
  info:    { icon: '💡', label: 'Info' },
};

const Toast = () => {
  const { notifications, removeNotification } = useContext(AuthContext);

  if (!notifications?.length) return null;

  return (
    <div className="toast-container">
      {notifications.map(n => {
        const cfg = typeConfig[n.type] || typeConfig.info;
        return (
          <div key={n.id} className={`toast ${n.type}`}>
            <span className="toast-icon">{cfg.icon}</span>
            <div className="toast-body">
              <div className="title">{cfg.label}</div>
              <div className="msg">{n.msg}</div>
            </div>
            <button className="toast-close" onClick={() => removeNotification(n.id)}>✕</button>
          </div>
        );
      })}
    </div>
  );
};

export default Toast;
