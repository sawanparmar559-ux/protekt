import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import api from '../api';
import Alert from '../components/Alert';

function Login() {
  const navigate = useNavigate();

  const [form, setForm] = useState({ username: '', password: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const res = await api.post('/auth/login/', form);
      localStorage.setItem('access', res.data.access);
      localStorage.setItem('refresh', res.data.refresh);
      navigate('/');
    } catch (err) {
      if (err.response && err.response.data) {
        setError(err.response.data.detail || 'Login failed.');
      } else {
        setError('Could not connect to the server.');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-md py-12">
      <h1 className="text-gold w-fit text-3xl font-bold">Log in</h1>
      <p className="mt-1 text-muted">Welcome back.</p>

      <form onSubmit={handleSubmit} className="card mt-6 space-y-4 p-6 ">
        {error && <Alert>{error}</Alert>}

        <div>
          <label htmlFor="username" className="label" >
            Username
          </label>
          <input 
            id="username"
            name="username"
            className="input"
            value={form.username}
            onChange={handleChange}
            required
          />
        </div>

        <div>
          <label htmlFor="password" className="label">
            Password
          </label>
          <input
            id="password"
            name="password"
            type="password"
            className="input"
            value={form.password}
            onChange={handleChange}
            required
          />
        </div>

        <button type="submit" disabled={loading} className="btn btn-primary w-full">
          {loading ? 'Logging in...' : 'Log in'}
        </button>
      </form>

      <p className="mt-4 text-center text-sm text-muted">
        New here?{' '}
        <Link to="/register" className="font-semibold text-brand underline">
          Create an account
        </Link>
      </p>
    </div>
  );
}

export default Login;
