import { useEffect, useState } from 'react';
import axios from 'axios';

export default function Landing() {
  const [status, setStatus] = useState('checking');
  const [message, setMessage] = useState('');

  useEffect(() => {
    axios
      .get('/api/health', { timeout: 5000 })
      .then(() => {
        setStatus('connected');
        setMessage('Backend connected');
      })
      .catch(() => {
        setStatus('disconnected');
        setMessage('Backend not reachable');
      });
  }, []);

  return (
    <div className="min-h-screen flex flex-col items-center justify-center p-8">
      <h1 className="text-4xl font-bold mb-4">CertGuard</h1>
      <p className="text-lg mb-8">
        Status: {status === 'checking' ? 'Checking' : status === 'connected' ? 'Connected' : 'Disconnected'}
      </p>
      <p className="mb-8">{message}</p>
    </div>
  );
}
