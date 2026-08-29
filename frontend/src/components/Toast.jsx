import { HiOutlineCheckCircle, HiOutlineXCircle } from 'react-icons/hi';
import { useEffect } from 'react';

export default function Toast({ message, type = 'success', onClose, duration = 3000 }) {
  useEffect(() => {
    const timer = setTimeout(onClose, duration);
    return () => clearTimeout(timer);
  }, [onClose, duration]);

  return (
    <div className={`toast ${type}`}>
      <span style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
        {type === 'success' ? <HiOutlineCheckCircle /> : <HiOutlineXCircle />} {message}
      </span>
    </div>
  );
}
